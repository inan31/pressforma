# একক জবে নোটবুকের অংশ চলে আসা বন্ধ করা

## কী হয়েছে
"অর্ডার 3"-এর ভেতরে আগে থেকে একটা নোটবুকের অংশ রাখা ছিল। একক জবের অংশের তালিকায় নোটবুক লুকানো থাকে, কিন্তু নিচে যে অংশটা খোলা থাকে সেটা এই নিয়ম মানে না। তাই তালিকায় দেখা যাচ্ছে শুধু "বাড়তি খরচ", অথচ নিচে নোটবুকের "ডাইরির তথ্য" খুলে আছে।

## যা ঠিক করব
- একক জবে (আর এক শিটে অনেক কাজে) নিচে কখনো নোটবুক বা বক্সের অংশ খুলবে না। খোলা অংশটা তালিকায় না থাকলে তালিকার প্রথম অংশটা খুলবে।
- নোটবুকের অংশ শুধু নোটবুক/ক্যালেন্ডারে, বক্সের অংশ শুধু বক্সে খুলবে।
- অর্ডার 3-এর নোটবুকের অংশ মোছা হবে না, শুধু একক জবে দেখাবে না। দাম বা সেভ বদলাবে না।

## Technical details
- In `src/pages/Job.tsx`, reuse the same per-mode segment filter used for the tab list (line ~656) to derive `visibleSegments`; if `active` is not in it, render/select the first visible segment instead.
- Guard the render: DiaryPart only when mode is diary/calendar, BoxPart only when mode is box.
- Grand total and saves untouched.
