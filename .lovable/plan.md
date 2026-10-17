# ব্যানার / স্টিকার: পাতার একদম উপরে FOOT · INCH · CM, শুরুতে FOOT

শুধু মাপ লেখার একক বদলাবে। sq ft, দাম, রোলে সাজানোর ছবি, সেভ আর PDF আগের মতোই থাকবে।

## যা বদলাবে
- "কাজের তালিকা" বাক্সের ডান পাশের MM · CM · INCH বোতাম সরিয়ে দেওয়া হবে।
- পাতার একদম উপরে, অর্ডার ট্যাবের ঠিক নিচে আর ধাপ ১-এর আগে, নতুন বোতাম বসবে: **FOOT · INCH · CM**।
- পাতা খুললে সবসময় FOOT বাছাই করা থাকবে। নতুন অর্ডার, রিসেট বা আবার খুললেও FOOT-ই থাকবে।
- একক বদলালে কাজের তালিকার চওড়া/লম্বা ঘরের নাম বদলাবে, যেমন "চওড়া (ফুট)"। লেখা মাপটাও সেই এককে দেখাবে। নিচের সারাংশ লাইনটাও একই এককে আসবে, যেমন "2 ft × 10 ft = 20 sq ft"।
- MM থাকবে না।
- অন্য কাজের পাতার (একক জব, ম্যাগাজিন ইত্যাদি) MM/CM/INCH বোতাম যেমন আছে তেমনই থাকবে।

## যাচাই
- ব্যানার পাতা খুলে দেখব শুরুতে FOOT বাছাই আছে কিনা। 2 × 10 ফুট দিলে 20 sq ft আসে কিনা। INCH আর CM-এ বদলালে sq ft একই থাকে কিনা।

## Technical
- `src/components/digital/DigitalPrint.tsx`: remove `<UnitToggle />` from StepBox 3. Add a local `dispUnit` state (`"ft" | "in" | "cm"`, default `"ft"`, not persisted) and render a small segmented toggle at the top of the component.
- Item inputs convert the stored value (inches, via `parseLength(it.w, it.unit)`) to `dispUnit` for display, and convert input back to the same stored form. Storage format stays unchanged, so old saves keep working.
- Format the summary line with a local ft/in/cm formatter instead of the global `formatInWithUnit(unit)`. Engines stay untouched.
