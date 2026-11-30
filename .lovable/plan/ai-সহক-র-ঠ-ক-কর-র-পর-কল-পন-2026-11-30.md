# AI সহকারী ঠিক করার পরিকল্পনা

## ১. কথোপকথন হারাবে না + ChatGPT-র মতো ইতিহাস
- AI-এর সাথে কথা ওই ফোন/কম্পিউটারে জমা থাকবে। অন্য পাতায় গিয়ে ফিরে এলে, বা পেজ রিলোড দিলেও আগের কথা থাকবে। সেশন আউট হবে না।
- উপরে "নতুন চ্যাট" চাপলে নতুন কথোপকথন শুরু; পুরনোটা মুছে যাবে না, "আগের চ্যাট" তালিকায় থাকবে (শেষ ২০টি)।
- প্রতিটি পুরনো চ্যাট খোলা যাবে, আর পাশে মুছে ফেলার বোতাম (নিশ্চিত করতে জিজ্ঞেস করবে)। "সব মুছুন" বোতামও থাকবে।
- প্রতিটি ব্যবহারকারীর চ্যাট আলাদা থাকবে; লগ-আউট করে অন্যজন ঢুকলে আগের জনের কথা দেখবে না।

## ২. "Ask AI" — পপ-আপ নাকি আলাদা পাতা?
পেশাদার সিদ্ধান্ত: **পপ-আপই থাকবে**, কারণ কাজের পাতা না ছেড়ে প্রশ্ন করা যায়, যেটা লেখা ফর্মও হারায় না। তবে:
- পপ-আপ আর মূল AI পাতা একই কথোপকথন দেখাবে — পপ-আপে যা বললেন, মূল পাতায় গেলে সেটাই পাবেন।
- পপ-আপে "পুরো পাতায় খুলুন" বোতাম থাকবে।
- AI কোনো পাতায় যেতে বললে বোতাম চাপলে চ্যাট জমা থাকবে, ফিরে এলেই আবার পাবেন।

## ৩. মোবাইলে AI পাতার চেহারা
- উপরের লাল দাগ দেওয়া "PressForma AI" লোগো-সহ লেখাটা সরানো হবে (উপরে নেভবারে নাম আছেই)।
- "How Hybrid AI works", "Calculators", সংযোগ অবস্থা এক সরু লাইনে ছোট করে বসানো হবে, যাতে চ্যাটের জায়গা বেশি থাকে।
- "নতুন চ্যাট" ও "আগের চ্যাট" বোতাম উপরে পরিষ্কার জায়গায়।

## ৪. AI-কে পুরো অ্যাপ নির্ভুলভাবে শেখানো (সবচেয়ে বড় কাজ)
প্রথম কাজ: অ্যাপের প্রতিটি পাতা ও বোতাম আসলে কী করে, তা কোড পড়ে যাচাই করে লেখা — বানানো কথা নয়।
- **অ্যাকাউন্ট খোলা:** Sign in পাতা → রেজিস্ট্রেশন → বাংলাদেশ/বিদেশ বেছে নেওয়া → তথ্য দেওয়া → ইমেইলে লিংক → ভেরিফাই করলে অ্যাকাউন্ট চালু ও ট্রায়াল শুরু। ট্রায়ালের দিনসংখ্যা AI নিজে বানিয়ে বলবে না — আপনি Admin-এ যা সেট করবেন, সেটাই পড়ে বলবে।
- Home পাতার প্রতিটি অংশ, Terms/Privacy/Refund, About, Contact, Plans।
- Saved Work, Recycle Bin (৩০ দিন), Cash Memo (Draft/Final, PDF, "অর্ডারের খাতায় পাঠান"), AI Assist দিয়ে নাম/নম্বর/অগোছালো অর্ডার সাজানো।
- Order Book, Quick Tasks, Staff/Parties, Notes, Backup, PIN Lock, Settings (মেশিন একবার সেট করলে সব জায়গায় আসে, না হলে নিজে লেখা যায়), Market Rates।
- Colour Laser কীভাবে বাজারে হিসাব হয়; Banner/Flex — দোকানদার না হলে রোলের দৈর্ঘ্য দরকার নেই, শুধু মাপ ও রেট।
- প্রিন্টিং প্রেসের সাধারণ প্রশ্ন সহজ ভাষায় বোঝানো।
- কড়া নিয়ম: অ্যাপে যা নেই বা জানে না, তা বানিয়ে বলবে না — "এটা অ্যাপে নেই/নিশ্চিত নই" বলবে।
- বাংলা ও English দুই ভাষায় ১৫–২০টি সাধারণ প্রশ্নে (যেমন "account kivabe khulbo") সঠিক উত্তর আসছে কি না পরীক্ষা।

## ৫. Job পাতায় AI বোতাম সবার উপরে
- Single Job পাতায় যে AI বোতাম একদম নিচে আছে, সেটা পাতার শুরুতে আনা হবে। হিসাবের কোনো নিয়ম বদলাবে না।

## যা বদলাবে না
হিসাবের সূত্র, দাম, সেভ করা কাজ, Firebase AI ব্যবস্থা।

## Technical details
- Chat store: localStorage per user `pf-ai-chats:<uid>` = `{ id, title, updatedAt, messages }[]` + active id; idempotent bootstrap (no first-thread in useEffect). Shared by `EstimatorWorkspace` (page) and `AiEstimatorDialog` (popup) via a small hook `useAiChats`.
- Hide header block in `EstimatorWorkspace.tsx`; compact toolbar row.
- Rewrite/extend `src/lib/ai/knowledge/appGuide.ts` from verified routes/pages (Register, signin, trial via site_pages 'trial', Quotation send-to-order, aiExtract assist, digital/laser modes); add anti-hallucination rule in system prompt (`schema.ts`); inject live trial days into prompt.
- Add guide tests for account-opening and key answers; move AI button in Job page to top.
- Record chat-storage rule in AGENTS.md.
