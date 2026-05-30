## সমস্যা

দ্বিতীয়/তৃতীয় ছবিতে দেখা যাচ্ছে — শিটের নিচে অনেক জায়গা ফাঁকা থাকে (৩৩৪ শিটে গুন করলে বিশাল waste)। বর্তমান "খালি জায়গা ভরুন" সেকশনে আগে থেকে বানানো প্রিসেট (ভিজিটিং কার্ড, স্টিকার ইত্যাদি) দেখানো হচ্ছে এবং শুধু `~6/শিট` দেখানো হচ্ছে।

ব্যবহারকারী চান —
1. শিট সংখ্যা অপরিবর্তিত রেখে (৩৩৪) ট্রেতে যে পণ্যগুলো **এখন আছে** সেগুলোর প্রত্যেকটার জন্য বলা হবে: "এই খালি জায়গায় আরো **কতগুলো (total)** ঢোকানো যাবে"।
2. সংখ্যা হবে রিয়েল — `fitsPerSheet × totalSheets`, যেমন "+৩৩৫ মানি রিসিট", "+২০ প্রেসক্রিপশন প্যাড"।
3. "+" চাপলে শুধু সেই জবের `qty` বাড়বে — কিন্তু শিট সংখ্যা যেন না বাড়ে (অর্থাৎ leftover এর মধ্যেই ফিট হবে)।
4. যদি ব্যবহারকারী ট্রে থেকে নতুন পণ্য যোগ করে → আগের নিয়মে চলে যাবে (নতুন শিট যত লাগে লাগবে, recompute হবে)।

## পরিবর্তন

### ১. `src/lib/combo/suggest.ts` — leftover candidate logic আপডেট

বর্তমান `suggestLeftoverFills` ঠিক আছে (per-sheet ups বের করে), শুধু input বদলাবে:
- candidate list = **current jobs themselves** (not the 7 preset library)।
- output-এ ইতোমধ্যে `totalFits = fitsPerSheet × totalSheets` আছে → এটাই "+N total" হিসেবে দেখাবে।
- per-job dedupe: একই jobId একবার আসবে (নাম দিয়ে গ্রুপ)।

PressTray-তে যেখানে `fills` calculate হচ্ছে সেখানে candidate source বদলাবে — `jobs` থেকে নেওয়া হবে, preset library থেকে না।

### ২. `src/pages/PressTray.tsx` — "Fill empty space" UI বদল

- হেডিং একই: "খালি জায়গা ভরুন"।
- প্রতিটা সারিতে: `+ [পণ্যের নাম]` ........ `+N টি` (total extras) আর ছোট করে `(~k/শিট)`।
- "+" বাটনে ক্লিক → `setJobs` দিয়ে শুধু সেই জবের `qty += totalFits`। নতুন কোনো জব যোগ হবে না, তাই `calcCombo` recompute করলেও সাধারণত একই sheet count থাকবে (যদি ১-২ শিট বাড়ে, normal flow চালু থাকবে — কিন্তু leftover suggestion algorithm এমনিতেই sheet বাড়াবে না)।
- সাবটেক্সট বদলে যাবে: "শিট ৩৩৪-এ অপরিবর্তিত থাকবে, শুধু এই পণ্যের কাউন্ট বাড়বে।"
- যদি কোনো জবের `totalFits === 0` → সেই সারি hide।
- যদি সব জবের `totalFits === 0` → পুরো সেকশন hide (আগের মতো)।

### ৩. ফল্ব্যাক আচরণ

- ট্রে খালি হলে / কোনো জব না থাকলে → সেকশনই দেখাবে না (এখন যেমন)।
- নতুন প্রোডাক্ট যোগ করা = preset card / drag-drop থেকে → আগের logic অপরিবর্তিত (auto-recompute, sheet count পরিবর্তন হতে পারে)।

### ৪. preview-এর নিচের সাদা গ্যাপ

ছবিতে যে বড় সাদা জায়গা দেখা যাচ্ছে সেটা SVG-এর বাইরে, কারণ SVG-এর height = sheet height × scale, কিন্তু container `flex items-start` থাকায় বাকি জায়গা ফাঁকা দেখাচ্ছে। ছোট fix:
- container-এ `items-center` দেওয়া হবে যেন SVG vertically center হয়, অথবা SVG-এর নিচে নতুন "খালি অংশ — এখানে আরো যোগ করুন" টেক্সট hint থাকবে যা leftover এর সাথে যুক্ত। (এই plan-এ centering শুধু — মূল লজিক "Fill empty space" সেকশনে।)

## প্রভাবিত ফাইল

- `src/lib/combo/suggest.ts` — candidate dedupe + comments (logic মূলত একই)।
- `src/pages/PressTray.tsx` — `fills` source বদল, "Fill empty space" UI rework, click handler বদল, preview container centering।

কোনো নতুন ফাইল, নতুন ডিপেন্ডেন্সি বা ব্যাকএন্ড পরিবর্তন নেই।
