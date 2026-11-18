// English blocks for chapter 8 (same order and count as the Bangla chapter).
import type { Block } from "../content";
const blocks: Block[] = [
 {
  "t": "p",
  "x": "This is the most costly and most technical chapter in pre-press work. Arranging a simple business card or leaflet is very different from arranging signatures for a 200-page book. Here, even one page number in the wrong place can put the whole book in the wrong order. The signatures may be impossible to sew, and hundreds of reams of paper may become waste in a moment."
 },
 {
  "t": "h",
  "x": "8.1 What is a Signature and Why is it Needed?"
 },
 {
  "t": "p",
  "x": "A book is never printed by cutting separate leaves and printing them one at a time. Instead, 4, 8, 16 or 32 pages are printed together on both sides of a large sheet. The sheet is then folded in a set way to make a section or bundle of the book. In printing, this folded bundle is called a \"Signature\"."
 },
 {
  "t": "p",
  "x": "Steps for making a Forma (signature):"
 },
 {
  "t": "flow",
  "items": [
   "Print 1 full sheet",
   "Fold 3 or 4 times",
   "Make 1 Forma (signature)",
   "Sew / glue the signatures together",
   "Cut and glue on the cover",
   "A complete book"
  ],
  "vertical": true
 },
 {
  "t": "h",
  "x": "Why is the Page Count of a Forma (signature) Always a Multiple of 4?"
 },
 {
  "t": "p",
  "x": "A single leaf has two sides—1 page on the front and 1 page on the back—and folding any sheet once makes 2 leaves or 4 pages. So the total page count of a book or signature is usually a multiple of 4. For example: 4, 8, 12, 16, 20, 24, 32."
 },
 {
  "t": "h",
  "x": "8.2 The 3 Main Binding Methods and Their Signature Layouts"
 },
 {
  "t": "p",
  "x": "The way signatures are arranged changes completely depending on how the book will be bound."
 },
 {
  "t": "table",
  "rows": [
   [
    "Method",
    "How it works",
    "Uses"
   ],
   [
    "1. Saddle Stitching",
    "The signatures fit inside one another. These are Nested Signatures. This means signature 2 goes inside signature 1, and signature 3 goes inside signature 2. Then two wire staples are placed through the centre fold to bind them.",
    "Thin magazines, annual reports, school notebooks, cash receipt books; books with 4 to 48 pages, or up to 64 pages at most."
   ],
   [
    "2. Perfect Glue Binding",
    "The signatures do not fit inside one another. Each signature is folded separately and placed on top of the next in a pile. These are Stacked Signatures.",
    "Thick books with 200–500 pages, novels, textbooks, diaries."
   ],
   [
    "3. Section Sewing",
    "The signatures are placed on top of one another and sewn firmly with thread. Glue and a cover are then added to the spine.",
    "Diaries and expensive encyclopedias."
   ]
  ]
 },
 {
  "t": "note",
  "title": "The Biggest Risk in Saddle Stitching: Page Creep",
  "x": "Because paper has thickness, pressure at the fold gradually pushes the inner signatures outwards. When the book is cut, the inner leaves become smaller. So saddle stitching needs a little more space at the inner margin of the pages."
 },
 {
  "t": "note",
  "title": "The Margin for Spine Milling in Glue Binding",
  "x": "To help glue hold on the book's spine, a special blade cuts away 2 to 3 mm from the spine edge of the signatures, exposing the paper fibres. This is called Milling. So extra space is needed at the inner edge, or Gutter, of the signatures. Following the instructions in the original text, about 3 mm of extra space is allowed here."
 },
 {
  "t": "h",
  "x": "8.3 First, Let's Explain the Names: Back to Back / Sheetwise versus Juri (Work and Turn) (Local and International)"
 },
 {
  "t": "p",
  "x": "Printers and clients in different countries use different names for the same work. A misunderstanding can lead to errors with both plates and paper, so check the names at the start."
 },
 {
  "t": "table",
  "rows": [
   [
    "What happens",
    "Name used in our press",
    "International name"
   ],
   [
    "The front is on one plate, and the back is on a separate plate; the sheet is turned over, and the back is printed with the other plate",
    "Back to Back / Sheetwise",
    "Sheetwise"
   ],
   [
    "The front and back are side by side on the same plate; the sheet is turned over from side to side and printed again with the same plate, then cut in the middle",
    "Juri (Work and Turn) / Work and Turn",
    "Work and Turn"
   ],
   [
    "Same plate, but the sheet is flipped top to bottom (the gripper edge changes)",
    "2-gripper",
    "Work and Tumble"
   ]
  ]
 },
 {
  "t": "note",
  "title": "Remember",
  "x": "When an overseas client says \"Work and Turn\", our press calls it Juri (Work and Turn), not Sheetwise. When they say \"Sheetwise\", they mean what we call Sheetwise."
 },
 {
  "t": "h",
  "x": "8.4 Learn Forma (signature) Layouts with 16 Sample Pages"
 },
 {
  "t": "p",
  "x": "All pictures in this chapter use the same 16 sample pages to make learning easy—each page has its own colour and a large label: \"Page 1\", \"Page 2\"... . The red arrow (HEAD) shows the direction of the top of the page. This helps you see where the same \"Page 5\" goes in each layout."
 },
 {
  "t": "li",
  "x": "In a Forma (signature) layout, the tops of the pages must always face inward, Head to Head. Otherwise, the text will be upside down after folding."
 },
 {
  "t": "li",
  "x": "In Sheetwise printing, each odd page has the next even page directly behind it: 2 behind 1, 4 behind 3, 6 behind 5."
 },
 {
  "t": "li",
  "x": "The sheet is flipped left to right. So the page order in each row on the back plate is reversed like a mirror image, but the top and bottom stay the same."
 },
 {
  "t": "li",
  "x": "Leave at least 0.5 inches (12.7 mm) for the gripper on each CTP plate; put the GP mark along the long side of the paper and the colour marks at the bottom."
 },
 {
  "t": "h",
  "x": "a. 8-page Sheetwise (4 pages on the front + 4 pages on the back)"
 },
 {
  "t": "p",
  "x": "For notebooks, diaries, or books, use a 17.50 x 22.75 inch design area on 18 x 23 inch paper to make the CTP plate ready. On the front plate, put Page 5, 4 at the top (upside down) and Page 8, 1 at the bottom. After flipping the sheet left to right, the back plate has Page 3, 6 at the top and Page 2, 7 at the bottom. Try to leave a gap of 4 to 6 mm at the centre fold, because this is where the pages are folded and bound with thread or glue."
 },
 {
  "t": "p",
  "x": "Tips for staple binding or notebook layouts: Always set up the cover on a separate sheet with a separate plate. In the file, place the Front Page and Back Page of each inner Forma (signature) side by side as a pair. This makes it easy to check the page order before making the plates. For notebooks, putting the inner ruled pages on one sheet and the cover/calendar pages on another saves both paper and plates."
 },
 {
  "t": "fig",
  "x": "8-page Sheetwise — Front Side, Forma-1 (signature) Plate",
  "img": "forma_8bb_front",
  "h": 125
 },
 {
  "t": "fig",
  "x": "8-page Sheetwise — Back Side, Forma-1 (signature) Plate: Page 2 behind Page 1, Page 3 behind Page 4",
  "img": "forma_8bb_back",
  "h": 125
 },
 {
  "t": "fig",
  "x": "After printing both sides and folding, you get an 8-page Forma (signature): Page 1 to Page 8 in the correct order",
  "img": "forma_8_folded",
  "h": 45
 },
 {
  "t": "p",
  "x": "Next Forma (signature): Start with Page 9. In the same plate layout, replace 1 with 9, 2 with 10, 3 with 11 ... 8 with 16. If needed, fold a piece of paper in half 2 times, write the page numbers, and check the order."
 },
 {
  "t": "h",
  "x": "b. 8 + 8 = 16-page Sheetwise (8 pages on the front + 8 pages on the back)"
 },
 {
  "t": "p",
  "x": "For a book with small pages, 8 pages fit on each side of the same 18 x 23 inch paper. On the front plate, put Page 5, 12, 9, 8 at the top (upside down), and Page 4, 13, 16, 1 at the bottom. On the back plate, put Page 7, 10, 11, 6 at the top, and Page 2, 15, 14, 3 at the bottom. Facing page numbers always add up to 17 (total pages + 1): 1 + 16, 4 + 13, 5 + 12, 8 + 9."
 },
 {
  "t": "fig",
  "x": "8 + 8 = 16 pages — Front Side, Forma-1 (signature) Plate",
  "img": "forma_16bb_front",
  "h": 125
 },
 {
  "t": "fig",
  "x": "8 + 8 = 16 pages — Back Side, Forma-1 (signature) Plate",
  "img": "forma_16bb_back",
  "h": 125
 },
 {
  "t": "fig",
  "x": "After printing both sides and folding, you get a 16-page Forma (signature): Page 1 to Page 16 in the correct order",
  "img": "forma_16_folded",
  "h": 30
 },
 {
  "t": "p",
  "x": "Next Forma (signature): Start with Page 17—replace 1 with 17, 2 with 18 ... 16 with 32. You can fold a piece of paper in half 3 times, write the page numbers, and check the order."
 },
 {
  "t": "h",
  "x": "c. 32-page Forma (signature): 16+16 Sheetwise on a 23 x 36 sheet (separate front and back plates)"
 },
 {
  "t": "note",
  "title": "Be careful with names",
  "x": "This job needs one plate for the front and a separate plate for the back. Any two-plate job is Sheetwise, so it must not be called Juri (Work and Turn). It is Juri only when both sides sit on one plate; see part d below."
 },
 {
  "t": "p",
  "x": "Each side of a 23 x 36 inch offset sheet holds 16 pages, giving 32 pages in total. One sheet gives one complete 32-page Forma (signature), or two 16-page Forma (signatures). The numbers of two pages paired one above the other in the same column always add up to 33 (total pages + 1): 12+21, 5+28, 32+1, 16+17."
 },
 {
  "t": "fig",
  "x": "32 pages — Front Plate",
  "img": "forma_32_front_v2",
  "h": 125
 },
 {
  "t": "fig",
  "x": "32 pages — Back Plate: The page order in each row is reversed like a mirror image because the sheet is flipped left to right",
  "img": "forma_32_back_v2",
  "h": 125
 },
 {
  "t": "table",
  "rows": [
   [
    "Front page",
    "Page directly behind it"
   ],
   [
    "1",
    "2"
   ],
   [
    "4",
    "3"
   ],
   [
    "5",
    "6"
   ],
   [
    "8",
    "7"
   ],
   [
    "9",
    "10"
   ],
   [
    "12",
    "11"
   ],
   [
    "13",
    "14"
   ],
   [
    "16",
    "15"
   ],
   [
    "17",
    "18"
   ],
   [
    "20",
    "19"
   ],
   [
    "21",
    "22"
   ],
   [
    "24",
    "23"
   ],
   [
    "25",
    "26"
   ],
   [
    "28",
    "27"
   ],
   [
    "29",
    "30"
   ],
   [
    "32",
    "31"
   ]
  ]
 },
 {
  "t": "li",
  "x": "Rule: The back of an odd page is the next even page (1→2). The back of an even page is the previous odd page (4→3)."
 },
 {
  "t": "li",
  "x": "To make the back plate, reverse each row on the front from left to right. Then replace each number with its back-page number. For example, the bottom row on the front is 13, 4, 1, 16 → reverse it to 16, 1, 4, 13 → the back becomes 15, 2, 3, 14."
 },
 {
  "t": "li",
  "x": "At the top, leave a Gripper space of 0.5\". At the bottom, place 4 CMYK boxes and G|P. Put crop marks at the corners—in the same positions on both plates."
 },
 {
  "t": "fig",
  "x": "After printing both sides and folding: Page 1 to Page 32 in the correct order",
  "img": "forma_32_folded",
  "h": 40
 },
 {
  "t": "p",
  "x": "Folding: You can cut along the blue line in the middle to make two 16-page blocks—one with pages 1–8 and 25–32, the other with 9–24. Fold each block 3 times, then put the second block inside the first. The folding direction may change with the machine and the press. Before sending the plates for printing, fold a blank sheet, write the page numbers on it, and check the order."
 },
 {
 "t": "h",
 "x": "d. 8 + 8 = 16-page Juri (Work and Turn) on a 23 x 36 sheet (one plate)"
},
 {
 "t": "p",
 "x": "If you need a 16-page Forma (signature) with the same page size as the 32-page one above, you can use one plate instead of two. The left half of the plate holds the 8 front pages and the right half holds the 8 back pages. Print one side, turn the sheet left to right (keep the same gripper edge), and print again on the same plate. Cut along the blue line in the middle and one sheet gives 2 copies of the 16-page Forma."
},
 {
 "t": "fig",
 "x": "8 + 8 = 16-page Juri (Work and Turn) — one plate: 8 front pages on the left, 8 back pages on the right, cut in the middle",
 "img": "forma_16_juri",
 "h": 125
},
 {
 "t": "table",
 "rows": [
  [
   "Front page",
   "Page directly behind it"
  ],
  [
   "1",
   "2"
  ],
  [
   "3",
   "4"
  ],
  [
   "5",
   "6"
  ],
  [
   "7",
   "8"
  ],
  [
   "9",
   "10"
  ],
  [
   "11",
   "12"
  ],
  [
   "13",
   "14"
  ],
  [
   "15",
   "16"
  ]
 ]
},
 {
 "t": "li",
 "x": "How to check: the sheet turns left to right, so in the same row the 1st box from the left backs onto the 1st box from the right. Top row 2, 9, 10, 1 → page 1 is behind page 2, page 10 is behind page 9."
},
 {
 "t": "li",
 "x": "Half the plates: Sheetwise needs 4 + 4 = 8 plates, Juri needs only 4 (C, M, Y, K). The paper goes through the press twice, but each sheet gives 2 copies, so you need half as many sheets as copies."
},
 {
 "t": "li",
 "x": "Careful: square-cut the paper on the guillotine before printing, and use the same gripper edge for both prints; otherwise front and back pages will not line up."
},
 {
 "t": "p",
 "x": "Folding: after cutting, fold each half (18 x 23) in half twice along the long side, then once across. Pages 1 to 16 come in the right order. The folding direction can change with the machine, so fold a blank sheet, write the numbers and check before sending the plate."
},
 {
  "t": "h",
  "x": "8.5 Important page-order calculations for saddle stitch binding (such as a 40-page notebook / book)"
 },
 {
  "t": "p",
  "x": "In Saddle Stitch binding, all sheets are folded and placed one inside another. Then 2 wire staples are added at the centre fold. Notebooks, small magazines, catalogues, and menu books are all made this way. Here, each Forma (signature) goes inside another, not next to it. So the rules for page order are different."
 },
 {
  "t": "fig",
  "x": "40-page notebook: 10 sheets placed one inside another, with staples in the middle",
  "img": "pin_nested_v2",
  "h": 165
 },
 {
  "t": "fig",
  "x": "When you open the bound notebook, the pages start at 1 and end at 40. On the flat sheet, 40 and 1 are side by side because the outer sheet wraps around the whole notebook.",
  "img": "pin_read_order",
  "h": 110
 },
 {
  "t": "h",
  "x": "8.5.1 Golden rule: Sum = total pages + 1"
 },
 {
  "t": "p",
  "x": "The two pages placed side by side on one side of a sheet always add up to (total pages + 1). For a 40-page book, the sum is 41: 40+1, 2+39, 38+3 … 20+21. Before sending the plates for printing, add up each pair. If the sum is not 41, there is an error."
 },
 {
  "t": "li",
  "x": "1. The page count must always divide evenly by 4 (4, 8, 12 … 40). This is because one sheet has 2 pages on the front + 2 on the back = 4 pages."
 },
 {
  "t": "li",
  "x": "2. 40 pages ÷ 4 = 10 sheets. If the cover uses separate paper, do not include it in this calculation."
 },
 {
  "t": "li",
  "x": "3. If there are 38 or 42 pages, increase the count to a multiple of 4 (40 or 44). Use the extra pages as blank pages, note pages, or advertising pages."
 },
 {
  "t": "li",
  "x": "4. On both the front and the back side, even numbers are on the left and odd numbers on the right."
 },
 {
  "t": "table",
  "rows": [
   [
    "Sheet",
    "Front side (left | right)",
    "Back side (left | right)"
   ],
   [
    "Sheet 1 (outermost)",
    "40 | 1",
    "2 | 39"
   ],
   [
    "Sheet 2",
    "38 | 3",
    "4 | 37"
   ],
   [
    "Sheet 3",
    "36 | 5",
    "6 | 35"
   ],
   [
    "Sheet 4",
    "34 | 7",
    "8 | 33"
   ],
   [
    "Sheet 5",
    "32 | 9",
    "10 | 31"
   ],
   [
    "Sheet 6",
    "30 | 11",
    "12 | 29"
   ],
   [
    "Sheet 7",
    "28 | 13",
    "14 | 27"
   ],
   [
    "Sheet 8",
    "26 | 15",
    "16 | 25"
   ],
   [
    "Sheet 9",
    "24 | 17",
    "18 | 23"
   ],
   [
    "Sheet 10 (right in the middle)",
    "22 | 19",
    "20 | 21"
   ]
  ]
 },
 {
  "t": "p",
  "x": "Quick way to remember: The numbers on the left go down by 2 (40, 38, 36 …), and the numbers on the right go up by 2 (1, 3, 5 …)."
 },
 {
  "t": "fig",
  "x": "1st sheet of a 40-page book — front side: page 40 | page 1 (19 x 13 sheet, GTO (13 × 19 in))",
  "img": "pin_sheet1_front",
  "h": 120
 },
 {
  "t": "fig",
  "x": "1st sheet of a 40-page book — back side: page 2 | page 39",
  "img": "pin_sheet1_back",
  "h": 120
 },
 {
  "t": "fig",
  "x": "Middle pages: page 20 | page 21 — this is where the staples go",
  "img": "pin_centre",
  "h": 100
 },
 {
  "t": "h",
  "x": "8.5.2 Small notebooks using Juri (Work and Turn) (4+4 = 8 pages, Work and Turn)"
 },
 {
  "t": "p",
  "x": "A small 8-page book or notebook needs two sheets. All 8 pages can fit on one plate: put both sides of sheet 1 in the bottom row (8|1 and 2|7), and both sides of sheet 2 upside down in the top row (6|3 and 4|5). Print one side, turn the sheet over from left to right, and print again with the same plate. Then cut it. The job uses one plate, and one sheet gives 2 copies."
 },
 {
  "t": "fig",
  "x": "8-page stapled book — 4+4 Juri (Work and Turn) plate (23 x 18 sheet)",
  "img": "pin_juri8",
  "h": 125
 },
 {
  "t": "h",
  "x": "8.5.3 Creep: Inner pages stick out in thick booklets"
 },
 {
  "t": "p",
  "x": "With more than 50-60 pages, folding pushes the middle pages slightly beyond the outer pages. When trimmed, text or page numbers on the middle pages may be cut off."
 },
 {
  "t": "fig",
  "x": "Creep: Inner sheets stick out and get cut at the cutting line",
  "img": "pin_creep",
  "h": 100
 },
 {
  "t": "li",
  "x": "1. Rough calculation: creep ≈ number of sheets × paper thickness. 10 sheets of 80 gram paper (about 0.1 mm) = about 1 mm."
 },
 {
  "t": "li",
  "x": "2. Move the text on the middle pages toward the spine by that amount (outer pages 0, middle pages the full amount)."
 },
 {
  "t": "li",
  "x": "3. Keep text at least 6 mm inside the cutting edge on all pages."
 },
 {
  "t": "note",
  "title": "Warning",
  "x": "These figures are rough estimates. The safest way is to fold a dummy using the actual paper and measure it."
 },
 {
  "t": "h",
  "x": "8.5.4 Cover Output Setup"
 },
 {
  "t": "p",
  "x": "Even if the inner pages are correct, a wrong cover can ruin the book. Printing presses commonly use three cover setups. These rules apply to all of them:"
 },
 {
  "t": "li",
  "x": "1. For 22 x 14 inch paper, keep the design area at 21.75 x 13.5 inch — allow 0.5 inch at the top for the gripper and 3 mm bleed on all sides."
 },
 {
  "t": "li",
  "x": "2. Place the front cover on the right (Bangla/English books that open from the left)."
 },
 {
  "t": "li",
  "x": "3. Put a creasing line at the middle fold — do not cut here, only make a crease."
 },
 {
  "t": "li",
  "x": "4. Put the G|P mark on the long side of the paper, with 4 colour marks (C M Y K) at the bottom."
 },
 {
  "t": "fig",
  "x": "1. Stapled book cover printed on one side: no spine, only a creasing line in the middle",
  "img": "pin_cover_pin",
  "h": 95
 },
 {
  "t": "p",
  "x": "A stapled book needs no spine in the middle because staples hold the pages together at the fold. Place the back cover on the left and the front cover on the right."
 },
 {
  "t": "fig",
  "x": "2. Cover printed on one side, with a spine in the middle — two creasing lines, one on each side",
  "img": "pin_cover_spine",
  "h": 95
 },
 {
  "t": "p",
  "x": "Glue-bound or sewn books need a spine in the middle. Rough calculation: page count × GSM ÷ 2000 = mm. For example, 64 pages × 120 GSM ÷ 2000 = 3.84 mm; add 1-2 mm. However, the most accurate way is to fold the actual paper and measure it with a ruler. See section 8.7 for detailed calculations."
 },
 {
  "t": "fig",
  "x": "3. Cover printed on both sides — Juri (Work and Turn): 2 covers on one plate, turn over and print, then cut in the middle",
  "img": "pin_cover_juri",
  "h": 100
 },
 {
  "t": "p",
  "x": "If the inside of the cover is also printed, place 2 covers side by side on one plate. Print one side, then turn the sheet over from left to right and print again with the same plate — this places the inside cover directly behind the outside cover. Then cut down the middle to make 2 covers. First, fold a sheet of paper to check which page goes behind which."
 },
 {
  "t": "h",
  "x": "8.5.5 Checklist Before Making the Plate"
 },
 {
  "t": "li",
  "x": "1. Can the page count be divided by 4 with no remainder?"
 },
 {
  "t": "li",
  "x": "2. Does each pair add up to = total pages + 1?"
 },
 {
  "t": "li",
  "x": "3. Are the middle pages (such as 20|21) correct?"
 },
 {
  "t": "li",
  "x": "4. Have you allowed for creep in thick booklets?"
 },
 {
  "t": "li",
  "x": "5. Are the 0.5 inch gripper space, 3 mm bleed, and creasing lines correct?"
 },
 {
  "t": "li",
  "x": "6. Have you folded a paper dummy and checked it?"
 },
 {
  "t": "h",
  "x": "8.6 The Folding Dummy Rule"
 },
 {
  "t": "p",
  "x": "Before making a CTP plate from the computer layout, experienced press workers follow an unwritten rule:"
 },
 {
  "t": "quote",
  "x": "Before making the plate, take a sheet of white paper, fold it 4 times, and write the page numbers by hand. Then unfold it and compare it with the computer layout."
 },
 {
  "t": "p",
  "x": "This 1 minute white-paper dummy can save you from a mistake costing a hundred thousand Tk and protect the press's reputation, worth millions of Tk."
 }
 ,{"t": "fig", "x": "8-page dummy — fold in half 2 times, write page numbers inside, then unfold to see the Side A and Side B layout", "img": "folding_dummy_8", "h": 150},
 {"t": "fig", "x": "16-page folding dummy — unfolding to check page numbers, and the open forma layout (Side A / Side B)", "img": "folding_dummy_16", "h": 150},
 {"t": "p", "x": "Fold a sheet into 8 or 16 parts and write the page numbers inside. When you unfold it, you can see where each page sits and which way it faces — this is the layout. This is called a dummy. Make a dummy before starting the job, so the page order is never wrong and the work is easier."}
];
export default blocks;
