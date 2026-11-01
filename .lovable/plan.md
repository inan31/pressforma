# বিদেশি গ্রাহকের কোড: SMS-এর পাশাপাশি WhatsApp

## আমার পরামর্শ: হ্যাঁ, SMS-এর পাশাপাশি WhatsApp যোগ করুন
- বিদেশে প্রায় সবাই WhatsApp ব্যবহার করেন, আর WhatsApp-এর কোড দেশের SMS নিয়মে আটকায় না। আমেরিকা, Canada, India, আরব দেশ সবখানে যায়।
- খরচ: বেশিরভাগ দেশে প্রতি কোড SMS-এর চেয়ে কম বা কাছাকাছি (প্রায় ১-৫ সেন্ট)।
- SMS থাকবে ব্যাকআপ হিসেবে, যাঁদের WhatsApp নেই তাঁদের জন্য। বাংলাদেশে SMS আগের মতোই থাকবে (সস্তা)।
- তাহলে toll-free নম্বর কেনা লাগবে না। পরে আমেরিকায় SMS খুব দরকার হলে তখন নেওয়া যাবে।

## গ্রাহক যা দেখবেন (বিদেশি নম্বরে)
```text
[ WhatsApp-এ কোড পাঠান ]   (বড়, প্রথমে)
[ SMS-এ কোড পাঠান ]        (ছোট, পাশে)
[ কোড লিখুন ] [ কোড মিলান ]
```
- একই মোটা দাগের বক্স, ধাপ ১-২, আবার পাঠান: সব আগের মতো।
- কোডের নিয়মও একই: ৫ মিনিট মেয়াদ, ৫ বার ভুল করলে কোড বাতিল, দিনে সীমা।

## আপনার কাজ (একবার, কয়েক দিন লাগতে পারে)
1. Meta Business (business.facebook.com)-এ PressForma-র ব্যবসা অ্যাকাউন্ট খুলে যাচাই করুন।
2. WhatsApp-এর জন্য একটা নতুন নম্বর (যেটা সাধারণ WhatsApp-এ চালু নেই)।
3. Telnyx-এর ভেতর থেকেই WhatsApp চালু করা যায়। তাহলে আলাদা কোম্পানি লাগবে না, একই টাকা থেকে খরচ কাটবে। আমি ছবি-ধরে ধাপ লিখে দেব।
4. "Authentication" ধরনের একটা বার্তার নমুনা অনুমোদন করাতে হবে: "PressForma code: {{1}}. Do not share."
- অনুমোদন না হওয়া পর্যন্ত WhatsApp বোতাম লুকানো থাকবে। SMS আর admin-এর "মোবাইল কোড বানান" আগের মতো চলবে।

## Approve করলে আমি যা করব
1. Telnyx থেকে WhatsApp চালুর ধাপগুলো সহজ ভাষায় লিখে দেব।
2. কোডের বক্সে বিদেশি নম্বরের জন্য "WhatsApp-এ কোড পাঠান" বোতাম বানাব। আপনি চাবি দেওয়া পর্যন্ত বোতাম বন্ধ থাকবে।
3. "বিদেশি SMS-এর খবর" তালিকায় WhatsApp-এ পাঠানো কোডও দেখাবে।
4. সব ভাষায় লেখা যোগ করব।

## Technical details
- phone-auth `send_code` gets optional `channel: 'sms' | 'whatsapp'`; whatsapp sends a Telnyx WhatsApp authentication template (secrets TELNYX_WA_FROM, TELNYX_WA_TEMPLATE); missing secrets → `wa_not_ready` and the button stays hidden via a small `channels` action.
- Same phone_otps row/limits; provider 'wa'; sms_log gains provider 'telnyx-wa'.
- PhoneCodeBox shows WhatsApp button only for non-BD numbers when enabled; translations in autoTxDict + 10 tx files.
