// Firebase AI Logic client (Hybrid Inference: Gemini Nano on-device -> Cloud Gemini fallback).
// Uses public Firebase Web SDK configuration only (never private keys).
import { initializeApp, getApps, deleteApp, type FirebaseApp } from "firebase/app";
import {
  getAI,
  getGenerativeModel,
  GoogleAIBackend,
  InferenceMode,
  InferenceSource,
  type GenerativeModel,
} from "firebase/ai";
import {
  ESTIMATE_BATCH_JSON_SCHEMA,
  ESTIMATOR_SYSTEM_PROMPT,
  type HybridPreference,
} from "./estimator/schema";

export type FirebasePublicConfig = {
  apiKey: string;
  authDomain: string;
  projectId: string;
  appId: string;
};

const CFG_KEY = "pf.firebase.config.v1";
const APP_NAME = "pressforma-ai-logic";
const CLOUD_MODEL = "gemini-3.8-flash";

export function loadFirebaseConfig(): FirebasePublicConfig | null {
  // 1. Check build-time env vars (VITE_FIREBASE_*)
  const envKey = String(import.meta.env["VITE_FIREBASE_API_KEY"] ?? "").trim();
  const envProj = String(import.meta.env["VITE_FIREBASE_PROJECT_ID"] ?? "").trim();
  const envApp = String(import.meta.env["VITE_FIREBASE_APP_ID"] ?? "").trim();
  const envAuth = String(import.meta.env["VITE_FIREBASE_AUTH_DOMAIN"] ?? "").trim();
  if (envKey && envProj && envApp) {
    return { apiKey: envKey, projectId: envProj, appId: envApp, authDomain: envAuth || `${envProj}.firebaseapp.com` };
  }
  // 2. Check user-saved Firebase Web config in localStorage
  try {
    if (typeof localStorage === "undefined") return null;
    const raw = JSON.parse(localStorage.getItem(CFG_KEY) || "null");
    if (raw && raw.apiKey && raw.projectId && raw.appId) {
      return {
        apiKey: String(raw.apiKey).trim(),
        projectId: String(raw.projectId).trim(),
        appId: String(raw.appId).trim(),
        authDomain: String(raw.authDomain || `${raw.projectId}.firebaseapp.com`).trim(),
      };
    }
  } catch { /* ignore */ }
  return null;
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
  return existing ?? initializeApp(cfg, APP_NAME);
}

function toSdkMode(pref: HybridPreference): InferenceMode {
  if (pref === "only_on_device") return InferenceMode.ONLY_ON_DEVICE;
  if (pref === "only_in_cloud") return InferenceMode.ONLY_IN_CLOUD;
  return InferenceMode.PREFER_ON_DEVICE;
}

export function getHybridEstimatorModel(pref: HybridPreference): GenerativeModel | null {
  const app = getApp();
  if (!app) return null;
  const ai = getAI(app, { backend: new GoogleAIBackend() });
  return getGenerativeModel(ai, {
    mode: toSdkMode(pref),
    inCloudParams: {
      model: CLOUD_MODEL,
      systemInstruction: ESTIMATOR_SYSTEM_PROMPT,
      generationConfig: {
        responseMimeType: "application/json",
        responseJsonSchema: ESTIMATE_BATCH_JSON_SCHEMA as unknown as Record<string, unknown>,
        temperature: 0.1,
      },
    },
    onDeviceParams: {
      createOptions: {
        initialPrompts: [{ role: "system", content: [{ type: "text", value: ESTIMATOR_SYSTEM_PROMPT }] }],
      },
      promptOptions: {
        responseConstraint: ESTIMATE_BATCH_JSON_SCHEMA as unknown as object,
      },
    },
  });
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