# গ্যাং: মেশিনের জায়গা পরিষ্কার + নিজের মেশিন যোগ

## যাচাই করা অবস্থা
- অটো আর হাতে সাজানো — দুই জায়গার GTO / ডিমাই / ডাবল ডিমাই **সেটিং থেকেই আসছে** (একই সেভ করা তালিকা)। সেটিংয়ে নতুন মেশিন দিলে এখানেও আসে।
- সমস্যা: অটো অংশে নতুন মেশিন যোগ করার কোনো বোতামই নেই। হাতে সাজানোয় বোতামটা "মেশিন আর রেট (আরও সেটিং)" ভাঁজের ভেতরে লুকানো ছিল, তাই চোখে পড়ে না — দেখতে আগের মতোই লাগে।

## ১. অটো গ্যাং — ধাপ ২ "কাগজ ও মেশিন"
- "মেশিন — নিজে বাছাই (সব তুলনা)" বাক্সটা **বাদ**। সফটওয়্যার সবসময় টিক দেওয়া সব মেশিন তুলনা করে সস্তাটা বাছবে (এখনকার মতোই)। কোন মেশিন বাদ দিতে চান, তার টিক তুলে দিন।
- প্রতিটা মেশিন কার্ডে নাম, চওড়া, লম্বা বদলানো যাবে, আর একটা মুছার বোতাম।
- কার্ডগুলোর শেষে বড় একটা **"+ নিজের মেশিন যোগ"** কার্ড — চাপলে নতুন খালি মেশিন আসবে (নাম, মাপ, প্লেটের দাম, ছাপার রেট লিখবেন)।
- সব বদল সেটিংয়ে সেভ হবে, ম্যাগাজিন ও হাতে সাজানোয়ও সাথে সাথে আসবে।

## ২. হাতে সাজানো — ধাপ ১ মেশিন
- মেশিন কার্ডগুলোর পাশেই বড় **"+ নিজের মেশিন"** কার্ড — আর ভাঁজ খুলতে হবে না।
- চাপলে একটা নতুন মেশিন তৈরি হয়ে সাথে সাথে বাছাই হবে, আর নিচে তার নাম / চওড়া / লম্বা / প্লেটের দাম / ছাপার রেটের ঘর খোলা থাকবে লেখার জন্য।
- বাছাই করা মেশিনের মাপ ও রেটের ঘর কার্ডের নিচে সবসময় খোলা থাকবে — বদলালে সেটিংয়েও সেভ হবে।
- পুরোনো লুকানো ভাঁজটা তুলে দেব (সব জিনিস এখন সামনে)।

## যা বদলাবে না
হিসাবের নিয়ম, শিট সাজানো, পুরোনো সেভ, PDF — আগের মতো।

## Technical details
- `AutoGang.tsx`: remove the `fixed` select from step 2 (keep `fixed` state as "" so planner compares all enabled machines; result-step group machine select unchanged). Machine cards get name/W/H inputs (W/H commit on blur), Trash2 delete, and an "add machine" card calling `saveMachines([...machines, blank])`.
- `Gang.tsx` step 1: add "+ নিজের মেশিন" card after machine buttons → creates machine via `saveMachines`, then `set({ machineW, machineH })` placeholder; show an always-open edit row for the selected machine (name, W, H, plate rate with PlatePick, print rate) writing through `setM` and syncing `s.machineW/H/plateRate/printRate`; remove the `<details>` block (enable/delete moves into the edit row).
- New blank machines get unique non-zero-safe handling: selection tracked by id in local state so a 0×0 new machine can still be selected.
