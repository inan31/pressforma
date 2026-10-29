# PressForma: GitHub → Netlify-তে নেওয়ার ধাপ (দুই ভাগে)

এই কাজে অ্যাপের কিছু বদলাতে হবে না। ডাটাবেস, লগইন, ছবি, ইমেইল — সব আগের মতো Lovable Cloud-এ থাকবে। শুধু ওয়েবসাইটটা কোথা থেকে দেখানো হবে সেটা বদলাবে।

জরুরি সতর্কতা: আপনার Netlify-তে অন্য সাইটগুলোতে "Builds are stopped" লেখা। এর মানে সাধারণত ফ্রি সীমা শেষ বা অ্যাকাউন্ট আটকানো। শুরুর আগে Netlify বাঁ দিকে **Usage & billing** খুলে দেখুন। এটা ঠিক না হলে নতুন সাইটও চলবে না।

---

## ভাগ ১ — GitHub আর Netlify-তে সাইট চালু করা (ডোমেইন ছোঁবেন না)

### ধাপ ১: Lovable থেকে GitHub-এ কোড পাঠানো
1. Lovable-এ উপরে বাঁ দিকে প্রজেক্টের নাম → **Settings** → **Git**।
2. **Connect GitHub** চাপুন → GitHub লগইন (inan31) → **Authorize**।
3. অ্যাকাউন্ট বাছতে বললে **inan31** বাছুন → **Install / Save**।
4. আবার Lovable-এ **Create repository** চাপুন। নতুন একটা private repository তৈরি হবে (নাম "remix-of-..." ধরনের হতে পারে, সমস্যা নেই)।
5. GitHub-এ গিয়ে বাঁ দিকের তালিকায় নতুন repository টা এসেছে কিনা দেখুন — স্ক্রিনশট পাঠান।

### ধাপ ২: Netlify-তে নতুন সাইট
1. Netlify → **Projects** → ডানে **Add new project** → **Import an existing project**।
2. **GitHub** চাপুন → অনুমতি চাইলে **Authorize Netlify** → repository তালিকায় নতুনটা না দেখালে **Configure Netlify on GitHub** চেপে ওটাকে অনুমতি দিন।
3. repository বাছুন। সেটিংয়ে দেখবেন:
   - Branch: **main**
   - Build command: **npm run build**
   - Publish directory: **dist**
   (আপনার কোডে আগে থেকেই Netlify সেটিং ফাইল আছে, তাই এগুলো নিজে নিজে ভরে যাওয়ার কথা।)
4. একই পাতায় **Add environment variables** চাপুন এবং তিনটা যোগ করুন (মান আমি পরের ধাপে দেব — এগুলো গোপন নয়, ব্রাউজারেই থাকে):
   - VITE_SUPABASE_URL
   - VITE_SUPABASE_PUBLISHABLE_KEY
   - VITE_SUPABASE_PROJECT_ID
5. **Deploy** চাপুন। ২–৩ মিনিট পর একটা ঠিকানা পাবেন যেমন `কিছু-নাম.netlify.app`।
6. ওই ঠিকানা খুলে লগইন করে একটা হিসাব খুলে দেখুন সব চলছে কিনা। স্ক্রিনশট পাঠান।

এই ভাগে আপনার আসল সাইট pressforma.online একদম আগের মতো চলবে — কোনো ঝুঁকি নেই।

---

## ভাগ ২ — ডোমেইন Netlify-তে নেওয়া (Netlify-র সাইট ঠিক চললে তবেই)

### ধাপ ৩: Lovable থেকে ডোমেইন ছাড়া
1. Lovable → Settings → **Domains**।
2. **pressforma.online** আর **www.pressforma.online** — প্রত্যেকটার পাশে **⋯** → **Remove / Disconnect**।

### ধাপ ৪: Netlify-তে ডোমেইন যোগ
1. Netlify-তে নতুন সাইট → **Domain management** → **Add a domain** → `pressforma.online` লিখে **Verify** → **Add domain**।
2. "Use Netlify DNS" জিজ্ঞেস করলে **না** — আমরা Namecheap-এই রাখব (ইমেইলের রেকর্ড নিরাপদ রাখতে)।

### ধাপ ৫: Namecheap-এ রেকর্ড বদলানো
1. Namecheap → বাঁ দিকে **Domain List** → pressforma.online-এর পাশে **Manage** → উপরে **Advanced DNS**।
2. শুধু এই দুইটা বদলাবেন:
   - **A Record**, Host `@` → মান **75.2.60.5** (পুরোনো Lovable-এর IP মুছে এটা দিন)
   - **www**-এর পুরোনো A Record মুছে নতুন **CNAME Record**, Host `www` → মান `আপনার-নাম.netlify.app`
3. যেগুলো **একদম মুছবেন না**: `notify` এর NS রেকর্ড (লগইন ইমেইল এগুলো দিয়ে যায়), google-site-verification TXT, MX/ইমেইল রেকর্ড।
4. পুরোনো `_lovable` TXT রেকর্ড থাকলে মুছতে পারেন।
5. ✔ সবুজ টিক চিহ্নে **Save** চাপুন।

### ধাপ ৬: অপেক্ষা ও SSL
1. ১০ মিনিট থেকে কয়েক ঘণ্টা লাগতে পারে।
2. Netlify → Domain management → **HTTPS** অংশে **Verify DNS configuration** → তারপর **Provision certificate**।
3. pressforma.online খুলে লগইন, পাসওয়ার্ড রিসেট ইমেইল, ছবি আপলোড একবার পরীক্ষা করুন।

---

## পরে মনে রাখবেন
- এরপর আমি Lovable-এ কিছু বদলালে সেটা নিজে থেকে GitHub-এ যাবে, আর Netlify নিজে থেকে নতুন করে সাইট বানাবে। Lovable-এর Publish বাটন আর আসল সাইটকে বদলাবে না।
- ডাটাবেস বা ব্যাকএন্ডের পরিবর্তন সাথে সাথেই কাজ করবে, Netlify লাগবে না।
- ডোমেইন একই থাকছে, তাই লগইন লিংক আর ইমেইলের ঠিকানা নিয়ে ঝামেলা হওয়ার কথা না; তবু ধাপ ৬-এর পরীক্ষাটা অবশ্যই করবেন।

## প্ল্যান অনুমোদন দিলে আমি যা করব
- তিনটা environment variable-এর আসল মান আপনাকে দেব (কপি করে বসানোর জন্য)।
- Netlify সেটিং ফাইলটা আবার মিলিয়ে দেখব যাতে পেজ রিফ্রেশে কোনো সমস্যা না হয়।
- প্রতিটা ধাপের স্ক্রিনশট দেখে পরের বাটন বলে দেব।
