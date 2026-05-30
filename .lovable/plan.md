# Printing Imposition & Cutting App — Full Roadmap

## Decisions Confirmed
- Existing Sun Printing site (products, blog, admin, quotation, SEO, login) — **fully wiped**.
- New app replaces homepage. Navigation/branding redesigned for the cutting tool.
- No login in Phase 1.
- Phase-by-phase build. Each phase needs your approval before starting.
- Default working brand name: **"PressForma"** (you can rename anytime).

## Warning Acknowledged
Wiping removes: 1+ year of product catalog, blog content, SEO rankings, customer reviews, quotations history, admin dashboard, all images stored in Supabase. Memory entries about Sun Printing become stale (will be cleaned later).

---

## PHASE 1 — Foundation + Core Calculator (this approval)

### Cleanup (delete)
- All pages: Index hero/categories/products/blog/admin/quotation/policy/auth/login/reset-password
- All product/blog/customer/admin components, hooks, edge functions
- Supabase tables (migration to drop): products, categories, blog_posts, customers, quotations, reviews, settings, user_roles, profiles
- Storage buckets: og-images, quotation-files (drop)
- Sun Printing branding (logo, favicon, OG, hardcoded NAP, JSON-LD)
- Memory entries marked stale

### Build (new)
1. **New Design System**
   - Fresh palette: deep slate `hsl(222 47% 11%)` + electric cyan accent `hsl(189 94% 43%)` + amber warning `hsl(38 92% 50%)` + waste-red `hsl(0 84% 60%)`
   - Typography: Space Grotesk (display) + Inter (body) + Hind Siliguri (Bangla)
   - Tokens in `index.css` + `tailwind.config.ts`

2. **Shell & Navigation**
   - Top header: Logo + Calculator / Spine / Forma / About + Language toggle (BN/EN)
   - Footer: minimal — about + contact + credit
   - Mobile bottom nav: Home / Calculator / Spine / Forma / Menu
   - PWA-ready (already installed)

3. **Homepage** (the prominent CTA you asked for)
   - Hero: "World's smartest printing cutting calculator" (BN+EN headline)
   - Big "Start Calculating" button → /calculator
   - 3 feature cards: Imposition / Spine / Forma
   - "How it works" 3-step strip
   - SEO meta + structured data

4. **Calculator Page (`/calculator`)** — the heart
   - **Input panel (left/top):**
     - Product type dropdown (12 presets: Visiting Card, Memo, Letterhead/Pad, Brochure, Book Cover, Sticker, Hangtag, Medicine Box, Dozen Box, Shopping Bag, Calendar, Custom)
     - Cut size: width × height (inch/cm toggle)
     - Quantity
     - Paper section: type (Art Card / Offset / Newsprint / Duplex / Art Paper), GSM, sheet size (preset 20×30, 22×28, 22×35, 18×23, 23×36, 36×23 + custom)
     - Machine preset: GTO 52, Heidelberg MO, Heidelberg KORD, Double Demai SORD, Custom
     - Color sides: 1+0 / 4+0 / 4+4
     - Gripper: 10mm default (editable)
     - Bleed: 2mm default
   - **Result panel (right/bottom):**
     - **Visual SVG layout** — plate border, blue piece blocks, dashed gripper zone (red tint), bleed margins, grid alignment marks
     - Stats cards: pieces per sheet, total sheets, wastage %, plate size, print direction
     - Smart suggestion box: "Add combo job to reduce waste"
     - Action buttons: Download Layout PDF / Download Job Card PDF / Save Job (Phase 4)
   - **Algorithm:**
     - Auto-compute plate from sheet (sheet − 0.5" each side)
     - Grid imposition: try both orientations (portrait/landscape) of piece on plate − gripper − bleed; pick max yield
     - Subtract gripper area from usable plate
     - Calculate wastage = (plate − used) / plate × 100
   - **PDF generation** with jsPDF: layout diagram + spec table + job-card format

5. **Algorithm Library** (`src/lib/imposition/`)
   - `plate.ts` — sheet → plate mapping
   - `gridImposer.ts` — basic grid layout
   - `lockBottom.ts` — mirror imposition for medicine box (right↔left)
   - `presets.ts` — paper sizes, machines, products with defaults
   - Unit tests later

6. **i18n (Bangla/English toggle)** — minimal i18n hook, all strings in `src/locales/`

### Phase 1 Deliverable
A fully working, single-product cutting calculator with visual layout + PDF download + 12 product presets. No DB. Free, no login.

---

## PHASE 2 — Spine Calculator + Forma Generator
- `/spine` standalone page: page count × GSM ÷ 2000 = mm; with cover-folding visual preview
- `/forma` page: choose 4+4 juri pin / 8 page B2B / 8+8 juri / 16 page B2B; auto page-pairing visualizer; downloadable forma sheet PDF
- Integration with Calculator (forma type auto-suggested from product)

## PHASE 3 — Smart Combo + Multi-Job Optimization
- Add multiple jobs to one plate → algorithm fits smaller jobs in waste area
- Combo-vs-separate cost comparison
- "Best combo" suggestion engine
- Digital vs Offset crossover advice (qty < threshold)

## PHASE 4 — Login + Save Jobs + History
- Email/password auth (re-enable)
- `jobs` table + RLS (per-user)
- Job history page, re-open / duplicate
- Profile page

## PHASE 5 — Costing Engine + Quotation
- Paper rate library (editable per shop)
- Plate + ink + binding rate inputs
- Auto-quote PDF with branding
- WhatsApp share

## PHASE 6 — Die-Positive Film Generator
- Upload design (PDF/PNG/SVG) → auto-extract die-line → 180° mirror → single-colour film PDF download

## PHASE 7 — SaaS / Multi-shop
- Shop accounts, team members, role-based access
- Per-shop settings (rates, machines, paper inventory)
- Analytics dashboard

## PHASE 8 — Education + Designer Validator
- Interactive training lessons (from PDF knowledge)
- Designer pre-flight: upload design → "fits this sheet? imposition preview"

---

## Technical Notes (for record)
- Stack stays: Vite + React + Tailwind + shadcn + Supabase (Lovable Cloud, kept for future phases)
- Routing: react-router (already installed). New routes added; old ones removed
- PDF: `jspdf` + `jspdf-autotable` (will add via bun)
- SVG layout drawn natively (no library)
- Mobile-first; PWA enabled
- Bangla font (Hind Siliguri) kept; add Space Grotesk + Inter
- No login in Phases 1-3; Supabase tables created from Phase 4

---

## Approval Flow
You approve this plan → I start **Phase 1 only** (wipe + foundation + calculator).
After Phase 1 preview & you approve → I start Phase 2. And so on.
You can pause/reorder phases anytime.

Ready? Approve to start Phase 1.
