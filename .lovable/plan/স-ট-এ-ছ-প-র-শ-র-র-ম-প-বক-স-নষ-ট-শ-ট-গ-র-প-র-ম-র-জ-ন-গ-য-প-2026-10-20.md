# সেটিং-এ "ছাপার শুরুর মাপ" বক্স (নষ্ট শিট, গ্রিপার, মার্জিন, গ্যাপ)

## যা হবে
1. **সেটিং পাতায় নতুন বক্স** "ছাপার শুরুর মাপ"। এতে ৪টা ঘর থাকবে: নষ্টের অতিরিক্ত ফুল শিট, গ্রিপার, চারপাশে মার্জিন, প্রতিটা প্রোডাক্টের মাঝে গ্যাপ। মাপগুলো মিমি/সেমি/ইঞ্চিতে লেখা যাবে।
2. **নতুন কাজ খুললেই ঘরগুলো ভরা থাকবে।** একক জব, এক শিটে অনেক কাজ, অটো লেআউট, ম্যাগাজিন, নোটবুক আর ক্যালেন্ডারে নতুন কাজ খুললে "মেশিন আর রেট (আরও সেটিং)"-এর এই ৪টা ঘরে সেটিং-এর মান নিজে থেকে বসবে। প্রতিটা কাজে আগের মতোই হাতে বদলানো যাবে, আর সেই বদল শুধু ওই কাজেই থাকবে।
3. **আগে সেভ করা কাজ** যে মান দিয়ে সেভ হয়েছিল সেই মানেই খুলবে। তাই পুরোনো কাজের দাম বদলাবে না।
4. **সেটিং-এর ঘর খালি রাখলে** সব আগের মতোই চলবে।
5. **অ্যাডমিনের "শুরুর সেটিং"-এও এই বক্স থাকবে।** অ্যাডমিন যা লিখবেন, নতুন ব্যবহারকারীরা প্রথম ঢুকেই সেটা পাবেন। পুরোনো ব্যবহারকারীদের নিজের সেটিং বদলাবে না।
6. ফর্মার কাজে (ম্যাগাজিন, নোটবুকের ফর্মা) গ্যাপ আগের মতোই কোনো কাজ করবে না।

## পরীক্ষা
- সেটিং-এ গ্রিপার 0.5 লিখে নতুন একক জব খুললে ঘরে 0.5 দেখায়। ওই কাজে বদলালে সেটিং বদলায় না।
- পুরোনো সেভ খুললে আগের মানই দেখায় আর দাম হুবহু মেলে।
- শুরুর সেটিং-এ মান দিলে নতুন ব্যবহারকারী সেটা পায়।
- আগের সব হিসাবের পরীক্ষা আবার চালানো হবে।

## Technical details
- New localStorage key `pf.pressExtras.v1` `{spare,gripper,margin,gap}` (inch strings, same as UnitInput) with get/set helpers in `src/lib/settings/pressExtras.ts`; add the key to `DEFAULT_KEYS` in `src/lib/defaults.ts` so admin defaults and backup snapshot carry it.
- Settings.tsx: new hash section with PressExtrasRow-style inputs.
- Seed only on fresh state creation: `emptyJob`/gang `compute.ts` empty state, `emptyAuto`, magazine and diary empty states read the helper; loaded saves keep stored values. Keep golden tests passing by seeding outside pure engine defaults (UI "new" factories), or tests pass explicit values.
- Test: `src/lib/__tests__/pressExtras.test.ts` (seed applied to new state, saved state untouched, defaults key included).
