import { checkOnDeviceReadiness, getHybridEstimatorModel, mapInferenceSource, runWithCloudModels } from "../firebase";
import { friendlyAiError, shouldSwitchCloudModel, withAiRetry } from "../retry";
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
import { formatTrialDuration, loadLiveAppContext, type LiveAppContext } from "../knowledge/liveAppContext";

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
  liveCtx?: LiveAppContext,
): string {
  const sections: string[] = [];
  if (liveCtx?.trial.loaded) {
    const bd = formatTrialDuration(liveCtx.trial.bdDays, liveCtx.trial.bdHours, false);
    const intl = formatTrialDuration(liveCtx.trial.intlDays, liveCtx.trial.intlHours, false);
    const contactBits = [
      liveCtx.phone ? `WhatsApp/Phone: ${liveCtx.phone}` : "",
      liveCtx.email ? `Email: ${liveCtx.email}` : "",
    ].filter(Boolean).join(" | ");
    sections.push(
      `LIVE_APP_SETTINGS (AUTHORITATIVE — ALWAYS USE THESE EXACT VALUES):\nFree trial after email verification -> Bangladesh: ${bd}; International: ${intl}.${contactBits ? ` Contact: ${contactBits}` : ""}`,
    );
  }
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
  liveCtx?: LiveAppContext,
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
      `Return valid JSON only (no markdown wrapper).\n${buildModelInput(prompt, previousItems, opts, liveCtx)}`,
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

/** Parse a natural-language print order via Firebase AI Logic Hybrid only; offline reader only without internet. */
export async function parseJobRequest(
  rawPrompt: string,
  pref: HybridPreference = "prefer_on_device",
  previousItems?: JobSpec[],
  opts?: ParseJobOptions,
): Promise<EstimateOutcome> {
  const prompt = normalizePromptText(rawPrompt);
  if (!prompt) throw new Error("Please describe the print job first.");

  const started = performance.now();
  const liveCtx = await loadLiveAppContext();
  const modelInput = buildModelInput(prompt, previousItems, opts, liveCtx);
  const offline = typeof navigator !== "undefined" && navigator.onLine === false;

  // When offline: run on-device Gemini Nano if ready, otherwise skip cloud retries and fall back cleanly.
  if (offline) {
    if (pref === "only_in_cloud") {
      throw new Error(friendlyAiError(null, { offline: true }));
    }
    const readiness = await checkOnDeviceReadiness();
    if (readiness === "available") {
      const onDeviceModel = getHybridEstimatorModel("only_on_device");
      if (onDeviceModel) {
        try {
          const res = await onDeviceModel.generateContent(modelInput);
          const batch = sanitizeEstimateBatch(extractJsonObject(res.response.text()));
          return {
            intent: batch.intent,
            spec: batch.items[0] ?? null,
            items: batch.items,
            mode: batch.mode,
            reply: batch.reply,
            questions: batch.questions,
            diagram: batch.diagram,
            suggestedRoute: batch.suggestedRoute,
            source: mapInferenceSource(res.response.inferenceSource),
            latencyMs: Math.round(performance.now() - started),
            note: "Firebase AI Logic ran on-device (offline Gemini Nano).",
          };
        } catch { /* fall through to local offline reader */ }
      }
      const nano = await tryDirectChromeNano(prompt, previousItems, opts, liveCtx).catch(() => null);
      if (nano) return nano;
    }
    if (pref === "only_on_device") {
      throw new Error(friendlyAiError(null, { offline: true }));
    }
    const localBatch = parsePromptBatchLocally(prompt, previousItems, opts?.pageContext, liveCtx);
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
      note: "Offline mode — local draft reader used (not AI).",
    };
  }

  // Online AI path: Firebase AI Logic Hybrid SDK (on-device Gemini Nano first, then Firebase Cloud Gemini).
  let aiError: unknown = null;
  const initialModel = getHybridEstimatorModel(pref);
  if (initialModel) {
    try {
      const res = pref === "only_on_device"
        ? await initialModel.generateContent(modelInput)
        : await runWithCloudModels(
            (name, timeoutMs) => getHybridEstimatorModel(pref, name, timeoutMs),
            (m) => withAiRetry(() => m.generateContent(modelInput)),
            shouldSwitchCloudModel,
          );
      const rawText = res.response.text();
      const batch = sanitizeEstimateBatch(extractJsonObject(rawText));
      const src = mapInferenceSource(res.response.inferenceSource);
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
            : "Firebase AI Logic used Firebase Cloud Gemini.",
      };
    } catch (err) {
      if (pref === "only_on_device") {
        throw new Error(
          err instanceof Error
            ? `On-device AI is not ready on this browser: ${err.message}`
            : "On-device AI is not ready on this browser.",
        );
      }
      aiError = err;
    }
  } else if (pref !== "only_in_cloud") {
    // Firebase config missing: still try Chrome built-in on-device AI
    try {
      const nano = await tryDirectChromeNano(prompt, previousItems, opts, liveCtx);
      if (nano) return nano;
    } catch (err) {
      aiError = err;
    }
    if (pref === "only_on_device") {
      throw new Error("On-device Gemini Nano is not available in this browser. Switch to Hybrid or Cloud mode.");
    }
  }

  // Cloud-only mode asked for Google Cloud explicitly: say plainly why it failed.
  if (pref === "only_in_cloud" && aiError) throw new Error(friendlyAiError(aiError));

  // Google AI failed (quota/busy/blocked): still answer from the built-in guide, clearly labelled not-AI.
  const reason = aiError ? friendlyAiError(aiError) : "";
  const localBatch = parsePromptBatchLocally(prompt, previousItems, opts?.pageContext, liveCtx);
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
    note: reason
      ? `Google AI could not answer just now (${reason}) — answered from PressForma's built-in guide (not AI).`
      : "Answered from PressForma's built-in guide (not AI).",
  };
}