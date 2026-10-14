# "আমার অ্যাকাউন্ট" পাতা হঠাৎ চলে আসার সমস্যা ঠিক করা

## এটা কোথায় থাকে
"আমার অ্যাকাউন্ট" পাতাটা মেনুর "আমার অ্যাকাউন্ট" থেকে খোলে। অ্যাপ এটাকে "নিরাপদ জায়গা" হিসেবেও ব্যবহার করে: কেউ অ্যাডমিন না হলে, বা অ্যাকাউন্ট হোল্ড/মেয়াদ শেষ হলে, তাকে এখানে পাঠিয়ে দেয়।

## কেন ভুলভাবে চলে আসে
পাতা রিলোড বা পেছনে গেলে অ্যাপ প্রথমে লগইন তথ্য পায়, তারপর একটু পরে "আপনি অ্যাডমিন কি না / অ্যাকাউন্ট চালু কি না" যাচাই করে। এই দুইয়ের মাঝে এক মুহূর্তের ফাঁক থাকে, তখন অ্যাপ ভুল করে ভাবে আপনি অ্যাডমিন নন বা অ্যাকাউন্ট চালু নয় — তাই "আমার অ্যাকাউন্ট" পাতায় পাঠিয়ে দেয়। আপনার অ্যাকাউন্টে কোনো সমস্যা নেই।

## কী করব
- লগইন তথ্য পাওয়ার পর যাচাই শেষ না হওয়া পর্যন্ত শুধু "অপেক্ষা করুন" দেখাবে, কোথাও পাঠাবে না।
- পুরোনো (ধীরে আসা) যাচাইয়ের উত্তর নতুনটাকে মুছে দিতে পারবে না।
- যাচাই শেষে আপনি যে পাতায় ছিলেন (যেমন অ্যাডমিন), সেখানেই থাকবেন।
- হোল্ড/মেয়াদ শেষ হলে আগের মতোই অ্যাকাউন্ট পাতায় যাবে — নিয়ম বদলাবে না।

## Technical details
- `useAuth.tsx`: track `accessUserId` (user id the access data belongs to); `accessLoading` = true whenever `session.user.id !== accessUserId`. Ignore stale `refreshAccess` results via a request counter; use session user id instead of a separate `getUser()` call. Periodic 15s/focus refresh never flips loading.
- `ProtectedRoute`/`AdminRoute` unchanged logic; they already wait on `accessLoading`.
- Verify with Playwright: open /badmin, reload, go back — must stay, never land on /account.
