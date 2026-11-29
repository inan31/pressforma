# PressForma — Firebase Hybrid AI Hackathon Submission Guide

## 1. Project Pitch (Devpost Copy)

**Tagline:** Speak or type any print or packaging order — Firebase Hybrid AI extracts the job spec on-device, and PressForma's deterministic press engine computes exact open flat dielines, sheet layouts, and production costs.

### Inspiration
Print-shop estimators quote dozens of shopping bags, tuck boxes, auto-lock cartons, and leaflets every day. Customers send messy WhatsApp messages or voice notes in English or Bangla ("Sweet box 8x6x3 inch, 3000 pcs, 300 GSM"). Manually converting 3D dimensions into flat die-cut sizes, checking press gripper and cutting margins, and comparing full-sheet waste takes 10–15 minutes per quote — and one math slip ruins an entire board order.

### What It Does
- **Natural Language & Voice Input:** Type or speak a job description in English or Bangla (e.g., *"Shopping bag 8x10x3 inch, 2000 pcs, 4 colour, 170 GSM art paper"*).
- **Firebase AI Logic Hybrid Inference:** Uses `@firebase/ai` (`getAI` + `GoogleAIBackend` + `InferenceMode.PREFER_ON_DEVICE`) with strict JSON Schema output. On supported Chrome desktop devices, Gemini Nano parses the request locally (fast, private, zero cloud latency, offline-capable). On mobile or unsupported browsers, Firebase AI Logic automatically falls back to cloud Gemini.
- **Zero Hallucinated Math:** AI **never** invents flat sizes, sheet counts, or prices. PressForma's deterministic engineering engine calculates exact open flat dielines (1-part & 2-part shopping bags, tuck-end boxes, auto-lock bottom boxes, flat print jobs), renders a technical Cutting/Creasing SVG dieline, ranks the shop's own paper sheets and press machines by lowest waste %, and prefills the full Job or Box cost calculator in one click.
- **Transparent Inference Badge:** Every answer visibly shows **Firebase AI · On-device (Gemini Nano)** or **Firebase AI · Cloud (Gemini)** with latency in milliseconds. Every AI call (Estimator, in-page Ask AI, Cash Memo customer/line-item reading) goes through Firebase AI Logic only — there is no non-Firebase AI backup. Temporary Google errors (busy/timeout) are retried automatically.

### How We Built Hybrid AI
- `src/lib/ai/firebase.ts`: Initializes Firebase Web SDK + `getAI(app, { backend: new GoogleAIBackend() })` + `getGenerativeModel(ai, { mode: InferenceMode.PREFER_ON_DEVICE, onDeviceParams, inCloudParams })` and reads `result.response.inferenceSource`.
- `src/lib/ai/estimator/dielines.ts`: Deterministic packaging open-size formulas with editable shop allowances (glue flap, top fold, tuck tongue, auto-lock base, 1-part/2-part split).
- `src/lib/ai/estimator/sheetFit.ts`: Connects directly to PressForma's real offset imposition engine (`splitOptions`), shop press machines, and shop paper presets.
- `src/lib/ai/estimator/apply.ts`: One-click handoff into `/job?mode=single` or `/job?mode=box` without altering existing costing rules.

---

## 2. 3-Minute English Demo Video Script

- **0:00–0:25 (The Problem):** Show a real print-shop estimator receiving a customer message: *"Sweet box 8x6x3 inch tuck-in, 3000 pcs, 300 GSM Swedish board"*. Explain why calculating open flat size, picking sheets, and estimating press cost by hand is slow and error-prone.
- **0:25–0:55 (Live Hybrid AI on PressForma):** Open PressForma Home → click **AI Smart Estimator** (`/ai-estimator`). Point out the **Hybrid (On-device first)** selector and **Firebase AI Logic** status.
- **0:55–1:35 (Shopping Bag + Dieline + Sheet Fit):** Click or speak *"Shopping bag 8x10x3 inch, 2000 pcs, 4 colour, 170 GSM art paper"*. Show the **Firebase AI · On-device / Cloud badge** and latency. Show the editable spec card, live SVG dieline (**22.5" × 12.75"**), switch to **2-Part** bag (**11.5" × 12.75"**) to see smaller press machines fit immediately, and compare sheet waste %.
- **1:35–2:15 (One-Click Handoff to Real Calculator):** Click **Open in Calculator**. Show all fields (job name, quantity, flat width & height, colours, picked sheet & press) prefilled in PressForma's offset calculator — with live sheet cutting layout, plates, and full job cost.
- **2:15–2:45 (Auto-Lock Box in mm + Multilingual + In-Job "Ask AI"):** Inside `/job?mode=box`, click **Ask AI** → enter *"Auto-lock bottom medicine box 100x60x140 mm, 5000 pcs, 4/0"* (or Bangla digits) → show automatic mm-to-inch conversion, uncertainty alerts when details are missing, and instant apply.
- **2:45–3:00 (Closing):** Emphasize the core hybrid-AI design principle: **AI understands human language on-device or in the cloud; deterministic printing engineering guarantees 100% accurate quotes.**

---

## 3. Firebase Console Setup Checklist (5 Minutes)

1. Go to **Firebase Console** (`console.firebase.google.com`) → **Create a project**. The free Gemini Developer API tier allows only about 20 requests per day per model — upgrade the project to the **Blaze (pay-as-you-go)** plan before recording the demo and before judging so the app never hits the daily limit.
2. In Project Settings → **Add app → Web (`</>`)** → copy the `firebaseConfig` snippet (`apiKey`, `authDomain`, `projectId`, `appId`).
3. In the left sidebar, open **AI Logic** → click **Get started** → enable **Gemini Developer API** (no credit card required for free tier).
4. Open PressForma → `/ai-estimator` → click **Connect Firebase AI** → paste your `firebaseConfig` snippet → click **Save Firebase Config** (or set `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID`, `VITE_FIREBASE_AUTH_DOMAIN` in your deployment environment).
5. To test **On-device Gemini Nano** in Chrome desktop (139+): open `chrome://flags`, enable **Prompt API for Gemini Nano** and **Optimization Guide On Device Model**, restart Chrome, then run an estimate and verify the green **On-device AI (Gemini Nano)** badge!
---

## 4. Submission Checklist

1. **AI quota:** Firebase project `pressforma-ai` on the Blaze plan (otherwise ~20 AI answers/day).
2. **Live test:** Chrome desktop → `/ai-estimator` → ask one shopping-bag question → badge shows *Firebase AI*.
3. **GitHub:** connect the Lovable project to GitHub and copy the repository link.
4. **Hosted demo:** publish the app and copy the public link.
5. **Video:** record the 3-minute script above (English voice or English subtitles), upload to YouTube (public or unlisted).
6. **Devpost:** paste Section 1 text, repository link, demo link and video link → Submit before the deadline shown on the Devpost page.
