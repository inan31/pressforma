# সদস্য আবেদন ও ব্যবহারকারী আলাদা করা

## যা বানানো হবে

**১. Admin-এ নতুন বিভাগ "ব্যবহারকারীর আবেদন"**
- উপরে দুই ট্যাব: **দেশীয় আবেদন** ও **বিদেশি আবেদন**।
- প্রতিটার ভেতরে ছোট ফিল্টার: নতুন (যাচাই বাকি) · ট্রায়ালে চলছে · ট্রায়াল শেষ (টাকা দেয়নি) · হোল্ড।
- দেশ ঠিক হবে ফর্মে দেওয়া দেশ দিয়ে: বিদেশি পাতা থেকে এসে কেউ Bangladesh দিলে সে দেশীয় আবেদনে যাবে এবং দেশীয় প্ল্যান পাবে।
- আবেদনকারী খুললে তার ফর্মের সব তথ্য দেখা যাবে (নাম, ব্যবসা, দেশ, শহর, ফোন, কাজের ধরন, মেশিন, প্ল্যান)। সাথে থাকবে পরিচয় ও নোট, মেয়াদ ও টাকা, ডিভাইস, নিরাপত্তা, মেমোরি, ব্যাকআপ, সংরক্ষিত কাজ — ব্যবহারকারীর মতোই।
- বোতাম: "__ দিনের ট্রায়াল দিন" (২/৩/৭ বা নিজের সংখ্যা), "হোল্ড করুন / হোল্ড তুলুন", "যাচাইয়ের ইমেইল আবার পাঠান", "টাকা নিন / মেয়াদ দিন", এবং লাল **"আবেদন বাতিল / মুছুন"**। মুছার আগে নিশ্চিত করতে হবে।
- টাকা নিয়ে মেয়াদ দিলেই সে নিজে থেকে **ব্যবহারকারী** পাতায় চলে যাবে।

**২. "ব্যবহারকারী" পাতা = শুধু টাকা দেওয়া আসল সদস্য**
- এখানে থাকবে শুধু যারা টাকা দিয়েছে বা আপনি নিজে যোগ করেছেন। আবেদনকারী এখানে আর দেখাবে না।
- প্রতিজনের পাশে স্পষ্ট লেখা থাকবে: "ইমেইল যাচাই হয়েছে" বা "যাচাই হয়নি"। যাচাই না হলে "যাচাইয়ের লিংক আবার পাঠান" বোতাম থাকবে, যতবার দরকার পাঠানো যাবে।
- পরিচয় ও নোট শুরুতে ফর্মের তথ্য থেকে ভরা থাকবে, আপনি পরে বদলাতে পারবেন। সদস্য নিজের "My Account"-এ যা লিখবে, তা আপনার এই তথ্য বদলাবে না।

**৩. "অ্যাকাউন্ট সাহায্য" সহজ করা**
- "অপেক্ষমাণ আবেদন" বক্স সরানো হবে। পাসওয়ার্ড ভুলে গেলে সদস্য WhatsApp করবে, আর আপনি সদস্যের পাতা থেকে রিসেট লিংক পাঠাবেন।
- নতুন: সদস্যের পাতায় "ইমেইলে রিসেট লিংক পাঠান" বোতাম। সদস্যের ইমেইলে পাসওয়ার্ড বদলের লিংক যাবে। PIN ভুলে গেলে আগের মতো "PIN রিসেট"।
- "আগের ইতিহাস" যেমন আছে থাকবে (কে কখন পাসওয়ার্ড/PIN বদলেছে, কাকে প্রশাসক বানানো হয়েছে)। বিভাগের নাম হবে "নিরাপত্তার ইতিহাস"।

**৪. সারসংক্ষেপ পরিষ্কার করা**
- "টাকা বাকি" আর "এই মাসে পেয়েছেন" কার্ড সরানো হবে।
- তার জায়গায় আসবে: নতুন আবেদন (দেশীয়/বিদেশি), ট্রায়ালে চলছে, ট্রায়াল শেষ, চালু সদস্য, মেয়াদ শিগগির শেষ।

## যা বদলাবে না
- পুরোনো সদস্যের টাকা, তারিখ ও কাজ যেমন আছে তেমন থাকবে।
- আপনার নিজে যোগ করা সদস্যরা ব্যবহারকারী তালিকাতেই থাকবে।
- বিদেশি পেমেন্ট (bKash/SSLCommerz ইত্যাদি) এখন যোগ হবে না, পরে হবে।

## Technical details
- Applicant vs member split derived server-side: member = admin-created OR has any subscription_payments row; else applicant. Add `p_scope` ('applicants'|'members') to admin_members_list; region derived from intl_signups.country ('Bangladesh' → bd), fallback region column.
- New admin-control actions: `resend_confirmation` (auth resend/generate signup link), `send_reset_email` (resetPasswordForEmail with /reset redirect), `delete_applicant` (server-checked: only non-members, audited, auth.admin.deleteUser). Deploy and test on a test account.
- Prefill admin_customer_notes/profile from intl_signups once on first open; never read from user-edited profile after that.
- Remove pending-request UI from AdminExtras account support; keep table (deprecated comment) for history. Remove arrears/month-income cards from AdminOverview.
- Update memberState.ts + test for scope rules; record rule in AGENTS.md/project knowledge.
