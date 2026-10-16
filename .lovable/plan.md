# নতুন ব্যবহারকারীর জন্য "শুরুর সেটিং" (অ্যাডমিন নিয়ন্ত্রিত)

## যা বুঝেছি
- এখন নতুন কেউ ঢুকলে সেটিং-এ কিছু পুরোনো নমুনা জিনিস (কাগজ, প্লেট, মাপ, মেশিন) থেকে যায়, কিছু আবার একদম ফাঁকা। এটা এলোমেলো।
- আপনি (অ্যাডমিন) একটা আলাদা পাতায় "শুরুর সেটিং" বানিয়ে রাখবেন: কাগজ ও দাম, প্লেটের দাম, ছাপার রেট, মেশিন, মাপ, অন্যান্য খরচ। নিয়মিত বদলাতে পারবেন।
- নতুন ব্যবহারকারী প্রথমবার ঢুকলেই এগুলো তার নিজের সেটিং-এ বসে যাবে। তাকে কিছু খুঁজে যোগ করতে হবে না।
- এরপর জিনিসগুলো তার নিজের: বদলাতে, মুছতে, নতুন যোগ করতে, বাজারদর থেকে আনতে পারবে। "শুরুর সেটিং-এ ফেরত যান" বোতাম চাপলে আবার আপনার বানানো শুরুর সেটিং ফিরে আসবে।
- আপনার নিজের সেটিং আলাদা থাকবে; শুরুর সেটিং বদলালে আপনার নিজের সেটিং বদলাবে না।
- বাজারদর যেমন আছে তেমনই থাকবে।

## কী হবে
1. **অ্যাডমিনে নতুন পাতা "শুরুর সেটিং"**: বাজারদরের মতো একই ধাঁচে কাগজ, প্লেট, মাপ, মেশিন ও ছাপার রেট, অন্যান্য খরচের তালিকা। সেভ করলে সবার জন্য জমা হবে। শুধু অ্যাডমিন বদলাতে পারবেন।
2. **নতুন ব্যবহারকারী প্রথম ঢুকলে**: তার ফোন/কম্পিউটারে সেটিং ফাঁকা বা কখনো বসানো না হলে শুরুর সেটিং নিজে থেকে বসে যাবে (একবারই)।
3. **পুরোনো ব্যবহারকারী**: তাদের নিজের বসানো সেটিং কখনো নিজে থেকে মুছবে না। তারা চাইলে সেটিং পাতা থেকে "শুরুর সেটিং আনুন" চাপতে পারবে, আগে নিশ্চিত করতে জিজ্ঞেস করা হবে।
4. **পুরোনো নমুনা জিনিস সরানো**: কোডে বসানো পুরোনো নমুনা কাগজ/প্লেট ইত্যাদি বাদ যাবে; ভবিষ্যতে শুরুর জিনিস শুধু আপনার পাতা থেকেই আসবে। শুরুর সেটিং খালি থাকলে নতুন ব্যবহারকারী ফাঁকা সেটিং পাবে।
5. আগের সেভ করা কাজ, হিসাব, PDF কিছুই বদলাবে না।

## খেয়াল রাখার কথা
- সেটিং এখন প্রতিটা ফোন/কম্পিউটারে আলাদা জমা থাকে। তাই কেউ নতুন ফোনে ঢুকলে সেখানে শুরুর সেটিং বসবে (তার আগের ফোনের সেটিং নয়)।

## Technical details
- New `central_presets` kinds prefixed `default:` (papers, plates, sizes, machines, costGroups, laserRates, digitalMedia) via an admin-only RPC `admin_publish_defaults` (has_role check, audit row); members read via existing select policy. No new table needed; verify existing RLS allows select on new kinds and admin-only writes.
- `src/lib/defaults.ts`: fetch defaults, `applyDefaults()` writes into existing localStorage keys (presets.ts, magazine/machines.ts, rates, laser/digital stores) with fresh ids; flag `pf.defaults.applied.v1`. Called once after login in `useAuth` when flag missing and no own data saved.
- Replace hardcoded seed values (DEFAULT_PAPERS/PLATES prices, laser `defaultRates`, etc.) with empty lists, keeping BUILTIN machine definitions per memory (GTO/Demai/Double Demai).
- Admin page `src/pages/admin/DefaultsManager.tsx` reusing CentralManager editors; route under AdminRoute; link in Admin.
- Settings: "শুরুর সেটিং আনুন" button with confirm dialog.
- Tests: applyDefaults fills empty storage once, never overwrites existing own data, reset replaces after confirm.
