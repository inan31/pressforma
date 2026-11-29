# AI থেকে Box/Multi-Ply বাদ, Colour Laser ও Banner যোগ

## যা পাওয়া গেছে
- Box / Multi-Ply নির্দেশনা এখনো AI-এর ভেতরে আছে: AI-এর নিয়মের লেখা, অর্ডার বোঝার নিয়ম, পাতার তালিকা ও ক্লাউড অংশ — চার জায়গায়।
- Colour Laser নিয়ে AI-কে কোনো নির্দেশনা দেওয়া নেই।
- Banner/Flex-কে AI এখন "সমর্থিত নয়" বলে ফিরিয়ে দেয়, ঠিক হিসাবের পাতায় পাঠায় না।

## যা করা হবে
1. AI থেকে Box / Multi-Ply পুরোপুরি সরানো: নিয়ম, পাতার তালিকা, "3-ply/5-ply হলে Box-এ পাঠাও" নির্দেশ, এবং সংশ্লিষ্ট পরীক্ষা। সব বক্স (কার্টন সহ) Single Job-এ যাবে। অ্যাপের Box পাতা নিজে যেমন আছে থাকবে, শুধু AI সেখানে পাঠাবে না।
2. Colour Laser: AI চিনবে (laser print, colour laser, ছোট সংখ্যার ডিজিটাল কপি) এবং অ্যাপের Colour Laser হিসাবের পাতায় পাঠাবে, মাপ/কপি/এক-দুই পাশ বুঝে।
3. Banner/Flex/PVC (Digital roll): "সমর্থিত নয়" বাদ; AI মাপ (ফুট/ইঞ্চি) ও সংখ্যা বুঝে Digital হিসাবের পাতায় পাঠাবে। দাম ও রোল হিসাব অ্যাপের নিজস্ব নিয়মে, AI বানাবে না।
4. AI-এর সাহায্য-জ্ঞানে Colour Laser ও Banner কোন পাতায়, কী লিখতে হয় — যোগ।
5. ছোট পরীক্ষা: "5-ply carton" → Single Job; "banner 6x3 ft 2 pcs" → Digital; "colour laser A4 50 copy" → Colour Laser।

## Technical details
- ফাইল: src/lib/ai/knowledge/appGuide.ts, src/lib/ai/estimator/schema.ts, normalize.ts, supabase/functions/ai-estimate/index.ts, estimator tests।
- multiPly ফিল্ড ও box route সরানো; laser/digital route src/lib/laser/AGENTS.md অনুযায়ী আসল route নাম দেখে বসানো।
- AGENTS.md-এর AI লাইনের "Box/Multi-Ply only for explicit multi-ply" অংশ বদলানো।
