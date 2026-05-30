## PressTray fix plan

### Root cause
1. **Blink হচ্ছে কারণ এটা intentional pulse** — `SheetPreview`-তে সবচেয়ে বড় empty slot-এ `animate-pulse` দেওয়া আছে, তাই marked boxটা blink/flicker দেখাচ্ছে। এটা bug-like feel দিচ্ছে, কিন্তু আসলে highlight logic।
2. **Fill suggestion এখন single-slot mindset-এ চলছে** — capacity check, no-fit explanation, আর actual fill allocation তিনটাই empty slotগুলোকে আলাদা আলাদা rectangle ধরে। তাই নিচে পরপর দুইটা `5.5 × 5.75` slot থাকলেও সেটা `5.5 × 11.5-ish` merged area হিসেবে ধরা হচ্ছে না।

### What I will implement
1. **Blink/pulse বন্ধ বা soft করা**
   - largest empty slot-এর permanent `animate-pulse` তুলে দেব
   - তার বদলে static highlight বা selected-state highlight রাখব, যাতে slot বোঝা যায় কিন্তু চোখে blink না লাগে

2. **Consecutive empty slot merge engine**
   - নতুন empty-slot normalization step add করব
   - strict rule-এ merge হবে:
     - same `x` + same `width` + touching vertically → vertical merge
     - same `y` + same `height` + touching horizontally → horizontal merge
   - only exact compatible rectangles merge হবে; L-shape বা blocked area merge হবে না

3. **Merged slot logic everywhere use করা**
   - `খালি জায়গা ভরুন` suggestion calculation merged slot দিয়ে চলবে
   - `কেন বসছে না` explanation merged largest slot দেখে reason দেবে
   - actual fill placement/allocation-ও merged slot দিয়েই চলবে, যাতে suggestion আর real placement mismatch না হয়

4. **Better explanation text**
   - শুধু “single biggest slot” না বলে merged usable area consider করবে
   - প্রয়োজন হলে reason আরও specific হবে:
     - height কম
     - width কম
     - merged slot আছে কিন্তু orientation mismatch
   - উদাহরণ: `উচ্চতা enough, কিন্তু প্রস্থ কম` — এতে user বুঝবে কেন 10×10 item এখনও fit করছে না

5. **Tray preview update**
   - preview-তে merged free area rect visibly consistent থাকবে
   - dimension badge merged size দেখাবে, যেমন `5.5 × 11.5` instead of দুইটা আলাদা `5.5 × 5.75`
   - no-fit list আর preview একই geometry use করবে

### Technical details
- **Files to update**
  - `src/lib/combo/slotFit.ts` — empty-slot merge utility
  - `src/lib/combo/fillAllocation.ts` — merged-slot based measure + allocation flow
  - `src/pages/PressTray.tsx` — preview highlight, merged dimension labels, no-fit reasoning
- **Likely helper**
  - `mergeAdjacentSlots(slots)` or equivalent utility
- **Important behavior rule**
  - stacked slots merge হওয়ার পর যেসব product শুধু height shortage-এর কারণে বাদ পড়ত, সেগুলো fit করা শুরু করবে
  - কিন্তু width shortage থাকলে fit করবে না; যেমন `10×10` product `5.5 × 11.5` merged slot-এও fit করবে না, কারণ width এখনও `5.5`

### Validation
আমি implement করার পর এই cases verify করব:
1. marked largest slot আর blink করবে না
2. নিচের দুইটা `5.5 × 5.75` slot merged হয়ে suggestion engine-এ usable হবে
3. merged area fit হলে product suggestion-এ আসবে এবং click করলে actual placementও হবে
4. merged area fit না হলে reason correct দেখাবে (width vs height)
5. preview, suggestion panel, আর no-fit explanation — তিনটাতে same numbers থাকবে