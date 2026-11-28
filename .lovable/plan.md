# AI Smart Estimator — চ্যাটের মতো পরিষ্কার নতুন রূপ

## যা বদলাবে (আপনার কথামতো)
1. **পুরো পাতা ChatGPT/Lovable-এর মতো চ্যাট** — মাঝখানে খালি পরিষ্কার জায়গা, নিচে একটাই লেখার বাক্স (মাইক বাটনসহ)। আপনি লিখবেন, AI উত্তর দেবে বার্তার মতো।
2. **শুরুর "Shopping Bag / Sweet Box / Auto-lock Box" বোতামগুলো বাদ।** তার বদলে বাক্সের ভেতরে হালকা ছোট লেখা উদাহরণ: যেমন "Shopping bag 12x14, gusset 3, 2000 pcs" — যাতে বোঝা যায় কী লিখতে হয়।
3. **"AI understood — editable" বড় ফর্ম বাদ।** AI-এর উত্তরেই এক লাইনে দেখাবে কী বুঝেছে (যেমন: শপিং ব্যাগ 12×14, গাসেট 3, 2000 পিস)। ভুল হলে শুধু চ্যাটে লিখবেন "gusset 4 হবে" — AI ঠিক করে নেবে। আলাদা ফর্ম ভরতে হবে না।
4. **একসাথে অনেক প্রোডাক্ট:** এক বার্তায় ৩টা জিনিস লিখলে AI ৩টা আলাদা উত্তর-কার্ড দেবে, প্রতিটিতে নিজের মাপ ও নকশা।
5. **নকশা (Dieline) থাকবে** — প্রতিটি উত্তরে কাটিং/ভাঁজের ছবি ও খোলা মাপ বড় করে।
6. **শপিং ব্যাগে ১-পার্ট ও ২-পার্ট দুটোই পাশাপাশি দেখাবে:** "পুরো ব্যাগ এক পিসে: 22.5 × 12.75 in" আর "দুই পার্টে: প্রতি পার্ট 11.5 × 12.75 in (প্রতি ব্যাগে ২ পিস ছাপা)"। সাথে ছোট পরামর্শ: বড় মেশিন থাকলে এক পিস, ছোট মেশিন/অপচয় কমাতে দুই পার্ট।
7. **"Best sheet & machine" অংশ সহজ করা:** কঠিন টেবিল বাদ। শুধু এক লাইন: "আপনার 23×36 কাগজে ৪টা বসবে, অপচয় ৯% (Double Demai)"। বিস্তারিত চাইলে "আরও দেখুন" চাপলে খুলবে।
8. **"Open in Calculator" — রাখব, কিন্তু ছোট করে:** উত্তর-কার্ডের নিচে ছোট বাটন "হিসাবে পাঠান"। যারা শুধু মাপ দেখতে চায় তারা উপেক্ষা করবে; যারা দাম হিসাব করতে চায় এক চাপে মূল হিসাবে চলে যাবে। এতে মূল হিসাবের সিস্টেমে কোনো সমস্যা হবে না।
9. **দেখতে সুন্দর ও পরিষ্কার:** কম রঙের ঝামেলা, নরম কার্ড, বড় ফাঁকা জায়গা, মোবাইলে নিচে লেখার বাক্স আটকানো থাকবে।

## যা বদলাবে না
- খোলা মাপের হিসাব এআই করে না — আগের মতোই নির্দিষ্ট সূত্রে হিসাব হবে।
- Job/Box-এর ভেতরের "Ask AI" একই চ্যাট রূপ পাবে।
- Book Studio, দাম, মূল হিসাব — কিছুই ছোঁয়া হবে না।

## Technical details
- `EstimatorWorkspace.tsx` → chat thread (messages state, per-session), sticky composer with placeholder rotation, remove example chips and editable spec form.
- Parser returns `items[]` (multi-product); follow-up messages send previous spec + correction to the same parse pipeline (Firebase → Cloud `ai-estimate` → local), merging into last item.
- Result card: DielineSvg + open size; bag shows both `bagParts` 1 and 2 variants; sheet fit collapsed to top option with disclosure.
- Handoff button kept via existing `apply.ts` bridge, smaller secondary style.
- Update estimator tests for multi-item and correction merging; browser check desktop + 390px.
- Tuck/auto-lock formulas stay marked provisional until owner confirms.
