# Book Forma Chapter (8.3 / 8.4) — Full Picture Rebuild

## Goal
Rebuild the book-forma part of Chapter 8 with clear, step-by-step pictures that follow the layouts in the uploaded Bipul-bhai pages (same page positions, same rules), but drawn fresh in my own style, with English labels and English digits, and with the "game" you asked for: every page is a real-looking sample design named "Page 1, Page 2 ... Page 16".

## 1. Clear naming box (Bangladesh vs international)
A short comparison box near the start of 8.3:

| What happens | Bangladesh press word | International word |
|---|---|---|
| Front and back on separate plates, sheet turned, back printed with new plates | Back to Back | Sheetwise |
| Front and back side by side on one plate, sheet turned left-right, same plate prints again, cut in middle | Juri | Work and Turn |
| Same plate, sheet flipped top-to-bottom (gripper changes) | 2-Gripper | Work and Tumble |

Simple warning line: when a foreign client says "work and turn", in our shop that means Juri — not Back to Back. (Matches the naming already used in the PressForma app.)

## 2. One common set of 16 sample pages
- I draw 16 small page designs once (each page its own soft colour, a simple title block, page number big: "Page 1" ... "Page 16"), head marked with an arrow like Bipul-bhai's pages.
- The same 16 pages are reused in every picture, so the reader sees the same "Page 5" moving from one layout to another and understands easily.

## 3. Pictures for each forma (front, back, then after-fold)
For every layout: picture A = FRONT SIDE plate, picture B = BACK SIDE plate (or one Juri plate with "Front half / Back half" marked), picture C = what you get after folding (open booklet showing page order 1→8 or 1→16).

Each sheet picture keeps your press rules: paper border with total paper size (width/length arrows), Gripper 0.5" on the long top side, CMYK bar + G|P mark at the bottom, corner crop marks, head-to-head arrows, centre gutter 4–6 mm note.

Layouts (page positions copied from your uploaded pages):
1. 8 page Back to Back — 18 x 23 sheet, design 17.50 x 22.75. Front: 5, 4 / 8, 1. Back: 3, 6 / 2, 7 (heads to centre).
2. 4+4 = 8 page Juri (pin binding) — one plate, left half front, right half back; after turn and centre cut gives two identical 4-page sets.
3. 8+8 = 16 page Juri — front plate 5, 12, 9, 8 / 4, 13, 16, 1; back plate 6, 11, 10, 7 / 3, 14, 15, 2 (from your image).
4. 16 page Back to Back — 23 x 36 sheet, design 22.50 x 35.50, front and back plates with sideways pages as in your image.
5. Folding steps picture: flat sheet → 1st fold → 2nd fold → 3rd fold → finished forma, numbers visible at each step (8-page and 16-page).
6. "Next forma" picture: same plate with 17–32 replacing 1–16 (the +16 rule from the note).

## 4. Text
- Rewrite 8.3 and 8.4 text in simple Bangla, keeping all Bipul-bhai rules: odd/even pairing, head-to-head, centre 4–6 mm space, gripper 0.5" / 10 mm, G|P on the long side, sample sheet sizes, next-forma numbering, pin-binding 40-page example (kept in 8.5).
- Each picture gets a short caption: "Front Side, Forma-1 Plate", "Back Side, Forma-1 Plate", "After folding".
- Old 8.3/8.4 figure placeholders and tables replaced; 8.5 onward untouched.

## 5. Delivery in steps (cold brain)
- Step 1 (this round): naming box, 16 sample pages, layouts 1 and 3 (8 page B2B, 8+8 Juri) with front/back/after-fold. You check.
- Step 2: layouts 2 and 4 (4+4 Juri, 16 page B2B).
- Step 3: folding steps + next-forma picture, final text polish.

## Technical details
- Pictures drawn by a Python/SVG script (like the bag/envelope ones), page positions taken from the uploaded pages and cross-checked against the app's forma map in src/lib/magazine/forma.ts / imposition.ts; each image checked by opening it before placement.
- Images uploaded as assets into src/assets/book/forma_*; fig entries added in src/lib/book/content.ts chapter 8.
- No AI product photos; no copying of the uploaded images themselves.
