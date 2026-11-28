# AI সহকারীকে অ্যাপ-বিশেষজ্ঞ বানানো ও কয়েকটি সমস্যা ঠিক করা

## ১. অটো-লক বক্সে ভুল "Box/Pasting" অংশ খোলা বন্ধ
- এখন এআই বক্স চাইলে Box mode-এ নতুন অংশ খোলে, যেখানে মিষ্টির বক্স / 5-প্লাই / 7-প্লাই কার্টন বাছতে বলে — অটো-লক বক্সের সাথে অপ্রাসঙ্গিক।
- নতুন নিয়ম: অটো-লক, টাক-এন্ড বক্স ও শপিং ব্যাগ সাধারণ একক জবের প্রিন্ট অংশে যাবে (খোলা মাপ, পিস, রং বসানো)। পেস্টিং দরকার হলে ওই অংশের নিজস্ব "পেস্টিং আছে?" প্রশ্ন ব্যবহার হবে — নতুন অংশ নয়।
- Box mode-এ যাবে শুধু ব্যবহারকারী স্পষ্ট করে বহুস্তর/কার্টন (3/5/7 প্লাই, বোর্ড পেস্টিং) বললে।

## ২. একক জবে "একপাশ না দুইপাশ" আগে প্রশ্ন
- ছাপার জায়গায় প্রথমে দুটি বোতাম: "একপাশ ছাপা" / "দুইপাশ ছাপা"।
- দুইপাশ বাছলে তবেই Sheetwise, Work-and-Turn, Work-and-Tumble (2-Gripper) তিনটি দেখাবে।
- পুরোনো সেভ করা কাজ যেমন ছিল তেমনই খুলবে; হিসাব একটুও বদলাবে না।
- এক শিটে অনেক কাজ (Auto Layout) ও Manual Gang-এর দুইপাশ অংশেও একই সাজানো।

## ৩. এআই-কে পুরো অ্যাপের "গাইড" বানানো
- এআই এখন শুধু মাপ বোঝে। নতুন করে সে প্রশ্নের উত্তরও দেবে: "কাটিং অংশ কী?", "একক জব কী?", "হিসাবের খাতা/নোট কীভাবে ব্যবহার করব?", "Sheetwise মানে কী?", "Demai আর Double Demai কোনটা কখন?"
- অ্যাপের প্রতিটি অংশ ও মূল বোতামের সহজ বিবরণ, উদাহরণসহ, একটা জ্ঞান-তালিকায় লেখা হবে (Single Job, Auto Layout, Magazine, Diary, Calendar, Box, Digital, Cutting, Cash Memo, Parties/Notes, Orders, Settings, Saved Work)।
- ম্যানুয়াল পাতার টিপস ও ব্যাখ্যা, আর হ্যান্ডবুক থেকে মেশিনের মাপ (GTO 13×19, Demai 18×23, Double Demai 23×36), GSM, grain, gripper, দুইপাশ ছাপার নিয়ম নিজের ভাষায় এই তালিকায় যুক্ত হবে। বইয়ের ফাইল বদলানো হবে না।
- Sheetwise/Work-and-Turn/Work-and-Tumble জিজ্ঞেস করলে উত্তরের সাথে ম্যানুয়ালের সেই ছোট ছবি/ডায়াগ্রাম চ্যাটেই দেখাবে।
- একদম নতুন মানুষ (যে কখনো প্রেসের কোটেশন করেনি) যেন বোঝে — সহজ ধাপে, ChatGPT-এর মতো সাজানো উত্তর।

## ৪. প্রতিটি পাতায় "Ask AI" ও টিপস
- প্রতিটি কাজের পাতার উপরে ছোট "Ask AI" বোতাম; খুললে এআই জানে কোন পাতায় আছেন এবং সেই পাতা নিয়ে উত্তর দেয়।
- টিপসের বোতাম চাপলে সেই টিপস-বিষয় নিয়েই এআই খুলবে।

## ৫. চ্যাটের লেখা পরিষ্কার দেখানো
- উত্তর হেডিং, বুলেট, মোটা লেখায় সুন্দর করে দেখাবে; পুরোনো বার্তা উপরে পড়া যাবে, নতুন উত্তর এলে আগের লেখা হারিয়ে যাবে না।
- উত্তর তৈরির সময় "Thinking..." লেখা দেখাবে।

## ৬. ম্যানুয়াল পাতা রাখবেন কি?
- পরামর্শ: রাখুন। এআই ব্যবহার না করা মানুষ ও বিচারকদের জন্য এটা সরাসরি পড়ার জায়গা; এআই-ও এখান থেকেই তথ্য নেয়।

## পরীক্ষা
- "অটো-লক বক্স 4×3×6, 1000 পিস" → একক জবে খোলা মাপ বসে, নতুন Box অংশ খোলে না।
- একপাশ/দুইপাশ বোতাম; পুরোনো সেভ কাজ একই দাম দেখায়।
- এআই-কে ৫–৬টি অ্যাপ-প্রশ্ন (কাটিং, একক জব, Sheetwise, Demai) — সঠিক ও সহজ উত্তর।
- মোবাইল ও কম্পিউটারে চ্যাট পরীক্ষা।

## Technical details
- `src/lib/ai/estimator/apply.ts` / EstimatorResultCard: targetMode single for auto-lock/tuck/bag; box only for explicit multi-ply.
- New `src/lib/ai/knowledge/appGuide.ts` (sections + manual tips + handbook-derived facts), injected into `ESTIMATOR_SYSTEM_PROMPT` and `supabase/functions/ai-estimate` SYSTEM; schema gains `intent: "help"` with `diagram` key rendered via existing manual diagram components.
- Page context passed from Ask AI button (route + section id).
- JobSegment / AutoGang / ManualGang: sides toggle derived from printMode (single vs others); no stored-field change.
- Markdown via MessageResponse; "Thinking..." while submitted; scroll anchoring.
- Book Studio untouched.
