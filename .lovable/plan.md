# হোল্ড/মেয়াদ শেষ সদস্য — "শুধু দেখা যাবে" ব্যবস্থা

## সমস্যা (যা পাওয়া গেছে)
- হোল্ড করা সদস্য সেভ করা কাজের তালিকা আর নোট খুলতে পারে, কিন্তু ক্যাশ মেমো খুলতে গেলে "সেবা স্থগিত" পাতা আসে — কারণ ক্যাশ মেমো খোলে হিসাবের পাতায়, যেটা বন্ধ।
- অরডারের খাতা ও কর্মচারীর খাতাও পুরো বন্ধ — দেখাও যায় না।
- নোটের পাতায় লেখা, ছবি, অডিও যোগ করার বোতাম এখনো দেখা যায় (চাপলে সেভ হয় না, কিন্তু বিভ্রান্তিকর)।

## যা হবে
হোল্ড বা মেয়াদ শেষ হলে:

**দেখা যাবে (শুধু পড়া):**
- আগের সেভ করা কাজের তালিকা — সব রকম।
- ক্যাশ মেমো / বিল — খুললে একটা পরিষ্কার "দেখার পাতা" আসবে: কাস্টমার, প্রোডাক্ট, দাম, মোট — PDF-এর মতো সাজানো। "PDF ডাউনলোড" বোতাম থাকবে।
- নোট — সব ফোল্ডার, লেখা, ছবি, ভিডিও, অডিও দেখা ও শোনা যাবে, ডাউনলোড করা যাবে।
- অরডারের খাতা — সব অরডার, প্রোডাক্ট, ধাপ, বিবরণ, ছবি দেখা যাবে।
- কর্মচারী ও অন্যান্য খাতা — সবার তালিকা, দিনের হিসাব/নোট দেখা যাবে, প্রিন্ট করা যাবে।

**বন্ধ থাকবে:**
- একক জব, লেআউট, ম্যাগাজিন, নোটবুক, ব্যানার, লেজার ইত্যাদি সব হিসাব — আগের মতো "সেবা স্থগিত" পাতা।
- সেভ করা জব/লেআউট খুলতে চাইলেও বন্ধ (শুধু তালিকায় নাম দেখা যাবে)।
- নোটে নতুন লেখা, ছবি, অডিও, ফোল্ডার যোগ/বদল/মুছা — বোতামগুলোই লুকানো থাকবে।
- অরডার ও কর্মচারীর খাতায় যোগ, বদল, টিক, মুছা — সব বোতাম লুকানো, ঘরগুলো শুধু লেখা হিসেবে দেখাবে।

**সহজ বোঝার জন্য:**
- প্রতিটা খোলা পাতার উপরে একটা হলুদ লাইন: "আপনার সেবা স্থগিত — শুধু দেখা ও ডাউনলোড করা যাবে। নবায়নের জন্য WhatsApp করুন" (বোতামসহ)।
- সেভ করা কাজের তালিকায় যেগুলো খোলা যাবে না, সেগুলোর পাশে ছোট তালা চিহ্ন।
- "সেবা স্থগিত" পাতায় অরডার ও কর্মচারী খাতায় যাওয়ার বোতামও যোগ হবে।

## নিরাপত্তা
সার্ভারে আগে থেকেই নিয়ম আছে — হোল্ড সদস্য কিছু লিখতে/বদলাতে পারে না। এই কাজ শুধু পর্দায় বোতাম লুকাবে আর দেখার পাতা খুলবে; সার্ভারের নিয়ম বদলাবে না।

## Technical details
- `useAuth`: expose `readOnly = !accountEnabled(...)`; small `useReadOnly()` hook + `ReadOnlyBanner` component.
- `ProtectedRoute.READ_ONLY_OK`: add `/orders`, `/parties`, `/today`; add `/quotation` only when query opens an existing saved cash memo (`?id=`), otherwise lock page.
- `Quotation.tsx`: when readOnly, render a read-only preview (reuse existing PDF preview/print layout) with download only; no editor, no AI, no save.
- `Notes.tsx`, `VoiceNotes`, `MediaUpload`: hide add/edit/delete/record/reorder/move when readOnly; keep view/download/share.
- `Orders.tsx`, `Parties.tsx`, `TodayPanel`: render inputs disabled/as text, hide add/save/done/step/photo upload/delete.
- `Quotes.tsx`: cash-memo rows open read-only view; job/layout rows show a lock badge, open disabled. Recycle bin restore/delete hidden.
- Test: add a unit test for the path allow-list (cash memo view allowed, job calculator blocked).
