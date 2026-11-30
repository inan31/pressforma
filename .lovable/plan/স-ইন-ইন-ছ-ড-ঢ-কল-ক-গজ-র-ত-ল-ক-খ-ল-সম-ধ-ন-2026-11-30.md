# সাইন-ইন ছাড়া ঢুকলে কাগজের তালিকা খালি — সমাধান

## কী পাওয়া গেছে (যাচাই করা)
- আপনার "শুরুর সেটিং"-এ কাগজ আছে: ফুল শিট 80 gsm offset (23×36), Sticker (20×30), Sweedish board (28×44)।
- কিন্তু এই শুরুর সেটিং এখন শুধু **সাইন-ইন করা** মানুষের কাছে যায়, আর সেটাও অ্যাকাউন্ট খোলার পর।
- সাইন-ইন ছাড়া কেউ ঢুকলে অ্যাপ নিজের ভেতরের তালিকা দেখায়, আর ভেতরের কাগজের তালিকাটা খালি। তাই ড্রপডাউনে কিছু আসে না।

## কী করব
1. সাইন-ইন ছাড়া কেউ ঢুকলেও আপনার শুরুর সেটিং (কাগজ, মাপ, প্লেট, মেশিন, রেট ইত্যাদি) তার ফোন/ব্রাউজারে বসে যাবে — শুধু যদি তার আগে থেকে নিজের কোনো সেটিং না থাকে।
2. তার নিজের বদলানো সেটিং কখনো মুছে যাবে না বা বদলাবে না।
3. পরে সে অ্যাকাউন্ট খুললে আগের মতোই আপনার শুরুর সেটিং পাবে — কিছু বদলাবে না।
4. হিসাবের নিয়ম, দাম, সেভ করা কাজ — কিছুই বদলাবে না।

## Technical details
- `app_defaults` read policy is authenticated-only; add a separate anon SELECT policy (`using (true)`, no has_role) + GRANT SELECT to anon. Data is the admin's published starter presets meant for everyone.
- In `useAuth` (no uid branch) call a new `runGuestDefaults()` in `src/lib/defaults.ts`: fetch defaults, apply only when `!hasOwnSettings()` and a device flag (`"anon"` in the applied list) isn't set; then `notifySettings()`.
- Add a test in the existing defaults tests: guest apply fills empty storage, never overwrites existing keys.
- Verify in browser signed-out: paper dropdown on Job shows the 3 papers.
