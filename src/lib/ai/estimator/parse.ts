import { supabase } from "@/integrations/supabase/client";
import { getHybridEstimatorModel, InferenceSource } from "../firebase";
import {
  normalizePromptText,
  parsePromptBatchLocally,
  sanitizeEstimateBatch,
} from "./normalize";
import {
  ESTIMATOR_SYSTEM_PROMPT,
  type EstimateOutcome,
  type HybridPreference,
  type JobSpec,
} from "./schema";
import { PAGE_CONTEXT_INFO } from "../knowledge/appGuide";

export type ChatTurn = { role: "user" | "assistant"; text: string };

export type ParseJobOptions = {
  history?: ChatTurn[];
  pageContext?: string;
};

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

function buildModelInput(
  prompt: string,
  previousItems?: JobSpec[],
  opts?: ParseJobOptions,
): string {
  const sections: string[] = [];
  const pageInfo = opts?.pageContext ? PAGE_CONTEXT_INFO[opts.pageContext] : undefined;
  if (pageInfo) {
    sections.push(`CURRENT_PAGE:\n${pageInfo.label} — ${pageInfo.summary}`);
  }
  if (opts?.history?.length) {
    const recent = opts.history.slice(-8).map((h) => `${h.role === "user" ? "User" : "Assistant"}: ${h.text.slice(0, 500)}`);
    sections.push(`CONVERSATION_HISTORY:\n${recent.join("\n")}`);
  }
  if (previousItems?.length) {
    const compactPrev = previousItems.map((it) => ({
      productType: it.productType,
      productName: it.productName,
      dim1: it.dim1,
      dim2: it.dim2,
      dim3: it.dim3,
      unit: it.unit,
      qty: it.qty,
      pages: it.pages,
      calendarKind: it.calendarKind,
      sides: it.sides,
      colorsFront: it.colorsFront,
      colorsBack: it.colorsBack,
      paperNote: it.paperNote,
      gsm: it.gsm,
      finishing: it.finishing,
      glueFlap: it.glueFlap,
      topFold: it.topFold,
      bottomOverlap: it.bottomOverlap,
      tuckFlap: it.tuckFlap,
      autoLockBottom: it.autoLockBottom,
      multiPly: it.multiPly,
    }));
    sections.push(`PREVIOUS_ITEMS:\n${JSON.stringify(compactPrev)}`);
  }
  sections.push(`USER_MESSAGE:\n${prompt}`);
  return sections.join("\n\n");
}

/** Direct Chrome Prompt API attempt when Firebase config is not connected yet. */
async function tryDirectChromeNano(
  prompt: string,
  previousItems?: JobSpec[],
  opts?: ParseJobOptions,
): Promise<EstimateOutcome | null> {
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
      `Return valid JSON only (no markdown wrapper).\n${buildModelInput(prompt, previousItems, opts)}`,
    );
    const batch = sanitizeEstimateBatch(extractJsonObject(text));
    return {
      intent: batch.intent,
      spec: batch.items[0] ?? null,
      items: batch.items,
      mode: batch.mode,
      reply: batch.reply,
      questions: batch.questions,
      diagram: batch.diagram,
      suggestedRoute: batch.suggestedRoute,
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
  previousItems?: JobSpec[],
  opts?: ParseJobOptions,
): Promise<EstimateOutcome> {
  const prompt = normalizePromptText(rawPrompt);
  if (!prompt) throw new Error("Please describe the print job first.");

  const started = performance.now();
  const modelInput = buildModelInput(prompt, previousItems, opts);

  // 1. Primary path: Firebase AI Logic Hybrid SDK (PREFER_ON_DEVICE / ONLY_ON_DEVICE / ONLY_IN_CLOUD)
  const model = getHybridEstimatorModel(pref);
  if (model) {
    try {
      const res = await model.generateContent(modelInput);
      const rawText = res.response.text();
      const batch = sanitizeEstimateBatch(extractJsonObject(rawText));
      const src = res.response.inferenceSource === InferenceSource.ON_DEVICE ? "on_device" : "firebase_cloud";
      return {
        intent: batch.intent,
        spec: batch.items[0] ?? null,
        items: batch.items,
        mode: batch.mode,
        reply: batch.reply,
        questions: batch.questions,
        diagram: batch.diagram,
        suggestedRoute: batch.suggestedRoute,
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
      const nano = await tryDirectChromeNano(prompt, previousItems, opts);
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
    const pageInfo = opts?.pageContext ? PAGE_CONTEXT_INFO[opts.pageContext] : undefined;
    const { data, error } = await supabase.functions.invoke("ai-estimate", {
      body: {
        text: prompt,
        previousItems: previousItems?.slice(0, 6),
        history: opts?.history?.slice(-8),
        pageContext: pageInfo ? `${pageInfo.label} — ${pageInfo.summary}` : undefined,
      },
    });
    const rawPayload = data?.batch ?? data?.spec;
    if (!error && data && !data.error && rawPayload) {
      const batch = sanitizeEstimateBatch(rawPayload);
      return {
        intent: batch.intent,
        spec: batch.items[0] ?? null,
        items: batch.items,
        mode: batch.mode,
        reply: batch.reply,
        questions: batch.questions,
        diagram: batch.diagram,
        suggestedRoute: batch.suggestedRoute,
        source: "lovable_cloud",
        latencyMs: Math.round(performance.now() - started),
        note: "Cloud AI backup active.",
      };
    }
  } catch { /* fall through to offline local parser */ }

  // 3. Offline deterministic safety fallback so the user is never blocked
  const localBatch = parsePromptBatchLocally(prompt, previousItems, opts?.pageContext);
  return {
    intent: localBatch.intent,
    spec: localBatch.items[0] ?? null,
    items: localBatch.items,
    mode: localBatch.mode,
    reply: localBatch.reply,
    questions: localBatch.questions,
    diagram: localBatch.diagram,
    suggestedRoute: localBatch.suggestedRoute,
    source: "local_fallback",
    latencyMs: Math.round(performance.now() - started),
    note: "Offline parser used.",
  };
}