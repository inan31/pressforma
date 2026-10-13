# খাতা, অর্ডার, কর্মচারী, সেটিং ও বাজারদর — একসাথে ঠিক করা

## ১. "অন্যান্য" ভাগ মোছা যাবে (কর্মচারী খাতা ও নোট)
- এখন "অন্যান্য" হলো ভাগ ছাড়া জিনিসের জায়গা, তাই মোছা যায় না।
- নতুন নিয়ম: "অন্যান্য" ট্যাবে মুছুন বোতাম থাকবে। চাপলে জিজ্ঞেস করবে, ভেতরের লোক/ফোল্ডার কোন ভাগে যাবে (বা "সব"-এ থাকবে)। কিছুই হারাবে না।
- ভাগ ছাড়া কিছু না থাকলে "অন্যান্য" ট্যাব দেখাবেই না।

## ২. অর্ডারের খাতা
- **"শেষ" বক্স ফেরত:** চলমান অর্ডারের তালিকার নিচে আলাদা রঙের বর্ডার দেওয়া "শেষ হওয়া অর্ডার" বক্স থাকবে। টিক দিলেই অর্ডার সেখানে চলে যাবে; ↩ চাপলে আবার উপরে ফিরবে। উপরের ফিল্টারও থাকবে।
- **উপর-নিচ সরানো:** প্রতিটা অর্ডারের পাশে ▲▼ তীর, নিজের সাজানো ক্রম মনে রাখবে।

## ৩. কর্মচারী ও অন্যান্য খাতা — প্রোফাইল
- প্রোফাইল খুললে বা নতুন বানালে নিচে বড় "সেভ করুন" বোতাম। পিছনে গেলেও নিজে সেভ হবে।
- বিবরণের নিচে প্রোফাইলের ছবি যোগ করার ঘর (একাধিক ছবি, নিজের কাছেই গোপন থাকবে)।

## ৪. সেটিং পাতা
- উপরের "শুরুর তালিকায় ফেরত" বোতামের নাম হবে "রিসেট"।
- মেশিনের "সর্বনিম্ন লম্বা / সর্বনিম্ন চওড়া" ঘর প্রথমে লুকানো; ছোট "আরো কিছু" বোতাম চাপলে দেখাবে।
- খরচের তালিকা: প্রতিটা ভাগ (যেমন লেমিনেশন) Auto Gang-এর প্রোডাক্টের মতো মোটা রঙিন বর্ডারের আলাদা বক্সে, প্রতি ভাগের আলাদা রং; ভেতরের জিনিসগুলো সেই বক্সের ভেতরে পরিষ্কার সারিতে। জট কমবে।

## ৫. PressForma বাজারদর — আলাদা পাতা, "লাইভ" চেহারা
- সেটিংয়ে শুধু একটা বড় কার্ড: "PressForma বাজারদর দেখুন →", চাপলে নতুন পাতা খুলবে।
- নতুন পাতায় উপরে সবুজ জ্বলা-নেভা "লাইভ" চিহ্ন + "শেষ আপডেট: তারিখ ও সময়"; লেখা থাকবে "দাম বাজার অনুযায়ী বদলাতে পারে"। আপনি দাম বদলালে পাতা খোলা থাকলেও নিজে নিজে নতুন দাম চলে আসবে।
- ভাগ অনুযায়ী বক্স: কাগজ, প্লেট, কাজের মাপ, খরচের তালিকা (প্রতিটা খরচের ভাগ আলাদা রঙিন বক্সে)। প্রতিটা জিনিস একটা কার্ডে: নাম, বড় করে দাম, কবে বদলেছে, দাম বেড়েছে না কমেছে (▲ লাল / ▼ সবুজ)।
- **কপি বোতাম ঠিক জায়গায় পাঠাবে:**
  - কাগজ → কাস্টমারের কাগজের দামে, প্লেট → প্লেটের দামে, মাপ → মাপের তালিকায়।
  - খরচ → কাস্টমারের সেই নামের ভাগে (না থাকলে একই নামে নতুন ভাগ বানিয়ে)। পুরো ভাগ একবারে কপির বোতামও থাকবে।
  - কপি হলে "কপি হয়েছে — সেটিংয়ে দেখুন" জানাবে; আগেই কপি থাকলে "আবার কপি" দেখাবে।
- **শুধু দেখার দাম (কপি নয়):** বাইন্ডিং-এর মতো যেগুলোর রেট জায়গা ভেদে আলাদা, আপনি অ্যাডমিন পাতায় সেগুলোকে "শুধু ধারণার জন্য" চিহ্ন দিতে পারবেন। কাস্টমার শুধু দেখবে, কপি বোতাম থাকবে না।
- আগের মতোই: সুইচ চালু করলে বাজারদর সরাসরি তালিকায় আসবে; মেয়াদ শেষ হলে শেষ পাওয়া দাম থাকবে; পুরোনো কোটেশন বদলাবে না।

## যা বদলাবে না
- হিসাবের নিয়ম, পুরোনো অর্ডার, খাতা, নোট, ছবি — সব আগের মতো থাকবে।

## Technical details
- Parties: OTHERS tab gets delete → reassigns `group_label=''` items to chosen group; hide tab when empty. Notes: same for folders with empty `group_label`.
- Orders: migration adds `shop_orders.sort_order integer default 0` (backfill by created_at); ▲▼ swap via updateOrder; list renders open orders then a bordered "Done" section.
- Parties profile: migration adds `parties.images text[] default '{}'`; reuse PhotoBox (private bucket); explicit Save button + save on unmount/back (debounced patch flushed).
- Settings: rename reset label; machine min W/H behind collapsible "আরো কিছু"; CostPresetsBox groups use rotating accent-colored thick borders (tokens only).
- New route `/market-rates` (protected) page; CentralPanel in Settings becomes a link card + toggles. Realtime: `ALTER PUBLICATION supabase_realtime ADD TABLE central_presets, central_price_history` and subscribe in useEffect → refreshCentral. Cost item flag `refOnly` stored in central costGroups JSON, editable in CentralManager; copy for cost items targets own costGroups by group name. Trend from latest history row per item_id.
- Tests: Others deletion reassigns items; order move swaps sort order; copy cost item lands in same-named group; refOnly items not copyable.
