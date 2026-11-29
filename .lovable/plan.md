# Manual + AI Assistant: finishing costs, calendar, machines and worked examples

## What exists today (checked)
- AI guide already lists the 14 order steps (Lamination, Foil, Emboss, Die Cutting, Binding…), GTO 13×19 / Demai 18×23 / Double Demai 23×36, gripper/bleed/die-cut gap, GSM and grain. Answers exist in both Bangla and English.
- Missing in AI: how lamination is charged per square inch, foil/emboss block making (per sq inch) plus the running ("mara") charge, die (dies) making plus die-cutting charge, pasting labour (sheets × joins × rate), binding types, calendar month options (1/2/3/4/6 months per side, custom sheet count), and plate cost per colour per machine.
- Layout Manual has 6 sections (two-sided methods, gripper/bleed, gang-run, book formas, cutting/grain, plate & print costing). It has nothing on finishing, pasting, calendar or beginner machine basics.

## What will be added

### A. Manual (Bangla + English, same look as the current sections)
1. Machines for beginners: GTO, Demai, Double Demai sizes (used as learning standards), every machine needs its own plate size, one plate per colour, so 4 colours = 4 plates.
2. Worked example: leaflet 5.5×8.5 in, 23×36 sheet cut into 4 pieces, ups per piece, sheets needed, plates × print blocks × rate. Second example: cash memo 7×10 in.
3. Lamination: charged by area (sheet W × H in sq inch × rate), matte vs gloss, example sum.
4. Foil and Emboss: block making = block W × H sq inch × rate (one-time), plus running charge per 1000; example.
5. Die-cutting: dies making cost (one-time) + die-cutting running charge; gap rule link.
6. Pasting: sheets × joins × rate, board pasting for boxes.
7. Binding: saddle stitch, perfect/glue, spiral, sewing — when each is used.
8. Calendar: wall vs desk, months per side (1/2/3/4/6 or custom), how leaf/sheet count comes from it, where each button is.
9. "Where to enter these costs" — the extra-cost groups (লেমিনেশন, ফয়েল ও এমবস, ডাইস ও কাটিং, বাইন্ডিং) in the calculators.

### B. AI Assistant knowledge
- Add the same topics to the AI guide so it explains them with examples, in English when asked in English and Bangla when asked in Bangla.
- Add quick offline answers for: lamination, foil/emboss block, die/dies, pasting, binding, calendar months, plate per colour, beginner machine explanation, and a full worked leaflet example.
- AI ends each answer with a short helpful suggestion or follow-up question and a button to the right calculator/manual section.
- Example rates shown are clearly labelled "example only — set your own rate"; the AI never invents a final price.

### C. Checks
- Tests: each new question (Bangla and English, e.g. "how is lamination charged", "ল্যামিনেশন হিসাব", "calendar 6 months", "foil block cost") returns the right topic.
- English coverage test stays passing; Manual checked on mobile in both languages.

## Not changing
Formulas, prices, saved data, calculators, Settings.

## Technical details
- Files: `src/pages/Manual.tsx` (new sections + nav ids), `src/lib/ai/knowledge/appGuide.ts` (guide text + regex topic answers bn/en), `autoTxDict` entries, new test in the existing AI knowledge tests.
- Facts taken from code: `costLine.ts` cost groups/area field, `segment.ts` pasting rows, `diary/compute.ts` deskMonths, `press/sides.ts` print blocks.
