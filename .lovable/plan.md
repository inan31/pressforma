## সমস্যা
ব্যবহারকারীর নতুন screenshot অনুযায়ী আসল issue হলো preview-এর **sheet-এর ভেতরের ডান পাশের blank slot**। এগুলো bottom empty band নয়; বরং guillotine strip packing-এর `remainW` leftover area। বর্তমানে preview শুধু `placements` আঁকে, তাই strip-এর unused right-side slot সাদা থেকে যাচ্ছে এবং broken/cut-off মনে হচ্ছে।

## Root cause
- `src/lib/combo/guillotine.ts` প্রতিটি strip-এ `remainW` সংরক্ষণ করে।
- `src/lib/combo/index.ts` এই `strips` result-এর মধ্যে পাঠায়।
- কিন্তু `src/pages/PressTray.tsx` এর `SheetPreview` `result.strips` ব্যবহার না করে শুধু placed rectangles render করে।
- তাই internal blank columns/slots visualized হচ্ছে না।

## পরিবর্তন

### ১. `src/pages/PressTray.tsx` — internal right-side leftover slot render
- `result.strips` iterate করে প্রতিটি strip-এর `usedW` বের করা হবে (`cols.reduce(...)`)।
- `strip.remainW > 0` হলে সেই strip-এর right-side blank slot-এ dashed subtle rectangle render করা হবে।
- coordinate:
  - `x = (sheet-left + usedW) * scale`
  - `y = strip.y * scale`
  - `width = strip.remainW * scale`
  - `height = strip.h * scale`
- small height/width হলে text না, শুধু shaded box। যথেষ্ট জায়গা হলে ছোট hint text।

### ২. bottom empty band logic refine
- existing bottom empty band থাকবে, কিন্তু internal strip blanks-এর সাথে separate visualization হবে।
- internal blanks = strip-level right-side unused area
- bottom blank = final filled region-এর নিচে global unused area

### ৩. UX outcome
- user-marked red rectangle area আর plain white থাকবে না
- preview visually complete লাগবে
- page stuck / broken / next page আটকে গেছে — এই impression দূর হবে

## প্রভাবিত ফাইল
- `src/pages/PressTray.tsx` — `SheetPreview`

কোনো backend, database, tray algorithm, sheet count, বা fill-empty-space logic পরিবর্তন হবে না।
