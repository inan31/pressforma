// Firebase AI Logic client (Hybrid Inference: Gemini Nano on-device -> Firebase Cloud Gemini). The only AI path for estimator/Ask AI/Cash Memo.
// Uses public Firebase Web SDK configuration only (never private keys).
import { initializeApp, getApps, deleteApp, type FirebaseApp } from "firebase/app";
import { initializeAppCheck, ReCaptchaV3Provider } from "firebase/app-check";
import {
  getAI,
  getGenerativeModel,
  GoogleAIBackend,
  InferenceMode,
  InferenceSource,
  type GenerativeModel,
  type InlineDataPart,
} from "firebase/ai";
import {
  ESTIMATE_BATCH_JSON_SCHEMA,
  ESTIMATOR_SYSTEM_PROMPT,
  type HybridPreference,
  type InferenceSourceKind,
} from "./estimator/schema";
import { shouldSkipModelForDay } from "./retry";

export type FirebasePublicConfig = {
  apiKey: string;
  authDomain: string;
  projectId: string;
  appId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  recaptchaSiteKey?: string;
};

const CFG_KEY = "pf.firebase.config.v1";
const APP_NAME = "pressforma-ai-logic";
/**
 * Cloud Gemini models tried in order: highest free daily quota & fastest production model first
 * (gemini-3.5-flash-lite: 500/day), then fallback models when busy or out of quota.
 */
export const CLOUD_MODELS = ["gemini-3.5-flash-lite", "gemini-3-flash-preview", "gemini-3.8-flash"] as const;
/** Per-model network timeout (ms) before failing over to the next cloud model. */
export const MODEL_CALL_TIMEOUT_MS = 12_000;
/** Total wall-clock budget (ms) across all cloud models before falling back to the built-in guide. */
export const TOTAL_AI_DEADLINE_MS = 30_000;
const SKIP_KEY = "pf.ai.skipModels.v1";

/** Public Firebase Web SDK config for the pressforma-ai project (safe client identifiers). */
export const DEFAULT_FIREBASE_CONFIG: FirebasePublicConfig = {
  apiKey: "AIzaSyA1LbAIppppAtHdBGypQoOxdKxBfhMee0k",
  authDomain: "pressforma-ai.firebaseapp.com",
  projectId: "pressforma-ai",
  storageBucket: "pressforma-ai.firebasestorage.app",
  messagingSenderId: "277626422268",
  appId: "1:277626422268:web:2b3415e1f2f29cda8e2879",
};

const appCheckReady = new WeakSet<FirebaseApp>();

export function hasCustomFirebaseConfig(): boolean {
  try {
    if (typeof localStorage === "undefined") return false;
    const raw = JSON.parse(localStorage.getItem(CFG_KEY) || "null");
    return Boolean(raw && raw.apiKey && raw.projectId && raw.appId);
  } catch {
    return false;
  }
}

export function loadFirebaseConfig(): FirebasePublicConfig | null {
  const envRecaptcha = String(import.meta.env["VITE_FIREBASE_RECAPTCHA_SITE_KEY"] ?? "").trim();
  // 1. Check user-saved Firebase Web config override in localStorage
  try {
    if (typeof localStorage !== "undefined") {
      const raw = JSON.parse(localStorage.getItem(CFG_KEY) || "null");
      if (raw && raw.apiKey && raw.projectId && raw.appId) {
        return {
          apiKey: String(raw.apiKey).trim(),
          projectId: String(raw.projectId).trim(),
          appId: String(raw.appId).trim(),
          authDomain: String(raw.authDomain || `${raw.projectId}.firebaseapp.com`).trim(),
          ...(raw.recaptchaSiteKey ? { recaptchaSiteKey: String(raw.recaptchaSiteKey).trim() } : envRecaptcha ? { recaptchaSiteKey: envRecaptcha } : {}),
        };
      }
    }
  } catch { /* ignore */ }

  // 2. Check build-time env vars (VITE_FIREBASE_*)
  const envKey = String(import.meta.env["VITE_FIREBASE_API_KEY"] ?? "").trim();
  const envProj = String(import.meta.env["VITE_FIREBASE_PROJECT_ID"] ?? "").trim();
  const envApp = String(import.meta.env["VITE_FIREBASE_APP_ID"] ?? "").trim();
  const envAuth = String(import.meta.env["VITE_FIREBASE_AUTH_DOMAIN"] ?? "").trim();
  if (envKey && envProj && envApp) {
    return {
      apiKey: envKey,
      projectId: envProj,
      appId: envApp,
      authDomain: envAuth || `${envProj}.firebaseapp.com`,
      ...(envRecaptcha ? { recaptchaSiteKey: envRecaptcha } : {}),
    };
  }

  // 3. Built-in PressForma Firebase project config
  return {
    ...DEFAULT_FIREBASE_CONFIG,
    ...(envRecaptcha ? { recaptchaSiteKey: envRecaptcha } : {}),
  };
}

export function saveFirebaseConfig(cfg: FirebasePublicConfig | null) {
  if (!cfg) {
    localStorage.removeItem(CFG_KEY);
  } else {
    localStorage.setItem(CFG_KEY, JSON.stringify(cfg));
  }
  clearSkippedCloudModels();
  const prev = getApps().find((a) => a.name === APP_NAME);
  if (prev) void deleteApp(prev).catch(() => {});
}

export function isFirebaseConfigured(): boolean {
  return loadFirebaseConfig() !== null;
}

function getApp(): FirebaseApp | null {
  const cfg = loadFirebaseConfig();
  if (!cfg) return null;
  const existing = getApps().find((a) => a.name === APP_NAME);
  const app = existing ?? initializeApp(cfg, APP_NAME);
  if (cfg.recaptchaSiteKey && typeof window !== "undefined" && !appCheckReady.has(app)) {
    try {
      initializeAppCheck(app, {
        provider: new ReCaptchaV3Provider(cfg.recaptchaSiteKey),
        isTokenAutoRefreshEnabled: true,
      });
      appCheckReady.add(app);
    } catch { /* ignore duplicate or non-browser init */ }
  }
  return app;
}

function toSdkMode(pref: HybridPreference): InferenceMode {
  if (pref === "only_on_device") return InferenceMode.ONLY_ON_DEVICE;
  if (pref === "only_in_cloud") return InferenceMode.ONLY_IN_CLOUD;
  return InferenceMode.PREFER_ON_DEVICE;
}

export function getHybridJsonModel(opts: {
  systemPrompt: string;
  jsonSchema: Record<string, unknown>;
  pref?: HybridPreference;
  temperature?: number;
  cloudModel?: string;
  timeoutMs?: number;
}): GenerativeModel | null {
  const app = getApp();
  if (!app) return null;
  const ai = getAI(app, { backend: new GoogleAIBackend() });
  return getGenerativeModel(ai, {
    mode: toSdkMode(opts.pref ?? "prefer_on_device"),
    inCloudParams: {
      model: opts.cloudModel ?? CLOUD_MODELS[0],
      systemInstruction: opts.systemPrompt,
      generationConfig: {
        responseMimeType: "application/json",
        responseJsonSchema: opts.jsonSchema,
        temperature: opts.temperature ?? 0.1,
      },
    },
    onDeviceParams: {
      createOptions: {
        initialPrompts: [{ role: "system", content: [{ type: "text", value: opts.systemPrompt }] }],
      },
      promptOptions: {
        responseConstraint: opts.jsonSchema,
      },
    },
  }, { timeout: opts.timeoutMs ?? MODEL_CALL_TIMEOUT_MS });
}

export function getHybridEstimatorModel(
  pref: HybridPreference,
  cloudModel?: string,
  timeoutMs?: number,
): GenerativeModel | null {
  return getHybridJsonModel({
    systemPrompt: ESTIMATOR_SYSTEM_PROMPT,
    jsonSchema: ESTIMATE_BATCH_JSON_SCHEMA as unknown as Record<string, unknown>,
    pref,
    temperature: 0.1,
    cloudModel,
    timeoutMs,
  });
}

/** YYYY-MM-DD in America/Los_Angeles (Google Gemini free-tier daily quotas reset at Pacific midnight). */
export function pacificDayKey(date: Date = new Date()): string {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Los_Angeles",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(date);
    const y = parts.find((p) => p.type === "year")?.value;
    const m = parts.find((p) => p.type === "month")?.value;
    const d = parts.find((p) => p.type === "day")?.value;
    if (y && m && d) return `${y}-${m}-${d}`;
  } catch { /* fallback below */ }
  return new Date(date.getTime() - 8 * 3600_000).toISOString().slice(0, 10);
}

/** Models whose daily quota is exhausted (or 404/retired) are skipped until Pacific midnight. */
export function getSkippedCloudModels(now: Date = new Date()): Set<string> {
  try {
    if (typeof localStorage === "undefined") return new Set();
    const raw = JSON.parse(localStorage.getItem(SKIP_KEY) || "null") as { day?: string; models?: string[] } | null;
    const day = pacificDayKey(now);
    if (raw && raw.day === day && Array.isArray(raw.models)) return new Set(raw.models);
  } catch { /* ignore */ }
  return new Set();
}

export function clearSkippedCloudModels() {
  try {
    if (typeof localStorage !== "undefined") localStorage.removeItem(SKIP_KEY);
  } catch { /* ignore */ }
}

function markSkipped(model: string, now: Date = new Date()) {
  try {
    if (typeof localStorage === "undefined") return;
    const set = getSkippedCloudModels(now);
    set.add(model);
    localStorage.setItem(SKIP_KEY, JSON.stringify({ day: pacificDayKey(now), models: [...set] }));
  } catch { /* ignore */ }
}

function raceWithTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Request timed out after ${ms}ms (${label})`)), ms);
    promise.then(
      (v) => { clearTimeout(timer); resolve(v); },
      (e) => { clearTimeout(timer); reject(e); },
    );
  });
}

export type RunCloudModelOpts = {
  deadlineMs?: number;
  callTimeoutMs?: number;
  shouldPersistSkip?: (err: unknown) => boolean;
  now?: () => number;
};

/**
 * Run a Firebase AI call across CLOUD_MODELS with a per-model timeout (~12s) and total deadline (~30s).
 * Fails over immediately on quota, 404, 429, 500/503 high demand or timeout; persists daily-exhausted models
 * until Pacific midnight so later prompts skip them immediately.
 */
export async function runWithCloudModels<T>(
  build: (cloudModel: string, timeoutMs: number) => GenerativeModel | null,
  run: (model: GenerativeModel) => Promise<T>,
  shouldSwitch: (err: unknown) => boolean,
  opts?: RunCloudModelOpts,
): Promise<T> {
  const nowFn = opts?.now ?? Date.now;
  const callTimeoutMs = opts?.callTimeoutMs ?? MODEL_CALL_TIMEOUT_MS;
  const deadlineMs = opts?.deadlineMs ?? TOTAL_AI_DEADLINE_MS;
  const persistSkip = opts?.shouldPersistSkip ?? shouldSkipModelForDay;
  const skipped = getSkippedCloudModels(new Date(nowFn()));
  const candidates = CLOUD_MODELS.filter((m) => !skipped.has(m));
  if (candidates.length === 0) {
    throw new Error("You exceeded your current quota (per day Free Tier) across all Google Cloud models.");
  }
  const deadline = nowFn() + deadlineMs;
  let lastErr: unknown = new Error("Firebase AI is not linked.");
  for (const name of candidates) {
    const remaining = deadline - nowFn();
    if (remaining <= 0) break;
    const budget = Math.max(1, Math.min(callTimeoutMs, remaining));
    const model = build(name, budget);
    if (!model) throw new Error("Firebase AI is not linked.");
    try {
      return await raceWithTimeout(run(model), budget, name);
    } catch (err) {
      lastErr = err;
      if (persistSkip(err)) markSkipped(name, new Date(nowFn()));
      if (!shouldSwitch(err)) throw err;
    }
  }
  throw lastErr;
}

/** Convert a browser data:image/...;base64,... URL into a Firebase AI InlineDataPart. */
export function dataUrlToInlinePart(dataUrl: string): InlineDataPart | null {
  const m = /^data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl.trim());
  if (!m) return null;
  return { type: "inlineData", inlineData: { mimeType: m[1], data: m[2] } };
}

export type OnDeviceReadiness = "available" | "downloadable" | "downloading" | "unavailable";

/** Check Chrome Built-in AI (Gemini Nano Prompt API) availability on this device. */
export async function checkOnDeviceReadiness(): Promise<OnDeviceReadiness> {
  try {
    const lm = (globalThis as unknown as {
      LanguageModel?: { availability?: () => Promise<string> };
    }).LanguageModel;
    if (!lm || typeof lm.availability !== "function") return "unavailable";
    const st = await lm.availability();
    if (st === "available" || st === "readily") return "available";
    if (st === "downloadable" || st === "after-download") return "downloadable";
    if (st === "downloading") return "downloading";
    return "unavailable";
  } catch {
    return "unavailable";
  }
}

export { InferenceSource };

/** Map Firebase AI Logic InferenceSource to our app's badge source kind. */
export function mapInferenceSource(source?: InferenceSource | string | null): InferenceSourceKind {
  if (source === InferenceSource.ON_DEVICE) return "on_device";
  if (typeof source === "string" && source.toLowerCase() === "on_device") return "on_device";
  return "firebase_cloud";
}

export type SourceBadgeInfo = {
  label: string;
  detail: string;
  tone: "device" | "cloud" | "offline";
};

/** Human-readable Hybrid AI source badge shown on every AI answer. */
export function sourceBadgeMeta(source: InferenceSourceKind): SourceBadgeInfo {
  if (source === "on_device") {
    return { label: "On this device", detail: "Gemini Nano · offline-capable", tone: "device" };
  }
  if (source === "firebase_cloud") {
    return { label: "Google Cloud", detail: "Firebase AI · Gemini", tone: "cloud" };
  }
  return { label: "Built-in guide", detail: "PressForma guide · not AI", tone: "offline" };
}