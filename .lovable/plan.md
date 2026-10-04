# জব পাতা: আগে ৫টা বড় বাছাই, তারপর কাজ

## কী দেখবেন

```text
জব পাতায় ঢুকলে (শুধু ৫টা বড় কার্ড):
[ একক জব ] [ এক শিটে অনেক কাজ ] [ অটো গ্যাং ]
[ ম্যাগাজিন / বই ] [ ব্ল্যাংক হিসাব ]

একটা চাপলে -> সেই কাজের পাতা:
  ← সব ধরন   (উপরে কোন ধরনে আছেন লেখা)
  ১. চলমান অর্ডার (শুধু এই ধরনের ট্যাব)
  ২. কাজের তথ্য (কাস্টমার, কাজের নাম, কপি)  [সেভ করুন] [আগের সেভ খুলুন]
  ৩. হিসাব করুন
```

1. **শুরুর পাতা:** জব-এ ঢুকলে প্রথমে শুধু ৫টা বড় কার্ড। আর কিছু না — একদম পরিষ্কার।
2. **কাজের পাতা:** কার্ড চাপলে সেই ধরনের কাজ খোলে — উপরে চলমান অর্ডার, তারপর কাজের তথ্য, তারপর হিসাব। মাঝের "কাজের ধরন বাছুন" ধাপটা আর থাকবে না।
3. **ফিরে যাওয়া:** উপরে "← সব ধরন" বোতাম চাপলে আবার ৫টা কার্ডের পাতায় ফেরা যাবে। অর্ডারগুলো যেমন ছিল তেমনই থাকবে।
4. **নতুন "সেভ করুন" বোতাম:** কাজের তথ্যের পাশে বড় করে। চাপলে হিসাব সেভ হবে, আর "সেভড কোটেশন" পাতায় নিয়ে যাবে — সেখানে তালিকায় দেখা যাবে।
5. **"আগের সেভ খুলুন":** এখন যে ছোট তালিকা ওই পাতাতেই খোলে, সেটা বাদ। চাপলে সরাসরি "সেভড কোটেশন" পাতায় যাবে; সেখান থেকে যেকোনো সেভ খোলা যাবে।

কোনো হিসাব, দাম, PDF বা পুরোনো সেভ বদলাবে না। মোবাইলেও যাচাই করব।

## Technical details

- `src/pages/Job.tsx`: no `mode` URL param -> render landing grid of 5 large cards (reuse existing card data); clicking calls `openMode(s, m)` and sets `?mode=`. With a mode -> current page without the step-2 type cards; steps renumbered 1–3 (orders → info → calculate); add "← সব ধরন" that clears `?mode` (orders store untouched). Old `/gang`, `/magazine` redirects still land directly in their mode.
- Save button: calls existing `handleSave("draft")` (or the mode's own save for magazine/auto/blank where it exists), then `navigate("/quotes")`.
- "আগের সেভ খুলুন": `navigate("/quotes")`; remove inline picker dialog. Opening from /quotes keeps using the existing `?load=` path into Job.
- Update `AGENTS.md` Job layout rule and `roadmap.md`.
