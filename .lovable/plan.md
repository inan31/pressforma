
# Press Tray — Per-Product Costing (গভীর প্ল্যান)

## আসল সমস্যা

এখন Press Tray শুধু দেখায়:
- মোট শিট: 50
- মোট খরচ: ৳12,000
- সাশ্রয়: 35%

কিন্তু press owner / customer-কে **per-product quote** দিতে গেলে দরকার:
> Visiting Card 1000 pcs → ৳1,800 (৳1.80/pc)
> Cash Memo 500 books → ৳7,200 (৳14.40/book)
> Leaflet 2000 pcs → ৳3,000 (৳1.50/pc)

এটা trivial না — কারণ ৫টা cost component **shared**, প্রতিটার ভাগ আলাদা rule-এ হয়।

---

## Cost Allocation — আসল কথা

একটা combo sheet-এ ৩টা product ছাপালে ৫ ধরনের খরচ হয়। প্রতিটার fair-share rule আলাদা:

| খরচ | কীভাবে ভাগ হবে | কারণ |
|------|-----------------|------|
| **কাগজ (paper)** | প্রতি product-এর **area share** অনুসারে — `(piece area × ups) / total used area` | প্রতিটা product শিটের যত জায়গা দখল করে, তত কাগজের ভাগ |
| **প্লেট (plate)** | সব product **সমান ভাগে** (কারণ একই প্লেট সবার জন্য) — অথবা যে product বেশি color দাবি করে সে তার extra plate-এর পুরো খরচ পাবে | Shared resource, সবাই use করছে |
| **ইম্প্রেশন (impression/run)** | শিট-সংখ্যা × ups-share — `ups[product] / total ups` × impression cost | প্রতিটা impression-এ সব product একসাথে ছাপা হচ্ছে |
| **কাটিং (cutting)** | Area share (paper-এর মতো) — কারণ কাটার পরিমাণ area-proportional | বড় product বেশি কাটতে সময় নেয় |
| **ফিনিশিং (lamination/UV/binding)** | **Per-product, shared না** — যে product-এর finishing সে-ই খরচ বহন করে | এটা product-specific, combo-তে ভাগ হয় না |
| **Make-ready wastage** | Plate-এর মতো সমান ভাগে, অথবা ups-share | Shared setup cost |
| **প্যাকেজিং/বহন** | Per-product (qty-based) | Product-specific |

### একটা উদাহরণ

৫০ শিট combo, ৩টা product:
- Visiting Card: 16 ups/sheet, piece 3.5×2″ = 7 sq.in
- Cash Memo: 4 ups/sheet, piece 5×8″ = 40 sq.in
- Leaflet: 8 ups/sheet, piece 6×4″ = 24 sq.in

**Used area per sheet:** 16×7 + 4×40 + 8×24 = 112 + 160 + 192 = **464 sq.in**

**Paper share:**
- VC: 112/464 = 24% → 24% × ৳5,000 = **৳1,200**
- CM: 160/464 = 34% → **৳1,700**
- Leaflet: 192/464 = 41% → **৳2,100**

**Plate share** (৪টা CMYK plate × ৳500 = ৳2,000):
- সমান ভাগ: ৳667 প্রতি product (যদি সবাই 4-color হয়)
- যদি Leaflet 2-color হয় কিন্তু VC+CM 4-color: Leaflet 2 plate-এর share (৳1,000/3 = ৳333), বাকি 2 plate VC+CM ভাগ করবে

**Impression share** (50 শিট × 2 sides × ৳200/1000 = ৳20):
- Ups-share: VC 16/28 = 57% → ৳11.40, etc.

**Total per product:**
- VC = paper + plate + impression + cutting + own finishing + own packaging
- Per piece = total / produced_qty

---

## Phase-wise Build

### **Phase 1 — Allocation Engine (`src/lib/tray/allocate.ts`)**
**Pure function, no UI।** Input: `ComboResult` + `rates` + `paperKey` + per-job finishing/colors। Output:
```ts
type ProductCostBreakdown = {
  jobId: string;
  name: string;
  qtyProduced: number;
  qtyRequested: number;
  paperShare: number;       // ৳
  plateShare: number;
  impressionShare: number;
  cuttingShare: number;
  finishing: number;        // own only
  packaging: number;
  total: number;
  perPiece: number;
  // breakdown reasoning (for tooltip)
  areaSharePct: number;
  upsSharePct: number;
};

allocateCombo(input): {
  perProduct: ProductCostBreakdown[];
  sharedTotals: { paper, plate, impression, cutting };
  grandTotal: number;
}
```
Acceptance: sum of `perProduct.total` == `grandTotal` ± rounding।

### **Phase 2 — Per-Product Color/Finishing Input**
এখন Tray-তে প্রতিটা job-এর colors/finishing দেওয়ার option নাই (সবাই 4-color assumed)। যোগ করব:
- Each job chip-এ ছোট "🎨 4/4" badge — click করলে color dropdown (1/0, 2/0, 4/0, 4/4)
- "✨ ফিনিশিং" small toggle — opens dropdown (matte/gloss/spotUV/foil/binding) per-job
- জব-data এই info store করবে (extend `TrayJob` type)

### **Phase 3 — Per-Product Cost Table UI (`src/components/tray/PerProductCostTable.tsx`)**
Right panel-এ "মোট খরচ ৳12,000"-এর নিচে নতুন collapsible:
```
┌─ প্রতি প্রোডাক্টে কত পড়ছে ─────────────────┐
│ Visiting Card   1000 pc  ৳1,800  ৳1.80/pc │
│ Cash Memo       500 book ৳7,200  ৳14.40/bk │
│ Leaflet         2000 pc  ৳3,000  ৳1.50/pc │
├──────────────────────────────────────────┤
│ মোট                       ৳12,000          │
└──────────────────────────────────────────┘
```
প্রতি row click করলে expand → কাগজ/প্লেট/ইম্প্রেশন/কাটিং/ফিনিশিং line-by-line দেখাবে, সাথে "কেন এই ভাগ?" বাংলা ব্যাখ্যা (area% / ups%).

### **Phase 4 — Profit Margin per Product**
প্রতিটা product-এ আলাদা margin% set করার option (default Settings-এ যেটা আছে সেটাই)। কারণ:
- Visiting card-এ profit বেশি (30%+) — high-margin item
- Cash memo-তে profit কম (10-15%) — competitive
- এক customer-কে quote করার সময় দরকারি

Per-product cost-এর পাশে "Sell @ ৳X.XX/pc" দেখাবে, total = sum of selling prices। 

### **Phase 5 — Quote Export**
"কপি করুন" / "WhatsApp" বাটনে এই format-এ যাবে:
```
স্যার, কোটেশন:
১। Visiting Card 1000 pc — ৳2,200 (৳2.20/pc)
২। Cash Memo 500 book — ৳8,500 (৳17/book)
৩। Leaflet 2000 pc — ৳3,800 (৳1.90/pc)
─────────────────────
মোট: ৳14,500
ডেলিভারি: ৩ দিনে
— Sun Printing
```
Plus optional CSV download / print-ready job sheet (existing JobCardActions pattern reuse)।

### **Phase 6 — "Why did it cost this much?" Explainer**
প্রতি product-এর row expand করলে বাংলায় simple explanation:
> "Visiting Card শিটের ২৪% জায়গা নিয়েছে → তাই কাগজের খরচের ২৪% (৳১,২০০) এই product-এর। প্লেট ৪টা সবার সাথে share — ভাগ ৳৬৬৭। মোট ৳১,৮০০।"

এটা press owner-কে customer-কে justify করতে সাহায্য করবে।

---

## Files (estimated)

**Create:**
- `src/lib/tray/allocate.ts` — pure allocation engine (Phase 1)
- `src/components/tray/PerProductCostTable.tsx` — main UI (Phase 3)
- `src/components/tray/PerProductColorPicker.tsx` — per-job colors/finishing (Phase 2)
- `src/components/tray/QuoteExporter.tsx` — copy/WhatsApp/print (Phase 5)

**Modify:**
- `src/pages/PressTray.tsx` — wire allocation, add table to right panel, extend `TrayJob` with colors+finishing
- `src/lib/combo/index.ts` — expose `pieceArea` & `upsPerSheet` cleanly to allocator (already there)

**No backend, no schema, no migration** — সব frontend।

---

## Acceptance Criteria

1. Tray-তে ৩টা product যোগ করলে right panel-এ "প্রতি প্রোডাক্টে কত" table দেখাবে।
2. প্রতি product-এ আলাদা color (1/0, 4/0, 4/4) ও finishing set করা যাবে।
3. Per-product cost-এর sum exactly grand total-এর সমান হবে (rounding ছাড়া)।
4. Each row click → কাগজ/প্লেট/ইম্প্রেশন/কাটিং/ফিনিশিং breakdown + কেন এই ভাগ-এর বাংলা ব্যাখ্যা।
5. "Quote কপি" বাটনে customer-ready bilingual quote clipboard-এ যাবে।
6. Per-product profit margin override করা যাবে → selling price আপডেট হবে।
7. Smart Planner (`/plan`) ছোঁয়া হবে না — শুধু Press Tray।

---

## প্রশ্ন তোমার জন্য

(A) উপরের ৬ phase-ই এক টানে বানাই (Phase 1+2+3 core, 4+5+6 polish)।  
(B) প্রথমে শুধু Phase 1+3 (allocation + table দেখানো) — color/finishing per-product পরে।  
(C) তোমার অন্য priority বলো (যেমন আগে quote export, পরে breakdown)।

Approve পেলে শুরু করব।
