# হাই কোয়ালিটি PDF একবারে একটা ফাইলে

## আপনি যা পাবেন
- "হাই কোয়ালিটি PDF" বোতাম চাপলে পুরো বই (সব পাতা) **একটাই PDF ফাইল** হয়ে নামবে, আর ভাগে ভাগে নয়।
- ছাপার মান আগের মতোই থাকবে (প্রিন্ট-উপযোগী)। ফাইল যেন অনেক বড় হয়ে ব্রাউজার আটকে না যায়, সেজন্য ছবির চাপ সামান্য কমানো হবে। চোখে কোনো তফাত বোঝা যাবে না।
- কোন পাতা তৈরি হচ্ছে সেটা বোতামে দেখা যাবে ("পাতা 120/251")।
- কম্পিউটারে ব্যবহার করাই ভালো। মোবাইলে মেমরি কম থাকলে ফাইল নাও হতে পারে; তখন "ছোট PDF (মোবাইল)" বোতাম তো আছেই।

## Technical details
- `download()` in BookStudio.tsx: drop the 15-page PART split for high quality; build one jsPDF for all pages, save as `Printing-Press-Handbook.pdf`.
- High-quality: pixelRatio 3 → 2.6 (~250 dpi on A4), JPEG 0.95 → 0.9 so a ~250-page file stays manageable in memory; free each canvas right after adding the page.
- Small PDF unchanged.
