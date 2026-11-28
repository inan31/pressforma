# Firebase Hybrid AI for PressForma (hackathon)

## What the Firebase docs say (read today)
- Hybrid = AI runs inside the user's Chrome (on-device, Gemini Nano) when possible, and automatically falls back to Google's cloud Gemini model otherwise.
- On-device works only on desktop Chrome 139+; phones and other browsers use the cloud fallback.
- On-device supports: single-turn text, text + photo (JPEG/PNG), and structured JSON output. No chat.
- Required: a Firebase project, Firebase AI Logic SDK (v12.5+), and App Check (enforced since 2 Nov 2026, uses reCAPTCHA on web).
- Gemini 2.5 models are being retired; use a current model such as gemini-3.5-flash-lite for the cloud side.

## What we build
1. "AI Job Assistant" on Single Job and Auto Gang: the user types or pastes an order in plain words (any language) or attaches a photo of a hand-written order, e.g. "5000 leaflets A4, both sides 4 colour, 100gsm art paper". AI returns JSON (size, quantity, colours front/back, sides, paper, GSM). The app fills the normal fields; the user checks and presses calculate. AI never does the maths — the existing layout and costing engines do.
2. Cash Memo / Quotation AI reader moves to the same hybrid path (on-device first, cloud fallback), keeping the current result format.
3. A small badge on each AI result: "On-device (private, offline)" or "Cloud".
4. A simple fallback: if Firebase is not set up or fails, the field-fill just shows an error and the manual form keeps working.

## What you need to do (I will guide with screenshots)
- Create a free Firebase project, add a Web app, copy its config.
- Turn on Firebase AI Logic (Gemini Developer API) and App Check with reCAPTCHA Enterprise, adding the site domains.
- Later: GitHub link, 3-minute English video, Devpost text (I will write the text).

## Technical details
- Add `firebase` package; `src/lib/ai/firebaseHybrid.ts` with `getAI`, `getGenerativeModel(ai, { mode: InferenceMode.PREFER_ON_DEVICE, inCloudParams: { model } })`, `responseSchema` for JSON, App Check init.
- Firebase web config is publishable, stored in code/env; no private secret.
- `src/components/job/AiJobAssistDialog.tsx`; mapping to existing Job/Auto Gang input state only (no engine change), validated against units (inches stored).
- Quotation `aiExtract.ts` gets a hybrid path; the existing Cloud function stays as last fallback.
- Tests: JSON-to-fields mapping (both sides, Work-and-Turn hint, units) and English coverage entries.
- AGENTS.md rule: AI only fills inputs; engines compute.

## Order
1. Firebase setup with the user. 2. Hybrid helper + Job assistant. 3. Auto Gang. 4. Cash Memo switch. 5. Tests and desktop-Chrome/mobile check. 6. Devpost text and video script.
