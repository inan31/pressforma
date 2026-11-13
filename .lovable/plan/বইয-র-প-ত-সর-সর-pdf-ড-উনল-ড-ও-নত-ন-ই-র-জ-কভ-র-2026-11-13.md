# বইয়ের পাতা: সরাসরি PDF ডাউনলোড ও নতুন ইংরেজি কভার

## ১. PDF সরাসরি ডাউনলোড
- "PDF Download" চাপলে আর প্রিন্টের পাতা খুলবে না। সরাসরি একটা A4 PDF ফাইল নেমে যাবে (যেমন `Printing-Press-Handbook.pdf`)।
- প্রতিটি পাতা বেশি রেজোলিউশনে (প্রায় 300 DPI) ছবি করে PDF-এ বসবে। কাজ চলার সময় "তৈরি হচ্ছে… ৩/২০" দেখাবে।
- পুরনো প্রিন্ট বাটনটাও থাকবে "Print" নামে।

## ২. নতুন কভার (সব লেখা ইংরেজিতে)
- উপরের শিরোনাম আগের মতোই থাকবে: PRINTING PRESS / PRODUCTION / HANDBOOK।
- নিচের ছোট লাইন ইংরেজিতে: "From Graphic Design to Commercial Offset Press, Packaging & Finishing"।
- মাঝের ছবি নতুন করে বানানো হবে, আগের চেয়ে ছোট করে:
  - পরিষ্কার, সত্যিকারের মতো দেখতে ৪-রঙের অফসেট প্রিন্টিং মেশিন (Heidelberg ধরনের, তবে কোনো ব্র্যান্ড নাম থাকবে না)।
  - চারপাশে নানা রকম জিনিস: বই, ম্যাগাজিন, ক্যালেন্ডার, শপিং ব্যাগ, কার্টন/রিজিড বক্স, লেবেল।
  - সামনে স্পষ্ট দেখা যায় এমন টাকার বান্ডিল আর ছড়ানো নোট (আসল টাকার নকশা নয়, সাধারণ টাকার মতো দেখতে), যাতে বোঝা যায় এই কাজ থেকে আয় হয়।
- ব্যাজ (ইংরেজি): "Learn the Printing Press Business — Turn Skills into Real Income"।
- "Who is this book for": Designers • Press Owners • Operators • New Entrepreneurs।
- নিচের ৫টা আইকন ইংরেজিতে: Pre-Press & Design, Color Management, Offset Printing, Folding & Finishing, Packaging।
- নিচের লাইন: PRECISION • QUALITY • PROFITABILITY।

## ৩. সূচিপত্রের স্টাইল
- আপনি সূচিপত্র পাঠালে লেখার মাপ, মোটা অক্ষর, অধ্যায়ের নম্বর আর পাতা নম্বরের লাইন সেই স্টাইলে সাজানো হবে। এই কাজটা আপনার ফাইল পাওয়ার পর হবে।

## টেকনিক্যাল নোট
- `src/pages/BookStudio.tsx`: html-to-image (বা html2canvas) দিয়ে প্রতিটি `.bk-page` ধরে নিয়ে, আগে থেকেই থাকা jsPDF দিয়ে A4 PDF বানানো হবে, pixelRatio ~3।
- নতুন কভারের ছবি `src/assets/book-cover-bg.jpg`-এ, শুধু মাঝের অংশ বদলাবে; লেখাগুলো আলাদা করে HTML-এ বসবে, তাই ঝাপসা হবে না।
- `book-studio.css`-এ কভারের ছবির মাপ ছোট করা হবে।
