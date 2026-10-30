# অবস্থা: ভাষার কাজ শেষ, বাকি ৩টি পুরোনো অ্যাডমিন কাজ

## যাচাই করা হয়েছে (এখনই)
- ১০টি নতুন ভাষার ফাইল সব আছে: Hindi, Arabic, Urdu, Indonesian, Malay, Spanish, Portuguese, French, Vietnamese, Turkish।
- চারটা পরীক্ষাই পাস করেছে: ভাষার তালিকা, সব লেখা অনুবাদ হয়েছে, English লেখা, দেশ অনুযায়ী ভাষা।
- আগের ধাপে ১২টি ভাষায় পাতা খুলে দেখা হয়েছে, কোনো ভুল আসেনি।
- আপনি নিজে যা দেখবেন: প্রতিটা ভাষায় একটা কোটেশন PDF বানিয়ে দেখা, আর স্থানীয় কাউকে দিয়ে শব্দগুলো একবার দেখানো।

## বাকি কাজ (আগে থেকে তালিকায় ছিল, এখনো করা হয়নি)
1. **সদস্যদের বার্তা নিজে লেখা:** মেয়াদ শেষ, ট্রায়াল শেষ, আর হোল্ডে থাকা অ্যাকাউন্ট সদস্যরা যে লেখাগুলো দেখেন, সেগুলো অ্যাডমিন থেকে বাংলা ও ইংরেজিতে বদলানো যাবে। ঘর খালি রাখলে এখনকার লেখাই থাকবে।
2. **দেশ অনুযায়ী নতুন রেজিস্ট্রেশন চালু/বন্ধ:** বাংলাদেশ আর বিদেশের জন্য আলাদা সুইচ। বন্ধ থাকলে রেজিস্ট্রেশন পাতায় "এখন নতুন রেজিস্ট্রেশন বন্ধ, যোগাযোগ করুন" লেখা আর আপনার WhatsApp/ইমেইল দেখাবে।
3. **হোমপেজের বড় শিরোনাম নিজে বদলানো:** অ্যাডমিনের তথ্য পাতা থেকে বাংলা ও ইংরেজি শিরোনাম আর তার নিচের ছোট লেখা বদলানো যাবে। ঘর খালি রাখলে এখনকার লেখাই থাকবে।

হিসাব বা দাম কিছুই বদলাবে না।

## Technical details
- All three stored as site_pages slugs (`member-messages`, `signup-switch`, `home-hero`) edited in the admin info-pages tab, with code defaults as fallback; read through small lib helpers like businessInfo.
- Member messages feed lib/accessMessage output (wording only; accessKind logic unchanged, its tests stay green).
- Signup switch checked on Register/Plans UI and also in handle_new_user path is unnecessary (signups already start on hold); UI gate only, documented as such.
- Add tests: empty field → default text; switch off → register form hidden for that region.
- Update roadmap.
