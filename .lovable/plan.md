## কী ঠিক করব

1. `খালি জায়গা ভরুন` suggestion-কে দুই ভাগে দেব:
   - `সর্বোচ্চ বসতে পারবে` (current capacity)
   - `আপনার দরকার` / exact qty add

2. fill product add হওয়ার পর quantity কমালে সেটাকে আর সব sheet-এ force করব না।
   - ওই product কত sheet-এ সত্যি লাগবে, সেটা আলাদা করে হিসাব হবে
   - ফলে 4750 capacity দেখালেও আপনি 100 চাইলে 100-এর কাছাকাছি layout হবে, 4650 extra force হবে না

3. suggestion অ্যালগরিদমে custom product visibility ঠিক করব:
   - valid fit হলে শুধু `top 6`-এর কারণে আর লুকাবে না
   - continuous slot না পেলে কেন suggest হয়নি, সেটাও logic-এ পরিষ্কার হবে

4. empty-slot fit logic আরও strict করব:
   - আলাদা আলাদা 5.5×5.75 slot-কে একসাথে জোড়া লাগিয়ে 10×10 fit ধরা হবে না
   - কিন্তু যদি real continuous area থাকে, তখন custom product suggestion-এ আসবে

## এখন কেন সমস্যা হচ্ছে

- `src/pages/PressTray.tsx`-এ fill suggestion এখন `perSheet × totalSheets` হিসাব করে full-capacity number বানাচ্ছে, আর click করলে ওই full quantity-টাই add করছে.
- একই file-এ job card-এ produced count `upsPerSheet × result.totalSheets`; তাই আপনি পরে qty 100 করলেও existing jobs-এর কারণে total sheet count একই থাকে, ফলে surplus বিশাল দেখায়.
- suggestion list আবার `fills.slice(0, 6)` দিয়ে কেটে ফেলা হচ্ছে; তাই lower-ranked valid product hide হয়ে যেতে পারে.
- আর custom বড় product only তখনই suggest হওয়া উচিত যখন অন্তত একটানা continuous empty rectangle-এ সেটা সত্যি fit করে.

## implementation plan

### 1) Fill suggestion data model refactor
- `src/pages/PressTray.tsx`
- suggestion object-এ শুধু `totalFits` না রেখে:
  - `maxFits`
  - `fitsPerSheet`
  - `minSheetsNeededFor(qty)` support করার data
  - slot-wise fit breakdown
- UI-তে capacity আর exact add action আলাদা করব

### 2) Partial-sheet allocation algorithm
- `src/lib/combo/`-তে নতুন helper যোগ করব
- current combo sheet count ধরে, নতুন fill job-কে সব sheet-এ না বসিয়ে minimum required subset-of-sheets-এ distribute করব
- produced / surplus / advice-এ এই partial allocation reflect করব

### 3) Suggestion ranking and visibility fix
- `src/pages/PressTray.tsx`
- `top 6` hard cut-এর বদলে smarter display করব:
  - exact fit / high-utilization আগে
  - hidden valid items থাকলে show more বা larger list
- custom presets-ও same ranking path ব্যবহার করবে

### 4) Continuous-slot validation
- `src/lib/combo/slotFit.ts`
- fit count শুধু real empty rectangles-এর উপরেই থাকবে
- প্রয়োজন হলে `largestFitSlot` বা `whyNotFit` metadata বের করব, যাতে বড় product missing হলে reason জানা যায়

### 5) UI wording cleanup
- suggestion text-এ পরিষ্কার করব:
  - এটা maximum capacity নাকি requested qty
  - added product সব sheet-এ যাবে নাকি কিছু sheet-এ
- job card-এর extra/surplus messaging-ও partial-fill logic অনুযায়ী বদলাব

## Technical details

- Root cause 1: `fills` is computed from `countFitInSlots(emptySlots, ...) * result.totalSheets` and click uses that full value directly.
- Root cause 2: the combo engine assumes one repeated base layout across all sheets, so one job cannot currently live on only some of the sheets.
- Root cause 3: the suggestion panel truncates with `fills.slice(0, 6)`.
- Geometry rule: two separate slots do not equal one larger slot unless they form one continuous rectangle.

## Expected result

- 4750 capacity দেখালেও আপনি 100 দিলে system আর 4750-style surplus force করবে না
- fill job কম quantity-তে দিলেও remaining jobs-এর sheet count নষ্ট না করে smarter allocation হবে
- valid custom product suggestion miss হওয়ার chance কমবে
- বড় product কেন suggest হয়নি, সেটা geometry অনুযায়ী consistent হবে