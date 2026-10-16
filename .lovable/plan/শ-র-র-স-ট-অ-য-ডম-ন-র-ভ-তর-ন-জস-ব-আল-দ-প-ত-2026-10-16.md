# শুরুর সেটিং: অ্যাডমিনের ভেতরে নিজস্ব আলাদা পাতা

## যা বুঝেছি
- আপনার নিজের সেটিং আপনার মতোই থাকবে, ওটা নিয়ে কোনো ঝামেলা নেই।
- নতুন ব্যবহারকারীদের জন্য আলাদা একটা "শুরুর সেটিং" পাতা চাই। সেখানে সরাসরি কাগজ, প্লেট, ছাপার রেট, মেশিন, মাপ, অন্যান্য খরচ, লেজার আর ব্যানারের রেট লিখবেন, বদলাবেন, মুছবেন।
- যখন খুশি রেট বাড়াবেন-কমাবেন, "সেভ করুন" চাপলেই নতুনদের জন্য জমা হবে।
- নতুন ব্যবহারকারী প্রথম ঢুকেই এগুলো নিজের সেটিং-এ পাবে। পরে সে বদলাতে, সব মুছে নতুন করতে, বা আবার "শুরুর সেটিং আনুন" চাপতে পারবে।
- আগের নমুনা জিনিসগুলো আপাতত এই পাতাতেই থাকবে, যাতে সব নতুন করে লিখতে না হয়। মূলত সব শুরুর জিনিস এই পাতা থেকেই আসবে।
- আপনি পুরোনো ব্যবহারকারী, তাই আপনার নিজের সেটিং-এ কিছুই বদলাবে না। এই ব্যবস্থা শুধু একদম নতুন ব্যবহারকারীদের জন্য; পরে তারা যা খুশি বদলাতে পারবে।

## কী বদলাবে
1. **অন্য পাতায় যাওয়া বন্ধ**: "সাজানো চালিয়ে যান" চাপলে আর সেটিং পাতায় বা অন্য কোথাও লাফাবে না। অ্যাডমিন → "শুরুর সেটিং" খুললেই সরাসরি সেই পাতাতেই সব তালিকা দেখাবে, লিখে বদলানো যাবে।
2. **পাতার চেহারা**: আপনার চেনা সেটিং পাতার মতো একই ঘর (অফসেট / লেজার / ব্যানার ভাগ, কাগজ, প্লেট, মেশিন ও রেট, মাপ, খরচ)। উপরে স্পষ্ট লেখা থাকবে "এটা নতুন ব্যবহারকারীদের শুরুর সেটিং — আপনার নিজের সেটিং নয়"।
3. **সেভ বোতাম**: পাতার উপরে ও নিচে বড় "সেভ করুন" বোতাম। সেভ না করে বের হতে চাইলে জিজ্ঞেস করবে।
4. **আপনার নিজের সেটিং নিরাপদ**: এই পাতা থেকে বের হলেই (অন্য ট্যাবে গেলে, পাতা বন্ধ করলে, বা পাতা আবার খুললে) আপনার নিজের সেটিং নিজে থেকে ফিরে আসবে। আপনার হিসাবের পাতায় কখনো শুরুর সেটিং ঢুকে যাবে না।
5. **প্রথমবার**: এখনো সেভ না থাকলে আগের সব নমুনা দেখাবে। একবার সেভ করলে পরের বার শেষ সেভ করা জিনিস দেখাবে। আপনি আজ 14:08-এ একবার সেভ করেছেন, সেটাই খুলবে।
6. **"আরও" অংশ** আগের মতো থাকবে: চাইলে নিজের সেটিং সরাসরি শুরুর সেটিং হিসেবে রাখা যাবে।
7. ব্যবহারকারীর দিকে কিছু বদলাবে না: প্রথম ঢুকলে একবার পাবে, নিজের বসানো জিনিস কখনো মুছবে না, "শুরুর সেটিং আনুন" বোতাম থাকবে।

## পরীক্ষা
- অ্যাডমিন হিসেবে পাতা খুলে একটা কাগজের দাম বদলে সেভ, তারপর নিজের সেটিং পাতায় গিয়ে দেখা যে নিজেরটা বদলায়নি।
- পাতা থেকে সেভ না করে বের হয়ে আবার ঢুকলে নিজের সেটিং ঠিক আছে কিনা।

## Technical details
- Root cause of the jump: the old flow did a full reload to `/settings` using a swap of localStorage keys; replace it entirely with an in-tab editor so no navigation happens.
- Extract Settings page body (offset/laser/digital sections, without the member-only "শুরুর সেটিং আনুন"/রিসেট buttons and DefaultsEditBanner) into a reusable `SettingsEditor` component; Settings page and DefaultsManager both render it.
- DefaultsManager: on mount call `startEditingDefaults(published)` (backup own keys, apply defaults + samples), render `SettingsEditor` keyed after swap; on unmount, `beforeunload`, and tab change call `stopEditingDefaults()`. On app start (main/AuthProvider), if editing flag is set and the current route is not the defaults tab, restore backup (crash/close safety). Save = `publishDefaults(editedSnapshot())`, then refresh "last saved".
- Dirty tracking via `pf:settings-changed` events to confirm before leaving.
- Remove DefaultsEditBanner usage from Settings; keep `firstRun`/`resetToDefaults` unchanged.
- Tests in `src/lib/__tests__/defaults.test.ts`: leaving restores own settings exactly; startup recovery restores when flag left over; publish uses edited values.
