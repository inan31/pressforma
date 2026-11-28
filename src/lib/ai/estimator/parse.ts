import { supabase } from "@/integrations/supabase/client";
import { getHybridEstimatorModel, InferenceSource } from "../firebase";
import { normalizePromptText, parsePromptLocally, sanitizeJobSpec } from "./normalize";
import { ESTIMATOR_SYSTEM_PROMPT, type EstimateOutcome, type HybridPreference } from "./schema";

function extractJsonObject(raw: string): unknown {
  const trimmed = raw.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const match = trimmed.match(/\{[\s\S]*\}/);
    if (match) return JSON.parse(match[0]);
    throw new Error("Could not read structured JSON from AI response.");
  }
}

/** Direct Chrome Prompt API attempt when Firebase config is not connected yet. */
async function tryDirectChromeNano(prompt: string): Promise<EstimateOutcome | null> {
  const started = performance.now();
  const lm = (globalThis as unknown as {
    LanguageModel?: {
      availability?: () => Promise<string>;
      create?: (opts: Record<string, unknown>) => Promise<{ prompt: (s: string) => Promise<string>; destroy?: () => void }>;
    };
  }).LanguageModel;
  if (!lm?.availability || !lm?.create) return null;
  const status = await lm.availability().catch(() => "unavailable");
  if (status !== "available" && status !== "readily") return null;

  const session = await lm.create({
    initialPrompts: [{ role: "system", content: ESTIMATOR_SYSTEM_PROMPT }],
  });
  try {
    const text = await session.prompt(
      `Parse this print job request into valid JSON only (no markdown): ${prompt}`,
    );
    const spec = sanitizeJobSpec(extractJsonObject(text));
    return {
      spec,
      source: "on_device",
      latencyMs: Math.round(performance.now() - started),
      note: "Processed locally by Chrome Gemini Nano (offline-capable).",
    };
  } finally {
    session.destroy?.();
  }
}

/** Parse a natural-language print order via Firebase AI Logic Hybrid -> Cloud fallback -> offline parser. */
export async function parseJobRequest(
  rawPrompt: string,
  pref: HybridPreference = "prefer_on_device",
): Promise<EstimateOutcome> {
  const prompt = normalizePromptText(rawPrompt);
  if (!prompt) throw new Error("Please describe the print job first.");

  const started = performance.now();

  // 1. Primary path: Firebase AI Logic Hybrid SDK (PREFER_ON_DEVICE / ONLY_ON_DEVICE / ONLY_IN_CLOUD)
  const model = getHybridEstimatorModel(pref);
  if (model) {
    try {
      const res = await model.generateContent(
        `Parse this print shop job request into JSON matching the schema:\n${prompt}`,
      );
      const rawText = res.response.text();
      const spec = sanitizeJobSpec(extractJsonObject(rawText));
      const src = res.response.inferenceSource === InferenceSource.ON_DEVICE ? "on_device" : "firebase_cloud";
      return {
        spec,
        source: src,
        latencyMs: Math.round(performance.now() - started),
        note:
          src === "on_device"
            ? "Firebase AI Logic ran on-device (Gemini Nano)."
            : "Firebase AI Logic fell back to Cloud Gemini.",
      };
    } catch (err) {
      if (pref === "only_on_device") {
        throw new Error(
          err instanceof Error
            ? `On-device AI is not ready on this browser: ${err.message}`
            : "On-device AI is not ready on this browser.",
        );
      }
      // Otherwise continue to backup cloud fallback
    }
  } else if (pref !== "only_in_cloud") {
    // 1b. If Firebase config is not linked yet, still try Chrome built-in on-device AI first
    try {
      const nano = await tryDirectChromeNano(prompt);
      if (nano) return nano;
    } catch {
      if (pref === "only_on_device") {
        throw new Error("On-device Gemini Nano is not available in this browser. Switch to Hybrid or Cloud mode.");
      }
    }
    if (pref === "only_on_device") {
      throw new Error("On-device Gemini Nano is not available in this browser. Switch to Hybrid or Cloud mode.");
    }
  }

  // 2. Cloud fallback via Lovable Cloud edge function
  try {
    const { data, error } = await supabase.functions.invoke("ai-estimate", {
      body: { text: prompt },
    });
    if (!error && data && !data.error && data.spec) {
      return {
        spec: sanitizeJobSpec(data.spec),
        source: "lovable_cloud",
        latencyMs: Math.round(performance.now() - started),
        note: "Parsed via Cloud AI backup. Connect Firebase AI Logic config to use your Firebase project directly.",
      };
    }
  } catch { /* fall through to offline local parser */ }

  // 3. Offline deterministic safety fallback so the user is never blocked
  return {
    spec: parsePromptLocally(prompt),
    source: "local_fallback",
    latencyMs: Math.round(performance.now() - started),
    note: "Offline local parser used (no AI connection). Review all fields below.",
  };
}