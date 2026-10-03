# অর্ডারের ট্যাব প্রতিটা ভাগের ভেতরে (উপরে নয়)

## ঠিক কী হবে
- পাতার একদম উপরে আগের মতো ভাগগুলো: **একক জব | এক শিটে অনেক কাজ | অটো গ্যাং | ম্যাগাজিন | ব্ল্যাংক**। প্রতিটা ভাগ আলাদা পাতার মতো।
- একটা ভাগ বাছলে **তার নিচে** সেই ভাগের নিজের অর্ডারের ট্যাব দেখাবে। যেমন একক জবে: "রহিম — কার্ড", "করিম — লিফলেট", "+ নতুন অর্ডার"।
- ট্যাবের নিচে ওই অর্ডারের কাস্টমার ও কাজের নাম, তারপর সেই ভাগের হিসাব (একক জবে ছাপা / কাগজ-মাল / খরচ অংশ ইত্যাদি)।
- প্রতিটা ভাগের অর্ডার আলাদা থাকবে: একক জবের ট্যাব অটো গ্যাং-এ দেখাবে না, অটো গ্যাং-এর ট্যাব ম্যাগাজিনে দেখাবে না।
- এক ভাগ থেকে অন্য ভাগে গেলে, সেই ভাগের শেষ খোলা অর্ডারটা খুলবে; কোনো অর্ডার না থাকলে একটা খালি অর্ডার নিজে তৈরি হবে।
- এখন উপরে থাকা সাধারণ অর্ডার-বাক্সটা সরে যাবে। এখন পর্যন্ত বানানো অর্ডারগুলো হারাবে না — প্রতিটা তার নিজের ভাগে চলে যাবে।

```text
[একক জব] [এক শিটে অনেক কাজ] [অটো গ্যাং] [ম্যাগাজিন] [ব্ল্যাংক]
-------------------------------------------------------------
একক জবের অর্ডার:  [রহিম — কার্ড] [করিম — লিফলেট] [+ নতুন] [কপি]
কাস্টমার ____   কাজের নাম ____
(একক জবের হিসাব)
```

## যা বদলাবে না
হিসাবের নিয়ম, সেভ, PDF, কোটেশন, রিসেট (শুধু খোলা অর্ডার মুছবে)।

## Technical details
- `src/lib/job/orders.ts`: each order gets fixed `mode`; store keeps `lastActive` per mode. Add `ordersFor(mode)`, `openMode(s, mode)` (switch to last order of that mode or create one). Migrate existing orders by their saved `job-mode-v1`.
- `Job.tsx`: remove top wrapper tab bar; render tab bar inside `JobInner` right after the mode cards, showing only orders of the current mode. Mode card click → `openMode` + remount; new/copy create orders in the current mode.
- Update AGENTS.md rule: orders are per mode, tabs sit under the mode cards.
- Verify with Playwright: two single orders, one auto order; switching modes shows only that mode's tabs; reload keeps them.
