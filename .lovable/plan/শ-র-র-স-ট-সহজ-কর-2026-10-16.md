# শুরুর সেটিং সহজ করা

## এখন সমস্যা কী
- অ্যাডমিনের "শুরুর সেটিং" পাতায় শুধু সংখ্যা দেখায় (কাগজ: 0, প্লেট: 0)। আসল জিনিস দেখা বা বদলানো যায় না।
- পুরোনো নমুনা কাগজ/প্লেট/মাপ সেখানে গোনা হয় না, তাই মনে হয় সব মুছে গেছে।
- নিজের সেটিং বদলে তারপর "রাখুন" চাপতে হয়, এটা ঝামেলা আর বোঝা কঠিন।

## নতুন ব্যবস্থা
1. অ্যাডমিন → "শুরুর সেটিং"-এ একটাই বড় বোতাম: **"শুরুর সেটিং সাজান"**।
2. চাপলে চেনা সেটিং পাতাটাই খুলবে, উপরে রঙিন দাগ: "আপনি এখন নতুন ব্যবহারকারীদের শুরুর সেটিং সাজাচ্ছেন"।
3. প্রথমবার সেখানে **আগের সব নমুনা** থাকবে: কাগজ, প্লেট, কাজের মাপ, মেশিন ও ছাপার রেট, অন্যান্য খরচ, লেজার রেট, ব্যানার মিডিয়া। কিছুই মুছবে না।
4. আপনি সেখানে যা খুশি কাটবেন, মুছবেন, যোগ করবেন, বাজারদর থেকে আনবেন। একদম সাধারণ সেটিং-এর মতো।
5. উপরের দাগে দুটো বোতাম:
   - **"সেভ করুন"**: নতুনদের জন্য রেখে দেবে, আপনার নিজের সেটিং আগের মতো ফিরে আসবে।
   - **"বাতিল"**: কিছু না রেখে নিজের সেটিং-এ ফিরে যাবে।
6. পরে আবার "সাজান" চাপলে শেষবার যা সেভ করেছিলেন সেটাই খুলবে।
7. আপনার নিজের সেটিং আলাদাই থাকবে, শুরুর সেটিং সাজালে বদলাবে না।
8. অ্যাডমিন পাতায় সংখ্যাগুলো ঠিকঠাক দেখাবে (নমুনা সহ), আর শেষ কবে সেভ হয়েছে।
9. পুরোনো "আমার সেটিং শুরুর সেটিং হিসেবে রাখুন" বোতাম ছোট করে নিচে "আরও" অংশে রাখা হবে, যাতে গুলিয়ে না যায়।

ব্যবহারকারীর দিক আগের মতোই: নতুন কেউ প্রথমবার ঢুকলে এগুলো পাবে, পরে নিজে বদলাতে/মুছতে পারবে; সেটিং-এ "শুরুর সেটিং আনুন" বোতাম থাকবে। আগের নমুনা জিনিসগুলো অ্যাপ থেকে সরানো হবে না।

## যাচাই
- অ্যাডমিন হিসেবে ঢুকে "সাজান" খুলে নমুনা কাগজ আছে কিনা দেখা, একটা কাগজ মুছে আর একটা যোগ করে সেভ করা, তারপর নিজের সেটিং অক্ষত আছে কিনা দেখা।
- একটা ছোট পরীক্ষা: সাজানো শেষে নিজের সেটিং ফেরত আসে, আর প্রথম শুরুর সেটিং-এ সব নমুনা থাকে।

## Technical details
- Edit mode = swap: on "সাজান", back up admin's own DEFAULT_KEYS values to `pf.defaults.backup.v1`, set flag `pf.defaults.editing.v1`, then load published snapshot into the keys; if none published, materialize built-in samples (DEFAULT_SIZES/PAPERS/PLATES, BUILTIN machines, laser/digital/cost defaults via their loaders) so nothing is missing.
- Settings.tsx reads the flag and shows a sticky banner with Save (publishDefaults(snapshot with materialized lists) then restore backup) and Cancel (restore backup). Hide "শুরুর সেটিং আনুন"/reset buttons in edit mode.
- On app load, if editing flag exists, keep the banner so an unfinished edit can be saved or cancelled; backup is never lost.
- `snapshot()` fills missing keys with effective defaults so counts and published data include samples; central-market items stay stripped as today.
- Only admins (server role check already used by admin page) see the button; publish still goes through admin-only write rules.
- Add bun test in existing defaults tests for: backup/restore round-trip and first defaults containing built-in samples.
