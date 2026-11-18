// English blocks for chapter 4 (same order and count as the Bangla chapter).
import type { Block } from "../content";
const blocks: Block[] = [
 {
  "t": "fig",
  "x": "The offset printing machine family — large 4-color, 2-color, single-color GTO (13 × 19 in) and small machines",
  "img": "offset_machines_lineup",
  "h": 120
 },
 {
  "t": "note",
  "title": "The strict rule of the press",
  "x": "No matter how good your design looks, the press cannot print it if it goes even 1 millimeter beyond the paper and plate sizes the machine can take. So designers and prepress operators must know the internal working sizes of machines from each major brand very well."
 },
 {
  "t": "h",
  "x": "What will we learn in this chapter?"
 },
 {
  "t": "p",
  "x": "After a design reaches the press, how is the plate fitted to the machine? How do the rollers work? How do we balance ink and water? What are the practical rules for running 1-color, 2-color and 4-color machines? How do we align the colors and do make-ready work to prepare the press? In this chapter, we will learn all this in a simple, practical way."
 },
 {
  "t": "h",
  "x": "4.1 How does an offset machine work? (The magic of 3 main rollers)"
 },
 {
  "t": "p",
  "x": "The basic rule of offset printing is this—the paper never takes ink directly from the plate. The image moves from the plate to the rubber blanket, then from the blanket to the paper. This whole process uses 3 rollers (cylinders):"
 },
 {
  "t": "table",
  "rows": [
   [
    "Cylinder",
    "What it is made of",
    "Job"
   ],
   [
    "1. Plate Cylinder",
    "An aluminum plate from CTP is held in place with strong clamps",
    "As the machine turns, the water rollers touch the plate first, followed by the ink rollers"
   ],
   [
    "2. Blanket Cylinder",
    "Covered with a strong but smooth rubber sheet called a blanket",
    "Picks up a reversed copy of the text or image from the plate"
   ],
   [
    "3. Impression Cylinder",
    "A smooth steel roller",
    "As the paper passes between the blanket and impression rollers, it presses the paper against the rubber from below. This transfers the ink image neatly onto the paper."
   ]
  ]
 },
 {
  "t": "flow",
  "items": [
   "Plate cylinder (original design)",
   "Blanket roller (picks up the image)",
   "Impression roller (presses the paper to print the image)"
  ]
 },
 {
  "t": "h",
  "x": "4.2 How paper enters the machine: feeder, lays and grippers"
 },
 {
  "t": "p",
  "x": "Paper does not line itself up inside the machine. The machine's precise feeder and iron teeth pull it in."
 },
 {
  "t": "fig",
  "x": "Paper travel direction and gripper-side pin position",
  "img": "imp_feed_direction",
  "h": 70
 },
 {
  "t": "li",
  "x": "Feeder Board & Suction: Small rubber suction cups sit above the paper stack. They use vacuum to lift one sheet at a time and place it on the feeder board. Small wheels and brushes on the board straighten the sheet and push it forward."
 },
 {
  "t": "li",
  "x": "Side Lay / Front Lay: Just before the sheet enters the cylinders, two metal pins stop its front edge (Front Lay). A pusher or puller at the side moves it slightly sideways to line it up (Side Lay). This makes every sheet stop in exactly the same position. No sheet can sit crooked or out of place—not even 1 mm to the left or right."
 },
 {
  "t": "li",
  "x": "Gripper: Strong iron teeth at the front of the impression cylinder are called grippers. When the sheet reaches the front, these teeth firmly grip 3 to 5 mm of its leading edge and pull it into the cylinder area."
 },
 {
  "t": "li",
  "x": "Gripper Margin or GP: No ink or roller can reach the area held by the iron teeth. So, for safety, leave at least half an inch (12.7 mm) completely blank along one edge of the sheet. Any text or important graphics in this area will be cut off and lost."
 },
 {
  "t": "note",
  "title": "A rule to remember",
  "x": "In an offset press, paper usually enters the machine with its longer edge first. So always leave the gripper margin along the long edge of the paper."
 },
 {
  "t": "note",
  "title": "Pin-side tips for designers",
  "x": "Keep the part of the design that needs more precise color alignment or has complex colors close to the pin side."
 },
 {
  "t": "h",
  "x": "4.3 Controlling ink balance with the ink fountain and Ink Keys"
 },
 {
  "t": "p",
  "x": "The iron tray on top of the machine where ink is added is called the Ink Duct or Fountain."
 },
 {
  "t": "fig",
  "x": "Ink keys numbered 1 to 16 below the ink duct (marked in red) — photo of an actual machine",
  "img": "img18",
  "h": 130
 },
 {
  "t": "li",
  "x": "Below the ink duct, many screw-like keys or bolts sit side by side. Depending on the machine size, they are usually numbered 1, 2, 3, 4..."
 },
 {
  "t": "li",
  "x": "Each key controls the amount of ink in one column or zone of the sheet. Loosening the screw lets out more ink in that area. Tightening it reduces the ink."
 },
 {
  "t": "h",
  "x": "A practical example of a gang run, with different jobs on one sheet"
 },
 {
  "t": "p",
  "x": "Suppose the right side of your sheet has a catalog cover with a dark, solid black background. On the left is a simple receipt or notepad with only two light lines of text. If you supply the same amount of ink across the whole machine, the solid area on the right will look pale grey. The text on the left will get too much ink, making it messy and ruining it."
 },
 {
  "t": "table",
  "rows": [
   [
    "Part of the sheet",
    "Job",
    "What the press operator does"
   ],
   [
    "Right side",
    "Catalog cover with a deep, solid black area",
    "Loosens the ink keys (such as numbers 12 to 16) a little to supply more ink"
   ],
   [
    "Left side",
    "Receipt or pad with two light lines",
    "Tightens the ink keys (numbers 1 to 5) to reduce the ink flow"
   ]
  ]
 },
 {
  "t": "p",
  "x": "This carefully balances the ink across one sheet. Areas that need more ink get more, and areas that need less get less."
 },
 {
  "t": "h",
  "x": "4.4 How oil and water work (why does ink stick only to the text?)"
 },
 {
  "t": "p",
  "x": "The main scientific principle of offset printing is this: oil and water do not mix."
 },
 {
  "t": "li",
  "x": "Offset printing uses Oil-based Ink."
 },
 {
  "t": "li",
  "x": "On the aluminum plate from the CTP machine, the text and image areas are Oleophilic / Ink-receptive. The blank white areas are Hydrophilic / Water-receptive."
 },
 {
  "t": "flow",
  "items": [
   "The water roller spreads water and dampening solution over the plate",
   "A thin film of water forms on the blank areas",
   "The ink roller rolls over the plate",
   "Ink sticks only to the dry text and image areas"
  ]
 },
 {
  "t": "note",
  "title": "Caution",
  "x": "If the chemical balance in the water is wrong or there is too much water, the ink becomes pale and does not dry. If there is too little water, ink also coats the blank white areas. This is called Scumming in the press."
 },
 {
  "t": "h",
  "x": "4.5 Practical printing steps: 1-color, two-color, and 4-color machines"
 },
 {
  "t": "p",
  "x": "The speed of the job and the control of color depend on how many color units the machine has."
 },
 {
  "t": "h",
  "x": "1. Practical steps for 4-color printing on a Single Color machine"
 },
 {
  "t": "p",
  "x": "In many countries, small print shops mostly use 1-color machines (such as Heidelberg GTO). For a 4-color job, the operator must print each color in a separate step:"
 },
 {
  "t": "flow",
  "items": [
   "Cyan (C)",
   "Wash-up",
   "Magenta (M)",
   "Wash-up",
   "Yellow (Y)",
   "Wash-up",
   "Black (K)"
  ]
 },
 {
  "t": "li",
  "x": "Step 1 (cyan / blue): First, the cyan (C) plate is pulled tight and fixed to the plate cylinder with clamps. Cyan or blue ink is put into the ink duct. All the paper for the order passes through once and comes out with only the blue print."
 },
 {
  "t": "fig",
  "x": "Single-color machine: Step 1 — printing cyan (C)",
  "img": "img22",
  "h": 105
 },
 {
  "t": "li",
  "x": "Wash-up: After printing the blue, the machine is stopped. The ink duct and all the rollers are then fully cleaned with petrol or a wash chemical, so no blue ink remains."
 },
 {
  "t": "li",
  "x": "Step 2 (magenta / red): Next, the magenta (M) plate is fitted and red ink is added. The sheets already printed in blue are put back on the feeder board and run through a second time. The blue and red now combine to make purple shades, and the image becomes partly clear."
 },
 {
  "t": "fig",
  "x": "Single-color machine: Step 2 — printing magenta (M)",
  "img": "img23",
  "h": 105
 },
 {
  "t": "li",
  "x": "Step 3 (yellow): After another wash-up, the yellow (Y) plate is fitted and yellow ink is added. The sheets pass through a third time. Skin tones and shades of all the natural colors now appear."
 },
 {
  "t": "fig",
  "x": "Single-color machine: Step 3 — printing yellow (Y)",
  "img": "img24",
  "h": 105
 },
 {
  "t": "li",
  "x": "Step 4 (black): Finally, after a wash-up, the black (K) plate is fitted. After the fourth pass with black ink, the text, shadows, and full image contrast appear. The printing is complete."
 },
 {
  "t": "fig",
  "x": "Single-color machine: Step 4 or final step — printing black (K), image complete",
  "img": "img25",
  "h": 105
 },
 {
  "t": "h",
  "x": "2. Working with a Two-Color / Bi-Color Machine"
 },
 {
  "t": "li",
  "x": "This machine has two printing units side by side. When a sheet passes through the machine once, it comes out printed in two colors."
 },
 {
  "t": "li",
  "x": "For 2-color work: For example, the inside pages of a book may need red and black ink. Put red ink in unit 1 and black ink in unit 2. Printing is finished in one pass. This saves a lot of time and money."
 },
 {
  "t": "li",
  "x": "For 4-color work: First, cyan and magenta (C + M) are printed together. Then the machine is washed, and the same sheets pass through again for yellow and black (Y + K). So the whole job takes only two passes instead of four."
 },
 {
  "t": "fig",
  "x": "Bi-color machine — two colors printed together in two units",
  "img": "img26",
  "h": 105
 },
 {
  "t": "fig",
  "x": "A bi-color machine finishes the job in the first and second passes",
  "img": "img28",
  "h": 105
 },
 {
  "t": "h",
  "x": "3. Benefits of a 4-Color / Multi-Color Machine"
 },
 {
  "t": "li",
  "x": "It has four separate units in a row (C - M - Y - K)."
 },
 {
  "t": "li",
  "x": "White paper enters at one end. Inside, grippers move the sheet from one unit to the next. All four colors are printed accurately in a moment, and the finished sheet comes out at the other end."
 },
 {
  "t": "li",
  "x": "There is no need to wash the rollers after each color. Registration is perfect, and large jobs can be printed quickly."
 },
 {
  "t": "table",
  "rows": [
   [
    "Machine",
    "Number of passes for 4-color work",
    "Wash-up"
   ],
   [
    "1-color",
    "4 passes",
    "After each color"
   ],
   [
    "Bi-color (2-color)",
    "2 passes (C+M, then Y+K)",
    "Once"
   ],
   [
    "4-color",
    "1 pass",
    "Not needed"
   ]
  ]
 },
 {
  "t": "h",
  "x": "4. How Is Spot Color or Special Ink Made?"
 },
 {
  "t": "li",
  "x": "Some colors cannot be matched perfectly by mixing dots of the usual four colors (CMYK). Examples include special bright gold, special neon colors, or a company's exact logo color (Pantone Shade)."
 },
 {
  "t": "li",
  "x": "Experienced press workers then mix measured amounts of two or three basic inks by hand. They use a Spatula on a glass surface or an iron plate outside the machine to make the special color."
 },
 {
  "t": "li",
  "x": "They then pour the mixed ink into the machine's ink duct and print that color directly in one pass."
 },
 {
  "t": "fig",
  "x": "Mixing spot ink on a glass table with a spatula, using a Pantone shade card",
  "img": "spot_ink_mixing",
  "h": 90
 },
 {
  "t": "h",
  "x": "4.6 Registration Alignment: How Do Press Workers Align Four Colors Perfectly?"
 },
 {
  "t": "p",
  "x": "In four-color printing, the images from all four plates must sit exactly on top of each other. If they do not, images or text will look doubled, and the whole print will look unclear or blurred. Setting the plates in the correct position is called registration alignment."
 },
 {
  "t": "li",
  "x": "Checking registration marks: A registration mark is a circle with a plus-shaped mark (+) inside it at each corner of the design. After printing the first color, workers use a Magnifier to check whether the second color's mark sits exactly over the first mark."
 },
 {
  "t": "li",
  "x": "Adjusting the plate or cylinder: If the red color is half a millimeter to the right of or above the blue color, the worker turns the adjustment screw on the machine's cylinder. This moves the plate slightly left or right, or up or down. On modern machines, buttons on the control panel allow accurate movements of as little as 0.1 millimeter."
 },
 {
  "t": "li",
  "x": "Adjusting the paper guides: If the print on the whole sheet is slightly tilted, workers adjust the feeder's side guide or front guide slightly. This corrects the angle at which the paper enters."
 },
 {
  "t": "h",
  "x": "4.7 The Golden Triangle of Printing: How 3 Sizes Are Related"
 },
 {
  "t": "p",
  "x": "Before starting any press job, and when working as a designer or operator, always remember the difference between three sizes:"
 },
 {
  "t": "flow",
  "items": [
   "1. Plate size (largest)",
   "2. Maximum sheet size",
   "3. Actual print area (smallest)"
  ]
 },
 {
  "t": "li",
  "x": "1. CTP Plate Size: The total length and width of the aluminum plate—the plate size that the machine's cylinder can hold. Screws or clamps hold it on the cylinder. The plate is always larger than the paper. About 1–1.5 inches at the top and bottom of the plate must be left blank so the machine's clamps can hold it."
 },
 {
  "t": "li",
  "x": "2. Max Sheet Size: The largest paper sheet that can enter through the machine's feeder."
 },
 {
  "t": "li",
  "x": "3. Max Printable Area: The actual space where ink can be printed after removing the gripper margin (10–12 mm) and the side margins on both sides from the sheet size."
 },
 {
  "t": "note",
  "title": "The biggest mistake",
  "x": "If the paper is 23×36 inches, the print will never be 23×36 inches. Space for the gripper and margins makes the print area about 22.5×35.5 inches."
 },
 {
  "t": "h",
  "x": "4.8 The 3 machine sizes used for easy calculations (GTO, Demai, Double Demai)"
 },
 {
  "t": "p",
  "x": "In many printing presses in Bangladesh and South Asia, machines are known by three simple names. All calculation examples in this book use these three sizes. Readers in other countries can use their own machine sizes and follow the same rules:"
 },
 {
  "t": "table",
  "rows": [
   [
    "Machine name",
    "Plate Size",
    "Max Sheet",
    "Print Area",
    "What jobs is it best for?"
   ],
   [
    "GTO / Crown / small",
    "13.5 × 19.5 inches",
    "12.5 × 18 inches",
    "12 × 17.5 inches",
    "Business cards printed together on one sheet, sales receipts, small leaflets, 4-page brochures, small payment receipts, prescription pads"
   ],
   [
    "Demai (medium size)",
    "20.5 × 25.5 inches",
    "18 × 24 inches",
    "17.5 × 23.5 inches",
    "Posters, 8-page Forma (signatures) for standard books and magazines, file folders, small boxes"
   ],
   [
    "Double Demai (large size)",
    "28.5 × 35.5 inches",
    "23 × 36 inches",
    "22.5 × 35.5 inches",
    "Large 16-page Forma (signatures) for books and diaries, large wall calendars, packaging cartons, large shopping bags"
   ]
  ]
 },
 {
  "t": "li",
  "x": "GTO / Crown: maximum sheet size 13 × 19 inches (paper is cut from 20×30 or 23×36 sheets)."
 },
 {
  "t": "li",
  "x": "Demai (18×23\" sheet): half of a 23×36 full sheet gives 18×23 inches, and half of a 25×37 sheet gives 18.5×25 inches."
 },
 {
  "t": "li",
  "x": "Double Demai / Full Demai (23×36\" or 28×40\" sheet): maximum sheet size 25 × 37 or 28 × 40 inches."
 },
 {
  "t": "h",
  "x": "4.9 Heidelberg machine series: the standard for German technology"
 },
 {
  "t": "p",
  "x": "Germany's Heidelberg is the most trusted name worldwide for commercial printing and high-quality packaging printing. The sizes below are common values close to the maker's published figures. They vary slightly by model and year, so check your machine's manual before starting work."
 },
 {
  "t": "note",
  "title": "Which machines are new and which are old today?",
  "x": "Production of new GTO 46/52 machines stopped many years ago, but they are still very common in the used machine markets of South Asia, the Middle East and Africa. Today, Heidelberg mainly sells the Speedmaster series as new machines (such as SX 52, CX 75/CX 104, XL 106)—these have automatic plate changing, preset settings and computer colour control."
 },
 {
  "t": "table",
  "rows": [
   [
    "Model",
    "Maximum sheet size",
    "Image area",
    "Standard CTP plate size"
   ],
   [
    "GTO 46",
    "13 × 18 inches (320 × 460 mm)",
    "12.5 × 17.5 inches (310 × 450 mm)",
    "380 × 505 mm"
   ],
   [
    "GTO 52",
    "14.5 × 20.5 inches (360 × 520 mm)",
    "14 × 20 inches (350 × 505 mm)",
    "400 × 510 or 405 × 525 mm"
   ],
   [
    "Speedmaster SM 52",
    "14.5 × 20.5 inches (370 × 520 mm)",
    "14 × 20 inches (360 × 520 mm)",
    "459 × 525 mm"
   ],
   [
    "Speedmaster SM 74 (Demai size, 18 × 23 in sheet)",
    "21 × 29 inches (530 × 740 mm)",
    "20 × 29 inches (510 × 740 mm)",
    "605 × 745 mm"
   ],
   [
    "Speedmaster CD 102 (Double Demai size, 23 × 36 in)",
    "28 × 40 inches (720 × 1020 mm)",
    "27.5 × 40 inches (700 × 1020 mm)",
    "779 × 1030 mm"
   ]
  ]
 },
 {
  "t": "note",
  "title": "Pre-press tips (Heidelberg gripper)",
  "x": "On Heidelberg machines, the paper gripper space is usually 8 to 10 mm (about 0.31 – 0.39 inches). However, at least 35 to 50 mm must be left between the plate edge and the start of the image for bending and clamping at the bottom of the plate. The CTP RIP software sets this space automatically."
 },
 {
  "t": "h",
  "x": "4.10 Leaders in Japanese technology: Komori, Ryobi (RMGT), Sakurai and Hamada"
 },
 {
  "t": "p",
  "x": "Japanese machines are famous worldwide for their excellent colour control, fast make-ready (quick plate changes), and long-lasting mechanical parts."
 },
 {
  "t": "table",
  "rows": [
   [
    "Brand / Model",
    "Paper size",
    "Plate size",
    "Uses"
   ],
   [
    "Komori L-26 / L-28 (Crown / Demi)",
    "20×26 and 20×28 inches",
    "600×670 or 650×670 mm",
    "—"
   ],
   [
    "Komori L-37 (Royal Size)",
    "25 × 37 inches",
    "—",
    "The most cost-effective choice worldwide for printing an 8-page A-4 Forma (signature); full Royal size paper feeds smoothly in one go"
   ],
   [
    "Komori L-40",
    "28 × 40 inches",
    "800×1030 mm",
    "High-speed packaging printing and large magazines"
   ],
   [
    "Ryobi 520 Series",
    "14 × 20 inches",
    "400×510 mm",
    "The main alternative to Heidelberg GTO-52; excellent speed for leaflets, pads, cash receipts and small posters"
   ],
   [
    "Ryobi 680 / 750 Series",
    "24 × 30 and 23 × 31 inches",
    "—",
    "The most affordable Japanese option for medium-sized commercial printing"
   ],
   [
    "Ryobi 920 Series",
    "25 × 36 inches (straight feed)",
    "—",
    "Prints an 8-page A4 Forma (signature) very fast at low cost, without making an extra-large plate"
   ],
   [
    "Hamada 600 / 665",
    "12 × 17.5 inches (small crown)",
    "Usually 300×400 mm",
    "Small paper sizes"
   ],
   [
    "Hamada 700 / 800",
    "12.5 × 18.5 and 14 × 20 inches",
    "—",
    "—"
   ]
  ]
 },
 {
  "t": "h",
  "x": "Hamada machines: a long-time partner for small jobs"
 },
 {
  "t": "p",
  "x": "In many countries, presses still use Hamada machines (Hamada 600, 700, 800 series) for small jobs, one- and two-colour inside book pages, pads and vouchers. New Hamada machines are now hard to find. Most are used or reconditioned."
 },
 {
  "t": "note",
  "title": "Benefits of Hamada",
  "x": "Ink can be washed off quickly, and plates are cheap to make. For short runs (500 to 2000 copies) of small-sized one- or two-colour jobs, these machines can often cost less to run than larger machines."
 },
 {
  "t": "note",
  "title": "Komori and Ryobi today",
  "x": "Lithrone models (such as GL-29, GL-40, G40) are now sold in place of the old Komori Sprint and L-series. Ryobi sheetfed offset machines now come under the name RMGT (Ryobi MHI Graphic Technology). So, many models in the table are names found in the used market. Before buying a new machine, ask the dealer about current models."
 },
 {
  "t": "h",
  "x": "Two types of presses: manual and automatic"
 },
 {
  "t": "p",
  "x": "Many presses in India, Pakistan, Bangladesh, Malaysia, Indonesia and Africa use old manual or semi-automatic machines. Large presses in Europe, America, Japan and the Middle East mostly use automatic machines. But the basic rules are the same in both: grippers, bleed, registration, imposition and paper grain."
 },
 {
  "t": "table",
  "rows": [
   [
    "Task",
    "Manual / old machine",
    "Automatic / modern machine"
   ],
   [
    "Fitting the plate",
    "By hand, with a wrench",
    "Automatic plate change (APC), in one-two minutes"
   ],
   [
    "Setting the ink",
    "Turning the ink keys while checking by eye",
    "Automatic ink presets from CIP3/JDF files"
   ],
   [
    "Registration",
    "Checked by hand and eye, with a magnifying glass",
    "Camera and remote registration control"
   ],
   [
    "Colour check",
    "Checked by eye, with the proof beside the sheet",
    "Spectrophotometer and inline colour control"
   ],
   [
    "Paper wasted during setup",
    "More (about 20–60 sheets)",
    "Low (about 10–30 sheets)"
   ]
  ]
 },
 {
  "t": "h",
  "x": "4.11 Make-Ready and Rules for Reducing Paper Waste"
 },
 {"t": "p", "x": "Remember: choose the paper, the cutting and the machine together when planning the layout. This keeps waste lowest."},
 {
  "t": "p",
  "x": "Make-ready means all the preparation before actual printing starts on the machine."
 },
 {
  "t": "flow",
  "items": [
   "Fit the plate correctly on the plate cylinder",
   "Turn the ink keys to adjust the ink level for the shade needed",
   "Balance the water and chemicals",
   "Align the registration marks so the four colour plates line up exactly at one point"
  ]
 },
 {
  "t": "h",
  "x": "Wastage / Make-ready Sheets"
 },
 {
  "t": "li",
  "x": "Before loading good paper into the machine, run waste or rough paper through it to check the colour and alignment."
 },
 {
  "t": "li",
  "x": "When calculating waste, usually allow 15 to 20 sheets for make-ready to adjust the registration and ink for each colour or plate; large commercial presses may need 50–60 depending on the job."
 },
 {
  "t": "note",
  "title": "Important Lessons for Designers and Pre-press Staff",
  "x": "Before sending a job to the press, confirm whether it will be printed on a 1-colour, two-colour or 4-colour machine. When positioning the CTP plate, follow the machine's gripper margin (10–12 mm) and the limits of the actual print area. This prevents jobs from being wasted or rejected at the press."
 }
];
export default blocks;
