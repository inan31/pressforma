// English blocks for chapter 12 (same order and count as the Bangla chapter).
import type { Block } from "../content";
const blocks: Block[] = [
 {
  "t": "p",
  "x": "(The Master Pre-Press Checklist & Troubleshooting)"
 },
 {
  "t": "p",
  "x": "This chapter is an important work guide for pre-press designers and press operators. Checking this list before sending plates to CTP can greatly reduce costly press errors, production losses, and paper waste."
 },
 {
  "t": "h",
  "x": "12.1 15 serious press floor errors and the best ways to avoid them"
 },
 {
  "t": "p",
  "x": "(Troubleshooting)"
 },
 {
  "t": "table",
  "rows": [
   [
    "No.",
    "Fatal Error",
    "Golden Fix"
   ],
   [
    "1",
    "Sending a file without bleed (white lines at the edges)",
    "Keep at least 3 mm of bleed beyond the cutting line on all sides."
   ],
   [
    "2",
    "Leaving no safety margin (text gets cut off)",
    "Keep important text and logos a safe distance inside the cutting line."
   ],
   [
    "3",
    "Saving the file in RGB mode (colors change)",
    "Use a suitable CMYK color setup and color profile for printing."
   ],
   [
    "4",
    "Using 4-color black for small text (text looks blurred)",
    "For small body text, normally use 100% K black."
   ],
   [
    "5",
    "Not converting fonts to outlines (fonts are missing)",
    "Embed fonts or use Create Outlines as needed."
   ],
   [
    "6",
    "Using low-resolution images (images look blurred)",
    "Make sure images have a suitable resolution at their final print size."
   ],
   [
    "7",
    "Placing the design in the gripper margin (machine problems)",
    "Leave the required margins clear for the machine gripper and the sheet."
   ],
   [
    "8",
    "Reversing the top edge in double-sided printing (one side is upside down)",
    "Check the Head-to-Head or Head-to-Foot layout of the front and back."
   ],
   [
    "9",
    "Making all three tri-fold panels equal (folding problems)",
    "Make the Flap Panel that folds inside smaller as needed."
   ],
   [
    "10",
    "Guessing the spine width (the cover does not fit)",
    "Set the spine width based on the actual paper caliper and page count."
   ],
   [
    "11",
    "Giving the die-maker film that is not reversed (the die is reversed)",
    "Set the film orientation for the die according to the die-maker's instructions."
   ],
   [
    "12",
    "No gaps between die blades (wood breaks)",
    "Leave enough space between blades, based on the die structure and the die maker's instructions."
   ],
   [
    "13",
    "Colour in the gluing area (glue does not stick)",
    "Keep a clean surface on the gluing flap so the glue can stick."
   ],
   [
    "14",
    "Wrong page order in staple binding (pages mixed up)",
    "Fold a dummy copy to check the page order and page layout for printing."
   ],
   [
    "15",
    "Missing registration crosses and colour bars (hard to match colours)",
    "Add Registration Marks, Colour Bars and Control Marks as needed."
   ]
  ]
 },
 {
  "t": "h",
  "x": "12.2 Final File Export Format Before Sending to CTP"
 },
 {
  "t": "p",
  "x": "(PDF Standards)"
 },
 {
  "t": "p",
  "x": "Use a suitable PDF format when sending files to the press and CTP RIP. JPG or PNG files are usually not a replacement for a fully print-ready PDF file."
 },
 {
  "t": "h",
  "x": "PDF/X-1a vs PDF/X-4"
 },
 {
  "t": "table",
  "rows": [
   [
    "Final Export Format"
   ],
   [
    "1. PDF/X-1a:2001 - A widely used PDF standard for printing. - Transparency is usually flattened. - Fonts must be embedded. - Follows the set Output Intent and colour management settings. - May be suitable for older RIPs and printing workflows."
   ],
   [
    "2. PDF/X-4:2010 - Made for modern printing workflows. - Supports live transparency and layers. - Can be processed better by modern RIPs. - Correct colour management and Output Intent settings are important."
   ]
  ]
 },
 {
  "t": "h",
  "x": "Main Rule"
 },
 {
  "t": "p",
  "x": "Before exporting the final PDF, confirm which PDF/X standard the CTP service or printing press's RIP software supports."
 },
 {
  "t": "p",
  "x": "PDF/X-1a:2001 can be used for older RIPs or specific workflows."
 },
 {
  "t": "p",
  "x": "PDF/X-4:2010 can be used with a modern RIP and a suitable profile."
 },
 {
  "t": "p",
  "x": "After exporting, run a Preflight check to check fonts, links, colours, bleed, trim box and page size."
 },
 {
  "t": "h",
  "x": "12.3 Job Ticket & Costing"
 },
 {
  "t": "p",
  "x": "A job ticket lists all the details of a job on one sheet. It includes the customer, job name, quantity, size, paper, colours, finishing and delivery date. The designer, press operator, cutting team and binding team all work from the same information. This reduces mistakes, arguments and paper waste. It also makes it easier to give a price."
 },
 {
  "t": "h",
  "x": "Sample Job Ticket Form"
 },
 {
  "t": "table",
  "rows": [
   [
    "Field",
    "What to Write"
   ],
   [
    "Job No. and Date",
    "Job No: ______  Date: ______  Delivery: ______"
   ],
   [
    "Customer",
    "Name, phone, company"
   ],
   [
    "Job Name and Quantity",
    "Example: Prescription file, 500 pieces"
   ],
   [
    "Finished Size",
    "Example: 12 × 18 inches (open)"
   ],
   [
    "Paper / Board",
    "Type, GSM, sheet size, number of sheets (including waste)"
   ],
   [
    "Pre-press",
    "New or old design, whether the proof is signed, number of plates"
   ],
   [
    "Press",
    "Machine, colors (4+0 / 4+4), Juri (Work and Turn) or back-to-back printing"
   ],
   [
    "Post-press",
    "Lamination (matte/gloss), foil, embossing, spot UV, die-cutting, creasing, gluing, binding"
   ],
   [
    "Packing and delivery",
    "Pieces per bundle, where to send them"
   ],
   [
    "Signatures",
    "Customer: ______  Press manager: ______"
   ]
  ]
 },
 {
  "t": "h",
  "x": "Cost steps and calculation rules"
 },
 {
  "t": "p",
  "x": "List costs in the same order as the work steps so nothing is missed. The rates below are examples only—they vary by country, city and time."
 },
 {
  "t": "table",
  "rows": [
   [
    "Step",
    "How to calculate",
    "Example"
   ],
   [
    "Design charge",
    "Fixed price per job",
    "1,000 Tk (use your local currency)"
   ],
   [
    "Plates",
    "Number of plates × price per plate",
    "4 × 300 = 1,200"
   ],
   [
    "Paper",
    "Number of sheets (including waste) × price per sheet",
    "550 × 8 = 4,400"
   ],
   [
    "Printing",
    "Plates × thousands printed × rate per thousand; even fewer than 1000 sheets count as a full 1000",
    "4 × 1 × 300 = 1,200"
   ],
   [
    "Cutting",
    "Fixed price or rate per thousand",
    "150"
   ],
   [
    "Making the die",
    "One-time cost, not needed again next time",
    "1,500"
   ],
   [
    "Die-cutting",
    "Rate per thousand sheets; some places charge per 500",
    "1000 sheets = 400"
   ],
   [
    "Lamination",
    "Length × width (inches) × quantity × rate per square inch",
    "12 × 18 × 500 × 0.005 = 540"
   ],
   [
    "Foil block",
    "Block area in square inches × rate, but a minimum charge applies",
    "3 × 2 = 6 square inches × 20 = 120 → minimum 250"
   ],
   [
    "Foil stamping",
    "Rate per thousand; testing/proof charges are extra, if any",
    "500"
   ],
   [
    "Embossing",
    "Like foil stamping, but needs two blocks (a raised and a recessed pair: Male and Female)",
    "Block × 2 + stamping rate"
   ],
   [
    "Binding",
    "Rate per copy or per thousand",
    "Depends on the job"
   ]
  ]
 },
 {
  "t": "h",
  "x": "Full example: 500 prescription files"
 },
 {
  "t": "p",
  "x": "Suppose the open file size is 12 × 18 inches, with 4 colours on one side, matte lamination, a small gold foil logo and die-cutting. Including waste, 550 sheets of paper are needed."
 },
 {
  "t": "table",
  "rows": [
   [
    "Cost",
    "Calculation",
    "Tk"
   ],
   [
    "Design",
    "Flat fee",
    "1,000"
   ],
   [
    "Plates",
    "4 × 300",
    "1,200"
   ],
   [
    "Paper",
    "550 × 8",
    "4,400"
   ],
   [
    "Printing",
    "4 plates × 1 thousand × 300",
    "1,200"
   ],
   [
    "Cutting",
    "Flat fee",
    "150"
   ],
   [
    "Die making",
    "One time",
    "1,500"
   ],
   [
    "Die-cutting",
    "1 thousand × 400",
    "400"
   ],
   [
    "Matte lamination",
    "12 × 18 × 500 × 0.005",
    "540"
   ],
   [
    "Foil block",
    "6 square inches × 20 = 120, minimum",
    "250"
   ],
   [
    "Foil stamping",
    "1 thousand × 500",
    "500"
   ],
   [
    "Total cost",
    "",
    "11,140"
   ],
   [
    "Cost per piece",
    "11,140 ÷ 500",
    "22.28"
   ]
  ]
 },
 {
  "t": "note",
  "title": "Remember",
  "x": "This is only the cost. Add profit, transport costs and VAT to set the selling price. If you repeat the same job, you do not need to pay for the design and die again, so the price is lower."
 },
 {
  "t": "note",
  "title": "For international readers",
  "x": "In some countries, printing is priced per thousand; in others, per 500. Lamination and foil stamping may be priced per square inch, square centimetre or square metre. The rule is the same—just use your local units and rates."
 },
 {
  "t": "h",
  "x": "12.4 Closing Words to Printers & Designers"
 },
 {
  "t": "p",
  "x": "A good design may look beautiful, but a design fully prepared for printing saves time, money and production costs at the print shop."
 },
 {
  "t": "p",
  "x": "No matter how modern the machines on the press floor are, the final result depends on the person arranging the plate layout on the computer. Their patience, focus and exact measurements in millimetres are what matter."
 },
 {
  "t": "p",
  "x": "Every rule in this book is linked to real work experience, technical knowledge and the production process. Keep this handbook open on your desk while you work. Check the checklist for each step and start work at the press with confidence."
 },
 {
  "t": "p",
  "x": "A skilled pre-press operator does more than create designs. They reduce errors, prevent waste and prepare the way for a perfect print."
 }
];
export default blocks;
