## লক্ষ্য

Homepage এ একটা **"Quick Notes / Snippets"** section বানানো — যেখান থেকে তুমি এক ক্লিকে payment info, bKash/bank number, machine info, বা যেকোনো বারবার লাগে এমন text copy করে customer কে পাঠাইতে পারবা।

---

## কী কী থাকবে

### 1. নতুন database table: `quick_snippets`

প্রতিটা snippet এর জন্য থাকবে:
- **Title** (যেমন: "বিকাশ পেমেন্ট", "ব্যাংক ডিটেইলস", "মেশিন স্পেক", "অ্যাডভান্স পলিসি")
- **Content** (multi-line text — পুরো paragraph copy হবে)
- **Category/Tag** (optional — যেমন "Payment", "Machine", "Policy") যাতে filter করা যায়
- **Sort order** (নি