# Book Studio 2 — সহজ ইংরেজি আন্তর্জাতিক সংস্করণ

বাংলা Book Studio যেমন আছে তেমনই থাকবে। নতুন পাতা **Book Studio 2**-এ পুরো বইটা সহজ ইংরেজিতে থাকবে, দেখতে আরও সুন্দর ও রঙিন হবে।

## কাজ হবে ৫টি ধাপে (প্রতি ধাপ শেষে আপনি দেখে "ঠিক আছে" বললে পরের ধাপ)

**ধাপ 1 — ঘর তৈরি ও নকশা**
- নতুন পাতা Book Studio 2 (admin-only, বাংলার মতোই)।
- নতুন সুন্দর ইংরেজি font (শিরোনামে আধুনিক মোটা font, লেখায় পরিষ্কার পড়ার font)।
- Tips, Note, Warning বাক্সগুলো আরও রঙিন ও চোখে পড়ার মতো; শিরোনাম, টেবিল, কভার ও ব্যাক কভারের রঙ উজ্জ্বল।
- প্রথমে কভার, প্রথম পাতা (copyright, disclaimer, উৎসর্গ) ও সূচিপত্র ইংরেজিতে।

**ধাপ 2 — অধ্যায় 1 থেকে 4 অনুবাদ**
**ধাপ 3 — অধ্যায় 5 থেকে 8 অনুবাদ**
**ধাপ 4 — অধ্যায় 9 থেকে 14, পরিভাষা কোষ, references, ব্যাক কভার**
- সহজ ইংরেজি, ছোট বাক্য, কঠিন শব্দ কম।
- "বাংলা (English)" ধরনের লেখায় শুধু ইংরেজি থাকবে, ব্র্যাকেট বাদ।
- দেশি শব্দ (জুরি, ফরমা, ডিমাই) রাখা হবে সহজ ব্যাখ্যাসহ, যেমন "Juri (Work and Turn)"।
- টাকার উদাহরণ টাকাতেই থাকবে, পাশে নোট যে অন্য দেশে নিজের মুদ্রায় হিসাব করুন।
- ছবির ভেতরে বাংলা লেখা থাকলে সেগুলোর তালিকা দেব; সেগুলো পরে আলাদা করে বদলানো লাগবে।

**ধাপ 5 — পরীক্ষা ও PDF**
- সব পাতা খুলে দেখা: কাটা লেখা, ফাঁকা পাতা, সূচিপত্রের পাতা নম্বর।
- High Quality PDF ডাউনলোড ঠিক আছে কিনা।
- Book Studio 2-তেও নিজের হাতে লেখা/ছবি edit করার tool।

## "বাংলা বদলালে সাথে সাথে ইংরেজি" — বিষয়ে সৎ কথা
সাথে সাথে স্বয়ংক্রিয় অনুবাদ করতে গেলে প্রতিবার AI খরচ হবে আর মান খারাপ হতে পারে। তাই ব্যবস্থা হবে এমন:
- বাংলায় কোনো অংশ বদলালে Book Studio 2-তে সেই অংশে **"বাংলা বদলেছে"** চিহ্ন দেখাবে।
- একটা **"এই অংশ আবার অনুবাদ করো"** বোতাম থাকবে, চাপলে শুধু ওই অংশটা AI দিয়ে সহজ ইংরেজিতে নতুন করে হবে (আমার credit লাগবে না)।
- চাইলে ইংরেজি নিজের হাতেও ঠিক করতে পারবেন।
(এটা ধাপ 5-এর সাথে যোগ হবে।)

## Technical details
- `src/lib/book/content.en.ts`: same structure/ids as content.ts, English text; each section stores a hash of its Bangla source to detect changes.
- `src/pages/BookStudio2.tsx` reusing BookStudio layout/pagination with an `en` theme class; route `/book-studio-2` under AdminRoute.
- New CSS theme scoped to `.book-en` (e.g. Montserrat/Merriweather or Poppins-free pairing like Sora + Source Serif), stronger tip/warning colours via tokens.
- Per-section retranslate via a backend function using Lovable AI (simple-English prompt, strip bracketed English duplicates); results saved in the existing editor storage as English overrides.
