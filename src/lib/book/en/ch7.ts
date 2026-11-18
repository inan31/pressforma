// English blocks for chapter 7 (same order and count as the Bangla chapter).
import type { Block } from "../content";
const blocks: Block[] = [
 {
  "t": "p",
  "x": "Many designers make all brochure panels the same size, as they would on a normal sheet. But on the press floor, when paper enters the metal rollers of an automatic folding machine, its caliper matters."
 },
 {
  "t": "p",
  "x": "If the inner panel is not made smaller in the right way, the brochure buckles during folding, the corners bend, and the inner panel sticks out after cutting."
 },
 {
  "t": "fig",
  "x": "Leaflet fold types: Bi-fold (1 fold, 2 panels), Tri-fold (2 folds, 3 panels, folded inward) and Z-fold (2 folds, zigzag)",
  "img": "leaflet_fold_types",
  "h": 150
 },
 {
  "t": "h",
  "x": "7.1 Bi-fold Cards or Booklets (4-page Setup)"
 },
 {
  "t": "note",
  "x": "For plate layouts for folded leaflets and cards (front and back, Juri (Work and Turn), 2 grippers), see the last part of Chapter 5. Here we explain fold sizes and rules."
 },
 {
  "t": "p",
  "x": "A bi-fold is a 4-page folder made by folding a sheet once, exactly in the middle. Examples include greeting cards, invitation cards, menu cards or simple company profiles."
 },
 {
  "t": "fig",
  "x": "Flat spread of a bi-fold card — outside: Page 4 | Page 1, inside: Page 2 | Page 3, crease line in the middle",
  "img": "bifold_spread",
  "h": 110
 },
 {
  "t": "h",
  "x": "1. Page Layout and Pairing Rules"
 },
 {
  "t": "table",
  "rows": [
   [
    "Part",
    "Layout"
   ],
   [
    "Outer Spread",
    "When the sheet is opened flat, page 4 (back cover) is on the left and page 1 (front cover) is on the right."
   ],
   [
    "Inner Spread",
    "On the other side of the sheet, page 2 is on the left and page 3 is on the right."
   ],
   [
    "Middle Creasing Line",
    "This is not a cutting line. It only marks where the die-cutting machine will make a crease for folding. So any background design can run across the crease line without a break."
   ]
  ]
 },
 {
  "t": "h",
  "x": "2. Head-to-Head and Gripper Checks"
 },
 {
  "t": "p",
  "x": "If a bi-fold card is arranged for Juri (Work and Turn), the two sets sit side by side or one above the other."
 },
 {
  "t": "note",
  "title": "Warning",
  "x": "Make sure—the top edges of the outer and inner spreads always face each other and stay parallel."
 },
 {
  "t": "h",
  "x": "7.2 Tri-fold Brochures (6 Pages): Roll Fold vs. Z-Fold"
 },
 {
  "t": "p",
  "x": "A tri-fold is made by folding a sheet in two places to create 6 panels or pages. Two main types of tri-fold are commonly used."
 },
 {
  "t": "table",
  "rows": [
   [
    "Type",
    "How It Folds"
   ],
   [
    "1. Roll Fold / C-Fold / Letter Fold",
    "One panel folds inside another panel."
   ],
   [
    "2. Z-Fold / Accordion Fold",
    "The sheet folds back and forth in a zigzag, like an accordion."
   ]
  ]
 },
 {
  "t": "h",
  "x": "3. The Most Important Prepress Rule for Roll Folds: \"Make the Inner Panel Smaller\""
 },
 {
  "t": "p",
  "x": "Suppose you want to make a roll-fold tri-fold from an A-4 sheet (length 11.69 inches or 297 mm). Many people simply divide 297 mm by 3 and make each panel 99 mm wide."
 },
 {
  "t": "p",
  "x": "Actual result: After printing, when the sheet enters the folding machine, panel 3 hits the other panel as it folds inside. The paper wrinkles inside the fold, and the brochure will not lie flat."
 },
 {
  "t": "note",
  "title": "The Short Flap Rule",
  "x": "The Flap Panel, which folds inside all the other panels, must be at least 2 to 3 mm shorter than the main panel size."
 },
 {
  "t": "table",
  "rows": [
   [
    "Side",
    "Left Panel",
    "Middle Panel",
    "Right Panel",
    "Total"
   ],
   [
    "Outer Spread",
    "97 mm (folds inside)",
    "100 mm (Back Cover)",
    "100 mm (Front Cover)",
    "297 mm"
   ],
   [
    "Inner Spread",
    "100 mm (Inner Page 2)",
    "100 mm (Inner Page 3)",
    "97 mm (Inner Page 4 - Panel That Folds Inside)",
    "297 mm"
   ]
  ]
 },
 {
  "t": "note",
  "title": "Remember",
  "x": "On the reverse side, the smaller inner panel will be on the right!"
 },
 {
  "t": "h",
  "x": "4. Size Rules for Z-Fold"
 },
 {
  "t": "p",
  "x": "In a Z-Fold, no panel folds inside another panel. Instead, the panels fold back and forth like a zipper. So all 3 panels can be exactly the same size. Example: 99 mm + 99 mm + 99 mm. No panel needs to be smaller."
 },
 {
  "x": "7.3a 4-Fold Brochure (8 Panels): Fold Setup",
  "t": "h"
 },
 {
  "x": "A tri-fold has 3 panels on each side. When there is more information—such as rules for hospitals, banks, or government offices—a long sheet is folded at 3 points. This makes 4 panels on each side, for a total of 8 panels. This is called a 4-Panel or 4-Fold Brochure.",
  "t": "p"
 },
 {
  "rows": [
   [
    "Type",
    "How It Folds",
    "Best Use"
   ],
   [
    "Roll Fold",
    "One panel rolls inside another panel",
    "Information to read step by step, like a story"
   ],
   [
    "Accordion / Z",
    "Zigzag folds like an accordion",
    "Maps, menus, timelines"
   ],
   [
    "Double Gate",
    "The panels on both sides meet in the middle like doors",
    "Large pictures or product launches"
   ]
  ],
  "t": "table"
 },
 {
  "x": "Example: Open size 20.5 × 8.5 inch. 20.5 ÷ 4 = about 5.125 inch. But for a roll fold, the innermost panel must be 1–2 mm (about 0.04–0.08 inch) smaller. Otherwise, the folded paper will bulge or its edge will stick out. So the inner panel ≈ 5.06 inch, and the other three panels ≈ 5.15 inch.",
  "t": "p"
 },
 {
  "x": "4-Fold Brochure: Front and back sides shown side by side — red dashed lines mark the folds, and the inner panel is slightly smaller",
  "img": "fourfold_brochure",
  "h": 120,
  "t": "fig"
 },
 {
  "x": "1. Before making the plates, cut and fold a sheet of plain paper. Write the page number on each panel in pencil. Then open it to see where each page goes.",
  "t": "li"
 },
 {
  "x": "2. Do not place text, tables, or pictures of faces directly on a fold line—keep them at least 4–5 mm away.",
  "t": "li"
 },
 {
  "x": "3. To print both sides, use two sets of plates (Back to Back / Sheetwise), or place both sides next to each other on a large sheet using one set of plates for Juri (Work and Turn). Choose the lower-cost method based on the quantity.",
  "t": "li"
 },
 {
  "x": "4. For paper above 170 GSM, crease each fold line first.",
  "t": "li"
 },
 {
  "t": "h",
  "x": "7.3 Folding Machine Creasing Allowance (Paper Weight & Scoring)"
 },
 {
  "t": "p",
  "x": "Heavy paper cannot be folded directly in a standard folding machine."
 },
 {
  "t": "table",
  "rows": [
   [
    "Paper GSM",
    "Rule"
   ],
   [
    "Below 170 GSM",
    "The paper can be folded directly by the machine's rollers."
   ],
   [
    "200 GSM or more (Art Card/Board)",
    "If the paper is folded directly, the ink and lamination can crack along the fold, leaving white marks."
   ]
  ]
 },
 {
  "t": "note",
  "title": "Required rule",
  "x": "For any brochure heavier than 170 GSM, make a Scoring / Crease line with a die on a die machine or creasing machine before folding. Then fold it neatly by hand or with a folding machine."
 },
 {
  "t": "h",
  "x": "7.4 Leaflet and Brochure Folding"
 },
 {
  "t": "li",
  "x": "1. What is leaflet folding, and why must designers know about it?"
 },
 {
  "t": "p",
  "x": "After printing, a leaflet or brochure is folded into equal panels before it reaches the customer—2-fold, 3-fold (Roll or Z-fold), or a fold like a menu card. During design, you must decide which panel will be at the front and which will be inside."
 },
 {
  "t": "note",
  "title": "Checks for pre-press staff and designers",
  "x": "If you design without knowing the folding direction, the cover panel may end up inside, text may fall on a fold, or text may turn upside down. For a Roll fold, make the panel that folds inside 2-3 mm shorter, and do not put any small text on the fold line."
 },
 {
  "t": "h",
  "x": "2. Rotary Creasing Machine"
 },
 {
  "t": "p",
  "x": "Before folding a leaflet, brochure, menu card, or folding card, a rotary creasing machine makes a narrow Crease along the fold line. The machine has two round wheels, a Male and Female Wheel, one above the other. As paper passes between them, pressure makes a groove at the set position. With the guides set, thousands of sheets can be creased quickly at the same position. Some machines can also use a perforation wheel at the same time."
 },
 {"t": "fig", "x": "Rotary creasing machine — adding fold lines to leaflets and brochures", "img": "img35", "h": 110},
 {
  "t": "li",
  "x": "Why it is needed: If art card heavier than 170 GSM or laminated paper is folded without creasing, the ink and paper can crack along the fold, leaving a white line. A crease makes the fold straight, clean, and strong."
 },
 {
  "t": "li",
  "x": "Folding after creasing: Small jobs are folded by hand. For larger quantities, a small table-top leaflet folder can quickly make 2-fold and 3-fold (Roll/Z-fold) leaflets."
 },
 {
  "t": "note",
  "title": "It can also be done by hand",
  "x": "You can also do this by hand if there is no machine: Place a steel ruler along the fold line. Press and draw a blunt tool or bone folder along it to make a crease, then fold along the crease. Many print shops use this method for small jobs, samples, or wedding cards. (See Chapter 8 for the rules for folding a book Forma (signature).)"
 },
 {
  "t": "h",
  "x": "3. Traditional Hand Folding and the Bone Folder Tool"
 },
 {
  "t": "p",
  "x": "Hand folding is still highly valued for small jobs, special diary Forma (signatures), and high-value work on art paper."
 },
 {
  "t": "h",
  "x": "A special tool for skilled workers—the Bone Tool"
 },
 {
  "t": "p",
  "x": "Skilled binders never rub a paper fold with their hands or fingernails. Fingernails leave marks on art paper, and sweat from hands damages the ink. They use a smooth, blunt, flat stick, 5-6 inches long, made from buffalo bone, hard plastic, or Teflon. This is called a bone folder."
 },
 {
  "t": "li",
  "x": "3 rules for hand folding: 1. Matching registration marks: Workers do not look at the paper corners. They look at the folding marks shaped like plus signs (+) at the two ends of the printed sheet. They hold the sheet up to the light and match the marks at both ends exactly before making the first fold."
 },
 {
  "t": "li",
  "x": "2. Rubbing from the middle outwards: First, they press gently in the middle. Then they draw the bone tool from the middle to the right and from the middle to the left. This pushes the air out smoothly from between the layers of paper."
 },
 {
  "t": "li",
  "x": "3. Preventing trapped air: When making the second and third folds of a 16-page Forma (signature), trapped air can cause a Creasing Wrinkle at the corners. Skilled workers let the air out to make a perfectly flat Forma (signature)."
 },
 {
  "t": "h",
  "x": "4. A Technical Check for Folding: \"Grain Direction\""
 },
 {
  "t": "li",
  "x": "Golden rule: If the paper is folded With the Grain, the fold is smooth and sharp."
 },
 {
  "t": "note",
  "title": "The opposite result",
  "x": "If the paper is folded Cross-grain by mistake, it cracks along the fold line. The cover cracks and turns white, and the Forma (signature) stays puffy. A gluing machine cannot easily make it flat."
 }
];
export default blocks;
