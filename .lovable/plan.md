# ভাষার নিয়ম সহজ করা + বাকি ছোট কাজ

## আপনার দুইটা কথা যেভাবে বুঝেছি
1. **দেশ বাছাই করলে শুধু দুইটা ভাষা:** বাংলাদেশ হলে বাংলা। বাংলাদেশ ছাড়া অন্য যেকোনো দেশ হলে ইন্টারন্যাশনাল, মানে English। স্প্যানিশ, হিন্দি ইত্যাদি দেশ দেখে নিজে থেকে আর বসবে না।
2. **সদস্য নিজে ভাষা বাছাই করলে সেটাই থাকবে:** কেউ একবার Spanish বাছাই করলে যতবার ঢুকবেন, Spanish দেখবেন। প্রোফাইলে দেশ বদলালেও তার বাছাই বদলাবে না।
3. **সদস্যদের বার্তা:** ইন্টারন্যাশনাল সদস্যরা মেয়াদ শেষ বা ট্রায়াল শেষের বার্তা English-এই দেখবেন। এটা নিয়ে আলাদা কোনো কাজ হবে না। তাই "সদস্যদের বার্তা নিজে লেখা" কাজটা তালিকা থেকে বাদ।

## এখন পর্যন্ত যা হয়েছে (কোনো বড় ঝামেলা নেই)
- ১০টি নতুন ভাষা যোগ হয়েছে, সব পরীক্ষা পাস করেছে। কোনো হিসাব, দাম বা পুরোনো তথ্য বদলায়নি।
- এই বদল একটা ছোট নিয়মের বদল। ভাষাগুলো তালিকায় থাকবে, শুধু দেশ দেখে নিজে থেকে বসবে না।

## বাকি দুইটা ছোট কাজ (চাইলে এখনই, না চাইলে পরে)
- দেশ অনুযায়ী নতুন রেজিস্ট্রেশন চালু/বন্ধ সুইচ (বাংলাদেশ / বিদেশ)।
- হোমপেজের বড় শিরোনাম অ্যাডমিন থেকে বদলানো।
এই plan approve করলে শুধু উপরের ভাষার নিয়মটা ঠিক হবে। বাকি দুইটা আপনি বললে করব।

## Technical details
- `countryLang`: Bangladesh → "bn", any other non-empty country → "en", empty → null (drop the per-country language map).
- Manual choice (`markManualLang`) already blocks auto-switching in Account save and CentralSync; confirm the picker always marks manual and keep it.
- Update languages.test: India/Spain/Saudi Arabia → "en"; manual choice kept.
- Save memory rule: country auto-language is bn/en only; member's own pick persists; member messages stay English for intl. Remove the member-message item from roadmap.
