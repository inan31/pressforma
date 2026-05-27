# Plan — Finish remaining share/voice work

## Current state
- Display page (`ProductDetailPage.tsx`) এ source file আর voice share সব direct `shareNative()` দিয়ে call হচ্ছে, `ShareComposer` modal পুরোপুরি removed।
- Voice recording (`VoiceRecorder.tsx`) এবং upload (`VoiceManager.tsx`) এখন `ensureOpusVoiceFile` দিয়ে Ogg/Opus এ normalize হচ্ছে।
- `share.ts` এ file share fail হলে download fallback আছে, clipboard fallback আর trigger হবে না file share এ।
- `voiceAudio.ts` helper তৈরী আছে — old `.webm` গুলোও share এর আগে Opus এ convert হবে।

## যা এখনো বাকি
1. **Verify runtime** — preview এ build error / console error আছে কিনা check, না থাকলে কাজ শেষ।
2. **Final cleanup** —
   - `VoiceManager.tsx` এ unused `ShareComposer` import + `shareOpen` / `shareItems` state এখনো রয়ে গেছে (line 9, 32–33, 196 area)। যদি admin panel এ এই composer আর কোথাও use না হয়, পুরো `ShareComposer` block + state + import remove করব।
   - `ProductDetailPage.tsx` এ কোনো leftover unused `ShareComposer` related import/state বাকি থাকলে remove করব।
3. **Voice share UX guard** — `ensureOpusVoiceFileFromUrl` fail হলে user-facing toast দেখাবে ("ভয়েস প্রস্তুত করা যায়নি, আবার চেষ্টা করুন") এবং তারপরও original file দিয়ে share try করবে যাতে কখনোই silent fail না হয়।
4. **Filename + MIME consistency** — share এর সময় filename সবসময় `.ogg` এবং MIME `audio/ogg;codecs=opus` হচ্ছে কিনা ProductDetailPage এর voice share path গুলোয় confirm করব।

## Files to touch
- `src/components/admin/managers/VoiceManager.tsx` — remove unused ShareComposer state/import/JSX (admin voice share এ যদি composer আর দরকার না থাকে)।
- `src/pages/ProductDetailPage.tsx` — voice share error path এ toast + safe fallback add, filename/MIME final check।
- (No new files. No backend/DB changes.)

## Expected result
- Build/runtime clean।
- Admin voice manager এ unused share modal code আর থাকবে না।
- Display page voice share এ transcode fail হলেও user কিছু একটা feedback পাবে আর share চেষ্টা হবে — "file not supported" silent failure আর হবে না।
