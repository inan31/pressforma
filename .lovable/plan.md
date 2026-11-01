# বিদেশি নম্বরে (Australia, Canada, Korea) কোড না যাওয়ার সমাধান

## যা দেখে বুঝেছি
- দুই ছবিতেই নম্বর ঠিকভাবে লেখা: Australia +61 414894658, Korea +82 01038071034 (শুরুর 0 অ্যাপ নিজে বাদ দেয়)। তাই নম্বর লেখায় ভুল নেই।
- ডাটাবেসে এখন পর্যন্ত একটাও বিদেশি কোড সফলভাবে যায়নি — সবগুলো Telnyx-এর কাছে গিয়ে আটকে গেছে।
- ছবিতে লেখা "Could not send the code, try again later" — এটা পুরনো লেখা। নতুন লেখা ("এই দেশে SMS যাচ্ছে না, WhatsApp করুন") আর "কোড নিজে লিখে মিলান" সুবিধা আসল সাইটে (pressforma.online) এখনো যায়নি, কারণ শেষ পরিবর্তনের পর সাইট আবার Publish করা হয়নি।
- Telnyx ঠিক কোন কারণে আটকাচ্ছে, তা সার্ভারের লগে এখন আর দেখা যাচ্ছে না। খুব সম্ভাব্য কারণ (এখনো নিশ্চিত না):
  - Telnyx-এর Messaging Profile-এ শুরুতে শুধু US আর Canada-তে পাঠানোর অনুমতি থাকে; বাকি দেশ বন্ধ থাকে।
  - US নম্বর থেকে Canada/US-এ পাঠাতে Telnyx-এ "10DLC" নিবন্ধন লাগে।
  - Korea-তে নম্বর দিয়ে নয়, "PressForma"-র মতো নাম দিয়ে পাঠাতে হয় (আগেই জানা)।
  - Australia-ও অনেক সময় বাইরের নম্বর থেকে আসা SMS আটকে দেয়।

## যা করব
1. **আসল কারণ বের করা:** Australia আর Canada নম্বরে একটা করে পরীক্ষার কোড পাঠাব (প্রতিটায় Telnyx-এর কয়েক সেন্ট খরচ), Telnyx-এর ফেরত দেওয়া ঠিক কারণটা পড়ব।
2. **কারণ সংরক্ষণ:** এখন থেকে কোনো দেশে SMS না গেলে কোন দেশ, কোন কারণ — সেটা একটা ছোট তালিকায় জমা থাকবে, শুধু admin দেখতে পারবেন। ভবিষ্যতে "কেন যায়নি" সাথে সাথে বোঝা যাবে।
3. **কারণ অনুযায়ী ঠিক করা:**
   - Telnyx-এর সেটিংয়ে যা বদলাতে হবে (যেমন সব দেশ চালু, 10DLC, পাঠানোর নাম) — আপনাকে ছবি-ধরে ধাপে ধাপে বলব কোথায় চাপবেন।
   - অ্যাপের দিকে কিছু লাগলে (যেমন নাম দিয়ে পাঠানো) সেটা আমি বসাব।
4. **গ্রাহকের জন্য বিকল্প সবসময় চালু:** SMS না গেলেও গ্রাহক WhatsApp-এ আপনার কাছ থেকে কোড নিয়ে নিজে লিখে মিলাতে পারবেন (এটা তৈরি আছে, Publish করলেই আসল সাইটে আসবে)।
5. **শেষে:** আপনাকে Publish করতে বলব, তারপর আপনার আত্মীয়রা আবার চেষ্টা করবেন।

## Technical details
- Diagnose: call phone-auth `send_code` (purpose signup) for +61414894658 and a Canada number via curl, read `status`/`reason` in the JSON reply (already returned as `send_failed_intl`).
- New admin-only table `sms_failures` (country dial, provider, http status, reason code, short message, created_at); RLS: admins select only, service role inserts from phone-auth; no user writes.
- Show `reason` code in small text under the failure message in PhoneCodeBox for faster support.
- Likely Telnyx fixes: messaging profile `whitelisted_destinations` → all, 10DLC campaign for US/CA, alphanumeric sender for KR/AU (existing TELNYX_ALPHA_SENDER + TELNYX_MESSAGING_PROFILE_ID retry, extend retry trigger to the actual error codes found).
