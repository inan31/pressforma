# মাপের ঘর সবসময় খোলা + প্লেটের দামের তালিকা

## ১. চওড়া × লম্বা ঘর কখনো বন্ধ হবে না
এখন "প্রচলিত মাপ" থেকে কিছু বাছলে চওড়া/লম্বা ঘর লুকিয়ে যায়। নতুন নিয়ম:

- ঘর দুটো **সবসময় দেখা যাবে**।
- সেটিংয়ের কোনো মাপ (A4, GTO, ফুল শিট ইত্যাদি) বাছলে → ঘরে মাপটা নিজে বসবে, তারপরও হাতে বদলানো যাবে।
- "নিজের মাপ" বাছলে → ঘর খালি হবে, নিজে লিখবেন।
- ঘরে হাতে মাপ বদলালে উপরের বাছাই নিজে "নিজের মাপ" হয়ে যাবে।

যেসব জায়গায় ঠিক হবে (সব এক জায়গা থেকে, তাই সব জায়গায় একসাথে):
- Job: কাজের মাপ, কাগজ/ফুল শিট, মেশিন
- Magazine: পৃষ্ঠার মাপ, কাগজ/ফুল শিট
- Gang হাতে সাজানো: কাগজ/ফুল শিট
- Gang কাজের সারি ও অটো গ্যাং-এ ঘর আগে থেকেই খোলা — ওগুলো যেমন আছে থাকবে।

## ২. প্লেটের দাম — সেটিং থেকে বাছাই
- সেটিং পাতায় নতুন অংশ **"প্লেটের দাম"**: নাম + দাম। শুরুতে থাকবে: GTO প্লেট, ডিমাই প্লেট, ডাবল ডিমাই প্লেট (দাম খালি — আপনি বসাবেন)। যোগ/মুছা/বদলানো যাবে।
- দামের তালিকার "প্লেট" সারিতে দামের ঘরের পাশে একটা ছোট বাছাই বাক্স: সেটিংয়ের প্লেটগুলো + "নিজের দাম"।
  - প্লেট বাছলে → দাম ঘরে নিজে বসবে, তারপরও হাতে বদলানো যাবে।
  - "নিজের দাম" → ঘর খালি, নিজে লিখবেন।
- লাগবে: Job, Gang হাতে সাজানো, Magazine (প্লেট সারি) ও অটো গ্যাং-এর প্লেটের দামের ঘর।
- সেটিংয়ে বদলালে সাথে সাথে সব পাতায় আসবে, রিফ্রেশ লাগবে না।

## যা বদলাবে না
হিসাবের নিয়ম (প্লেট × হাজার × রেট, ১০০০-এর কম হলেও পুরো ১০০০), পুরোনো সেভ, PDF — সব আগের মতো। বাছাই শুধু ঘরে সংখ্যা বসায়।

## Technical details
- `src/components/press/PresetSelect.tsx`: W×H inputs always rendered; `custom` state removed; dropdown value = matching preset id else `__custom`; choosing `__custom` calls `onW("")`/`onH("")`.
- `src/lib/settings/presets.ts`: add `PlatePreset {id,name,price}`, key `pf.presets.plates.v1`, defaults (GTO/ডিমাই/ডাবল ডিমাই, price ""), `loadPlates/savePlates`, include `plates` in `usePresetLists`, reset clears it.
- `src/pages/Settings.tsx`: new StepBox "প্লেটের দাম" (name, price, delete, add).
- `StepUI.tsx` `PriceRow`: optional `presets?: {id,label,value}[]` → small select ("নিজের দাম" clears) beside the always-visible input; used for plate rows in `JobSegment.tsx`, `Gang.tsx`, `Magazine.tsx`; AutoGang plate input gets the same small select.
- Record the "picker fills editable boxes, never hides them" rule in project knowledge/AGENTS.md.
