# পাঁচটি কাজের পরিকল্পনা

## ১. পাসওয়ার্ড বদলের লিংক কপি (অ্যাডমিন)
- সদস্যের পাতায় নতুন বোতাম: "পাসওয়ার্ড বদলের লিংক কপি করুন"।
- চাপ দিলেই লিংক তৈরি হয়ে সাথে সাথে কপি হবে; পাশে "WhatsApp-এ পাঠান" বোতামও থাকবে (সদস্যের ফোন নম্বরে)।
- ইমেইল যাবে না; লিংক একবারই কাজ করবে ও কিছু সময় পরে মেয়াদ শেষ হবে।
- কে কখন লিংক বানিয়েছে, তা হিসাবের খাতায় (audit) লেখা থাকবে। পাসওয়ার্ড কখনো দেখা যাবে না।

## ২. ব্ল্যাংক হিসাবের লাইনগুলো রঙিন
- এক শিটে অনেক কাজের মতো প্রতিটি খালি লাইনের বক্স পালাক্রমে হালকা আলাদা রঙ পাবে, বাঁ পাশে রঙিন দাগ ও লাইন নম্বর।
- শুধু দেখার পরিবর্তন; হিসাব, সেভ বা PDF বদলাবে না।

## ৩. ব্যানার / ডিজিটাল প্রিন্টে বোতাম দেখা যাচ্ছে না
- এখন সমস্যা: ড্রাফট সেভ, ফাইনাল সেভ ও PDF বোতামগুলো শুধু মাপ ও সংখ্যা লেখার পর দেখা যায়, তাই খালি অবস্থায় "খরচ ও দাম" এর নিচে কিছু নেই।
- সমাধান: "খরচ ও দাম" এর ঠিক নিচে তিনটি বোতাম সবসময় থাকবে; কাজ না লেখা পর্যন্ত বোতাম ধূসর থাকবে ও লেখা থাকবে "আগে কাজের মাপ লিখুন"।

## ৪. অ্যাডমিন থেকে সদস্যের সব কিছু সাজানোভাবে দেখা
সদস্যের "সংরক্ষিত কাজ" অংশ নতুন করে সাজানো হবে, সদস্য নিজে যেভাবে দেখে প্রায় সেভাবে:
- **হিসাব:** কাজের ধরন অনুযায়ী ভাগ (একক জব, এক শিটে অনেক কাজ, অটো, বই, ডাইরি, ডিজিটাল, লেজার, ব্ল্যাংক), প্রতিটিতে ড্রাফট/ফাইনাল চিহ্ন, কাস্টমার, মোট টাকা, তারিখ।
- **বিল / ক্যাশ মেমো:** নম্বর, কাস্টমার, টাকা, তারিখ।
- **নোট — ফোল্ডার অনুযায়ী:** আগে ফোল্ডারের তালিকা (নাম, কয়টা ছবি/ভিডিও/অডিও/লেখা)। ফোল্ডারে চাপলে ভেতরে ছবিগুলো ছোট ছবি আকারে, ভিডিও চালানো যাবে, অডিও শোনা যাবে, লেখা পড়া যাবে।
- **অর্ডার, পার্টি, খাতা, কাজের তালিকা:** সহজ কার্ড আকারে।
- আইডি, kind, sort_order, media_type, duration, deleted_at — এসব আর দেখাবে না। শুধু নাম, বিবরণ, তারিখ (সাধারণ তারিখ যেমন 16/10/2026), টাকা।
- রিসাইকেল বিনের জিনিসগুলো আলাদা "মোছা জিনিস" ভাগে দেখাবে, যাতে হারানো জিনিস খুঁজে পান।
- শুধু দেখা যাবে; সদস্যের কাজ বদলানো হবে না (ভুল এড়াতে)।

## ৫. নোটের ছবি/ভিডিও একসাথে বাছাই করে কাজ
ফোল্ডারের মিডিয়া অংশে, ছবির মতো:
- প্রতিটি ছবি/ভিডিওর কোণে গোল বাছাই চিহ্ন; "সব বাছুন" বোতাম।
- বাছাই করলে উপরে সারি: "২ সিলেক্ট" · শেয়ার · ডাউনলোড · অন্য ফোল্ডারে সরান · বাতিল · আপলোড।
- **শেয়ার:** মোবাইলে একসাথে WhatsApp/অন্য অ্যাপে পাঠানোর ঘর খুলবে (ফোন সমর্থন করলে); না হলে ডাউনলোড হবে।
- **ডাউনলোড:** একটা একটা করে সব ফাইল গ্যালারি/ডাউনলোডে নামবে।
- **অন্য ফোল্ডারে:** নিজের ফোল্ডারের তালিকা থেকে বেছে নিলে সরে যাবে।
- প্রতিটি কার্ডের নিচেও একক শেয়ার/ডাউনলোড/সরান বোতাম থাকবে।

## Technical details
- Reset link: new `admin-control` action `recovery_link` → `auth.admin.generateLink({type:'recovery', redirectTo: origin/reset-password})`, admin role checked server-side, audit row; client copies via `navigator.clipboard`, fallback select-box. Existing `/reset-password` already handles both link styles.
- Blank lines: presentation-only classes in `BlankCalc.tsx` using existing tokens (alternating `bg-muted`/accent tint, left border, index badge).
- Digital: render action block in `DigitalPrint.tsx` outside the "has items" condition, disabled when no result.
- Admin view: refactor MemberDetail work tab into grouped renderers reusing `savedWork` classifiers; admin-control export/read returns rows; private media via signed URLs (existing `admin_customer_owns_media` check). Notes grouped by `folder_id`; raw-field dump removed.
- Notes multi-select: selection state in `Notes.tsx`; fetch signed URLs → Blobs → `navigator.share({files})` when `canShare`, else sequential `downloadBlob`; move = update `notes.folder_id` (owner RLS); media paths unchanged.
- Verify each in browser on mobile width; no math changes.
