# PressForma — Hackathon readiness plan (Hybrid AI)

## What the winners had in common (from the shared analysis)
- AI sits inside the real work, not only as a chatbot (Mentelo, Pet Shelter).
- A clear reason for on-device AI: works when the internet is gone (Trail).
- The app still works if AI fails; user always confirms (AAC Board, Pet Shelter).
- Demo shows "on-device vs cloud" plainly and admits limits (Phonaify).

## Where PressForma already matches
- Firebase AI Logic hybrid mode (on-device first, cloud fallback) is in the code.
- AI understands Bangla/English order text; exact sizes and prices come from fixed formulas, then go to an editable calculator.
- Cash Memo AI reads text/screenshots into items; offline local reader exists.

## Gaps to fix before buying the cloud plan
1. Show on every AI answer a small badge: "On this device" or "Google Cloud" so judges see Hybrid working.
2. Offline demo path: with internet off, typing a bag/box order still gives a draft (on-device if available, else clearly labelled local reader), and the calculator still works.
3. Clear error messages in English for quota/high-demand/App Check failures, with a "fill manually" button so work never stops.
4. AI inside the work: an "Ask AI / fill from text" entry inside Single Job, Auto Gang and Cash Memo forms (already partly there) — make it consistent and visible.
5. One "How Hybrid AI works" panel on the AI page (3 steps diagram) for judges.
6. Check App Check / reCAPTCHA setup so cloud calls are verified; test one real cloud call after the subscription is active.

## Not changing
- Calculation formulas, prices, saved data, Book Studio removal, other features.

## Demo script (3 min)
Problem → type a Bangla bag order → badge shows device/cloud → dieline + sheet fit → open calculator → turn internet off and repeat → Cash Memo from a screenshot.

## Technical details
- Use InferenceSource from Firebase SDK result to set the badge (src/lib/ai/firebase.ts, EstimatorWorkspace, Cash Memo AI dialog).
- Error mapping in src/lib/ai/retry.ts.
- Tests: badge mapping and error-message mapping.

## Note
The six "winners" listed are from Chrome Built-in AI Challenge 2025, not confirmed for #BuildHybridAI; prizes cannot be guaranteed.
