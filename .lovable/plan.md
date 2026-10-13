# খরচের ভাগ + সেন্ট্রাল দামের সেটিং

দুইটা কাজ: (১) সেটিংয়ের খরচের তালিকা ভাগ ভাগ করা, (২) আপনার "বড় সেটিং" থেকে সব কাস্টমারের কাছে লাইভ দাম পাঠানো।

## ১. খরচের তালিকা ভাগে ভাগে
```text
[লেমিনেশন]            [+ জিনিস যোগ] [ভাগ মুছুন]
   ম্যাট লেমিনেশন   [ ]×[ ]×[ ]×[ ] = [ ]
   গ্লস লেমিনেশন    ...
   স্পট ইউভি        ...
[ফয়েল]
   গোল্ড ফয়েল ...
[বাইন্ডিং]
   ...
[+ নতুন ভাগ]
```
- প্লেটের দামের নিচে যেমন আলাদা ভাগ আছে, ঠিক তেমন দেখাবে।
- প্রতিটা জিনিস তার নিজের ভাগের ভেতরেই যোগ হবে, তাই ক্রম গুলিয়ে যাবে না। ভাগ ও জিনিস উপরে-নিচে সরানো যাবে।
- কাজের ভেতর "সেটিং থেকে নিন" চাপলে আগে ভাগ, তারপর জিনিস দেখাবে (লেমিনেশন → ম্যাট)।
- আগে থেকে ভরা: লেমিনেশন (ম্যাট, গ্লস, স্পট ইউভি), ফয়েল, বাইন্ডিং, ডাই-কাট — নাম ও ঘর।
- আপনার পুরোনো খরচগুলো হারাবে না — খুললে "আগের খরচ" নামের একটা ভাগে চলে যাবে।

## ২. সেন্ট্রাল সেটিং (আপনার বড় সেটিং)
**আপনার দিক (অ্যাডমিন পাতায় নতুন "সেন্ট্রাল দাম" ঘর):**
- কাগজ (যেমন 23×36, 500 শিট = 3200 টাকা), প্লেট (GTO 120, ডিমাই 220…), খরচের ভাগ (লেমিনেশন, ফয়েল…), কাজের মাপ।
- সেভ করলেই সব কাস্টমারের কাছে চলে যাবে। প্রতিটা দামের পাশে "শেষ আপডেট: তারিখ"।

**কাস্টমারের দিক (তার সেটিং পাতায়):**
- উপরে একটা সুইচ: "PressForma-র বাজারদর ব্যবহার করুন" — কাগজ, প্লেট, খরচ, মাপ — প্রতিটার আলাদা সুইচ।
- সুইচ চালু: আপনার দামগুলো তালিকায় "বাজারদর" চিহ্ন দিয়ে আসবে (বদলানো যাবে না, আপনি আপডেট করলে নিজে বদলাবে)। তার নিজের যোগ করা জিনিসও পাশে থাকবে।
- "নিজের কপি বানান" বোতাম: বাজারদর একটা কপি করে নিজের মতো দাম বসাতে পারবে।
- সুইচ বন্ধ: আগের মতো শুধু নিজের তালিকা। কিছুই চাপিয়ে দেওয়া হবে না।
- পুরোনো সেভ করা কোটেশনের দাম বদলাবে না — নতুন কাজে শুধু নতুন দাম বসবে।

## ৩. বাড়তি সুবিধা (ভ্যালু বাড়াতে)
- **দাম বদলের খবর:** আপনি দাম বদলালে কাস্টমার সেটিং খুললে দেখবে "23×36 কাগজ: 3200 → 3350 (১৩ অক্টোবর)"।
- **দামের ইতিহাস:** প্রতিটা বাজারদরের আগের দাম কবে কত ছিল দেখা যাবে।
- **সদস্যদের জন্য:** বাজারদর শুধু মেয়াদ চালু থাকা কাস্টমার পাবে; মেয়াদ শেষ হলে শেষ পাওয়া দামগুলোই থেকে যাবে, নতুন আপডেট আসবে না — মেয়াদ বাড়ানোর একটা কারণ।
- ইন্টারনেট না থাকলেও শেষ পাওয়া দাম দিয়ে কাজ চলবে।

## যা বদলাবে না
- ছাপা, প্লেট, কাগজ, মেশিনের হিসাবের নিয়ম একদম আগের মতো; বাজারদর শুধু ঘরে সংখ্যা বসায়।
- নিজে নিজে সব কিছু যোগ করার স্বাধীনতা থাকবে।

## Technical details
- Cost groups: `pf.presets.costGroups.v1` = `{id,name,items:CostPreset[]}[]`; migrate the flat `useCostPresets` list into a "আগের খরচ" group on first load; flatten helper keeps existing job pickers working, picker UI grouped.
- New tables: `central_presets(kind text pk: papers|plates|sizes|costGroups, data jsonb, updated_at)` and `central_price_history(id, kind, item_id, name, old_price, new_price, changed_at)`. GRANT SELECT to authenticated, ALL to service_role; RLS SELECT for `account_is_active()` users, writes admin-only via `has_role`.
- Client: `useCentral()` fetches once per session, caches in localStorage (offline/expired fallback). Per-kind toggles in localStorage. Merge = central items (id prefixed `c:`, read-only, badge) + own items; existing loaders (`loadPapers`, `loadPlates`, `loadSizes`, cost groups) return merged lists so PresetSelect/PlatePick need no change.
- Admin "সেন্ট্রাল দাম" tab reuses the same editors writing to cloud; save diff writes history rows; "what changed" uses last-seen timestamp in localStorage.
- Tests: legacy flat costs migrate into one group intact; merge with toggle off returns own list only; history diff detects a price change.
