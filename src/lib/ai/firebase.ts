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
const CLOUD_MODEL = "gemini-3.8-flash";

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
}): GenerativeModel | null {
  const app = getApp();
  if (!app) return null;
  const ai = getAI(app, { backend: new GoogleAIBackend() });
  return getGenerativeModel(ai, {
    mode: toSdkMode(opts.pref ?? "prefer_on_device"),
    inCloudParams: {
      model: CLOUD_MODEL,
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
  }, { timeout: 45_000 });
}

export function getHybridEstimatorModel(pref: HybridPreference): GenerativeModel | null {
  return getHybridJsonModel({
    systemPrompt: ESTIMATOR_SYSTEM_PROMPT,
    jsonSchema: ESTIMATE_BATCH_JSON_SCHEMA as unknown as Record<string, unknown>,
    pref,
    temperature: 0.1,
  });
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
  return { label: "Offline reader", detail: "No internet · local draft, not AI", tone: "offline" };
}