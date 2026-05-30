## Phase 2 — Spine Calculator + Forma Generator

দুইটা নতুন টুল যোগ হবে main nav এ। কোনো DB, কোনো login — সব client-side।

### A) Spine Calculator (`/spine`)

বাংলাদেশী বইয়ের জন্য exact spine width বের করার tool।

**ইনপুট:**
- Page count (text pages, ভিতরের কাগজ)
- Inner paper type + GSM (offset 70/80/100, art paper 100/115/128, newsprint 45/55)
- Cover paper GSM (300/350 art card, etc.)
- Binding type: Perfect bind / Saddle stitch / Hardcover (case bind)
- Safety margin (default 1mm)

**ফর্মুলা (বাংলাদেশ standard):**
- Perfect bind: `spine_mm = (pages / 2) × (gsm × 0.0013) + safety` — adjusted per paper (bulk factor: offset 1.3, newsprint 1.5, art paper 0.9, art card 1.1)
- Saddle stitch: `(pages / 4) × paper_thickness` — much thinner
- Hardcover: perfect bind + 3mm board

**আউটপুট:**
- Spine width (mm + inch)
- Cover total width: `front + spine + back + bleed`
- Visual diagram: front | spine | back with measurements
- Full cover layout dimension (for designer)
- Download PDF (cover dieline showing fold lines)

### B) Forma Generator (`/forma`)

৪+৪ জুরি পিন, ৮-পেজ B2B, ৮+৮ জুরি, ১৬-পেজ B2B — page pairing automatic।

**ইনপুট:**
- Total pages (4 / 8 / 16 / 32)
- Forma type:
  - **৪+৪ Juri Pin** (4-page, 2 up, saddle stitch ready)
  - **৮-পেজ B2B** (Back to Back, single sided 8-up)
  - **৮+৮ Juri** (8-page juri fold, 2-sided)
  - **১৬-পেজ B2B** (16-page, fold + cut)
- Page size + sheet size
- Bleed + gutter

**আউটপুট:**
- Front side imposition grid with page numbers (1, 16, 13, 4, ...)
- Back side imposition grid (2, 15, 14, 3, ...)
- Auto page-pairing algorithm (standard print imposition rules)
- Fold/cut/gripper marks visualization
- Download PDF (front + back sheets, A3 landscape)

**Page pairing rules implemented:**
- 4-page: [4,1] / [2,3]
- 8-page: [8,1,5,4] / [2,7,6,3]
- 16-page: standard signature layout (industry standard)
- Auto-rotation for back-side mirror

### Navigation update

- Header desktop: Home · Calculator · **Spine** · **Forma** · About
- Mobile bottom nav: 5 items (Home · Calc · Spine · Forma · More)
- Homepage feature cards আপডেট — Spine + Forma এখন "Live" badge পাবে

### Technical

- নতুন ফাইল:
  - `src/lib/spine/index.ts` — pure spine calc
  - `src/lib/forma/index.ts` — pure forma pairing + imposition
  - `src/pages/Spine.tsx`
  - `src/pages/Forma.tsx`
- Reuse: jsPDF, i18n, Field/Layout components
- নতুন i18n keys: spine.*, forma.*
- কোনো nouveau dependency নাই

### QA Pass

- Spine: 200 pages 80gsm offset perfect bind → ~10mm cross-check
- Forma: 8-page B2B page numbers correct order, back-side mirrored
- BN/EN toggle, mobile responsive
- PDF visually clean

Phase 2 শেষ হলে Phase 3 (Combo optimization + Smart wastage reduction) এর approval চাইব।
