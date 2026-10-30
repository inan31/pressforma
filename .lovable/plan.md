# ধাপ ১: নতুন ভাষার শুরুর ব্যবস্থা

এই ধাপে কোনো নতুন ভাষার অনুবাদ আসবে না। শুধু ভিত তৈরি হবে, যাতে পরের ধাপগুলোতে ভাষা যোগ করা সহজ হয়। হিসাব ও দাম কিছুই বদলাবে না।

## যা হবে
1. **ভাষা বাছাইয়ের তালিকা:** এখনকার বাংলা/English বোতামের জায়গায় একটা তালিকা। শুরুতে শুধু বাংলা ও English থাকবে। পরে প্রতিটা ভাষা তৈরি হলে তালিকায় আসবে, অর্ধেক কাজ করা ভাষা দেখাবে না।
2. **দেশ অনুযায়ী ভাষা:** প্রোফাইলে দেশ বাছাই করলে সেই দেশের ভাষা নিজে থেকে বসবে, যদি ভাষাটা তৈরি থাকে। না থাকলে English। সদস্য নিজে বদলালে তার বাছাই থাকবে।
3. **ডান থেকে বামে লেখা:** Arabic ও Urdu-র জন্য পুরো পাতা ডান থেকে বামে ঘুরবে। মাপ, সংখ্যা আর লেআউটের ছবি আগের মতোই বাম থেকে ডানে থাকবে যাতে ভুল না হয়।
4. **PDF-এ অক্ষর:** Quotation, Cash Memo ও অন্য PDF-এ প্রতিটা ভাষার অক্ষর ঠিকভাবে দেখানোর ব্যবস্থা (Hindi, Arabic, Urdu, Thai-জাতীয় অক্ষরের font)। যে ভাষা চালু তার font তখনই লোড হবে, অ্যাপ ধীর হবে না।
5. **অনুবাদ পরীক্ষা:** প্রতিটা নতুন ভাষার জন্য এমন পরীক্ষা যা দেখবে কোনো বাংলা লেখা অনুবাদ ছাড়া রয়ে গেল কিনা। ভাষা তালিকায় আসার আগে এটা পাস করতে হবে।
6. সংখ্যা সব ভাষায় English digit-এ থাকবে।

## Technical details
- `src/lib/i18n.tsx`: lang type → registry `LANGS` {code, label, dir, pdfFont, ready}; `pf.lang` storage kept; legacy "bn"/"en" unchanged.
- `src/lib/autoTx.tsx`: dictionary lookup per lang (`autoTxDict.<code>.ts`, lazy import); non-bn langs fall back to English entry, then Bangla.
- `<html dir/lang>` set from registry; numeric/size/layout areas marked `dir="ltr"`.
- Country→language map in a small module, used after `set_my_region()` only when user has no explicit choice.
- `txPdf`/pdf helper: per-lang font registration (Noto Sans Devanagari/Arabic/etc.), lazy-loaded.
- Generic coverage test parameterized over ready langs, alongside englishCoverage.test.ts.
- Update roadmap and AGENTS.md rule for the language registry.
