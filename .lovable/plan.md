# আমেরিকা/Canada-তে কোড পাঠানো: Twilio না Telnyx toll-free

## সোজা পরামর্শ
**Telnyx-এই থাকুন, আর একটা toll-free নম্বর (+1 8xx) কিনে যাচাই করান।** Twilio-তে গেলে লাভ নেই, কারণ:
- আমেরিকার নিয়ম সব কোম্পানির জন্য একই। Twilio-তেও আমেরিকায় পাঠাতে হলে toll-free যাচাই বা 10DLC নিবন্ধন লাগে।
- Twilio-তে শুরুতেই ২০ ডলার লাগে, প্রতি SMS-এ খরচও বেশি। Telnyx-এ টাকা আর সেটিং দুটোই আগে থেকে আছে।

## toll-free নিলে কি সবাই কোড পাবে?
- **আমেরিকা আর Canada:** হ্যাঁ, যাচাই অনুমোদন হওয়ার পর পাওয়ার কথা। যাচাই হতে সাধারণত কয়েক দিন থেকে ২-৩ সপ্তাহ লাগে। তার আগে পাঠালে আটকে যাবে।
- **অন্য দেশ:** toll-free নম্বর শুধু আমেরিকা আর Canada-র জন্য। বাকি দেশে আগের মতো চলবে: Australia, Korea-তে "PressForma" নামে, অন্য দেশে বর্তমান নম্বর দিয়ে।
- **১০০% নিশ্চয়তা কোথাও নেই।** India, Saudi Arabia, UAE, China-র মতো কিছু দেশে আলাদা নিবন্ধন লাগে। সেখানে SMS না গেলে admin-এর "মোবাইল কোড বানান" দিয়ে WhatsApp-এ কোড দেবেন।

## আপনার কাজ (Telnyx-এ)
1. Numbers → Buy Numbers → Country: United States, Type: **Toll-free** → একটা নম্বর কিনুন (মাসে প্রায় ১-২ ডলার)।
2. নম্বরটা আগের Messaging Profile-এ যোগ করুন।
3. Messaging → **Toll-free Verification** ফর্ম পূরণ করুন: ব্যবসার নাম PressForma, ওয়েবসাইট pressforma.online, কাজ "One-time passcode / account verification", নমুনা বার্তা "PressForma code: 123456. Valid 5 minutes. Do not share."
4. নম্বরটা আমাকে পাঠান।

## Approve করলে আমি যা করব
1. আমেরিকার দুটো SMS কেন আটকেছে, Telnyx থেকে পড়ে নিশ্চিত করব।
2. আমেরিকা/Canada নম্বরে অ্যাপ নিজে থেকে toll-free নম্বর দিয়ে পাঠাবে। নম্বর না দেওয়া পর্যন্ত বর্তমান নম্বর দিয়েই চলবে।
3. আমেরিকা/Canada নম্বরের কোড বক্সে আগে থেকেই লেখা থাকবে "SMS না এলে WhatsApp-এ কোড চাইতে পারেন"।

## Technical details
- New optional secret TELNYX_FROM_NANP; phone-auth uses it as `from` when intlTo starts with +1.
- Refresh +1 rows via admin-control sms-log to read the delivery error (expect 40010-type unregistered).
- PhoneCodeBox hint for +1 numbers; translations in autoTxDict and 10 tx files.
