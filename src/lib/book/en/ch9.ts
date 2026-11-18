// English blocks for chapter 9 (same order and count as the Bangla chapter).
import type { Block } from "../content";
const blocks: Block[] = [
 {
  "t": "h",
  "x": "9.1 Book Cover & Spine Engineering"
 },
 {
  "t": "p",
  "x": "When a book is placed on a shelf in a bookshop or library, the reader first sees its spine. In our local press language, this is called \"Put (spine)\"."
 },
 {
  "t": "p",
  "x": "What happens after binding if the spine size is wrong by just 1 or 2 millimeters?"
 },
 {
  "t": "li",
  "x": "1. The front cover design shifts onto the spine."
 },
 {
  "t": "li",
  "x": "2. Or the spine text shifts onto the front or back cover."
 },
 {
  "t": "li",
  "x": "3. After trimming, the book looks very cheap and unattractive."
 },
 {
  "t": "h",
  "x": "9.1.1 Anatomy of a Book Cover"
 },
 {
  "t": "p",
  "x": "A Paperback cover is not just a simple rectangular sheet. It is one continuous spread made up of 4 main parts."
 },
 {
  "t": "fig",
  "x": "Book cover structure — back cover, Put (spine), front cover, crease, 3 mm bleed and crop marks",
  "img": "cover_spine",
  "h": 110
 },
 {
  "t": "table",
  "rows": [
   [
    "Part",
    "What it contains"
   ],
   [
    "1. Front Cover",
    "The book title, author's name and main image that catches the reader's eye."
   ],
   [
    "2. Spine",
    "The middle section, sized to match the total thickness of the book's pages. It carries the book title, author's name and publisher's logo in a small size."
   ],
   [
    "3. Back Cover",
    "The book's introduction or summary, information about the author, barcode (ISBN) and price."
   ],
   [
    "4. Hinge Score Lines",
    "Two extra dashed lines or crease lines, 5 to 7 mm from the spine edges, one on each side. They help the cover open easily. This prevents pulling at the glued joint, which could tear the cover."
   ],
   [
    "5. French Flaps - if included",
    "An extra 3 to 3.5 inches of cover material at both ends, folded inward."
   ]
  ]
 },
 {
  "t": "h",
  "x": "9.1.2 The Scientific Formula for Measuring the Spine"
 },
 {
  "t": "p",
  "x": "Many designers on the press floor guess the spine size and set it at 3 mm or 5 mm. But this needs a calculation based on the page count and paper weight (GSM)."
 },
 {
  "t": "note",
  "title": "The Universal Spine Formula",
  "x": "Formula for estimating a book's spine width:\nSpine width (mm) = (Total number of pages × Paper GSM) ÷ 2000"
 },
 {
  "t": "p",
  "x": "Practical example: Suppose a book has 128 inside pages and will be printed on 100 GSM art paper."
 },
 {
  "t": "flow",
  "items": [
   "Given information: Pages = 128, GSM = 100",
   "(128 × 100) ÷ 2000",
   "12,800 ÷ 2000",
   "= 6.4 mm"
  ],
  "vertical": true
 },
 {
  "t": "p",
  "x": "So, according to the formula, the estimated spine width is 6.4 millimeters."
 },
 {
  "t": "note",
  "title": "Important Note",
  "x": "Use this formula only for an early estimate. GSM measures paper weight, not thickness directly. Different papers with the same GSM can have different Caliper (thickness) and Bulk (volume or fullness). So, before the final cover design and printing, check the actual paper thickness (Caliper) to set the spine size."
 },
 {
  "t": "p",
  "x": "Formula for calculating the spine from actual thickness: Spine width = Number of sheets × Thickness of each sheet."
 },
 {
  "t": "p",
  "x": "For example, a 128-page book has 64 sheets (if both sides of each sheet are printed). If each sheet is 0.10 millimeters thick: 64 × 0.10 = 6.4 mm. This means you must leave 6.4 mm in the middle of the cover for the spine. For safety, you may round this up to 7 mm if needed."
 },
 {
  "t": "note",
  "title": "Remember",
  "x": "In real printing work, do not set the final spine size using paper GSM alone. Set the final size based on the actual paper Caliper, the binding method and the required Tolerance (allowed variation during production)."
 },
 {
  "t": "h",
  "x": "Quick Spine Reference"
 },
 {
  "t": "table",
  "rows": [
   [
    "Total inside pages",
    "Paper type and GSM",
    "Estimated spine width",
    "Binding type"
   ],
   [
    "48 pages",
    "80 GSM offset",
    "1.9 mm (no spine needed)",
    "Saddle Stitch"
   ],
   [
    "80 pages",
    "80 GSM offset",
    "3.2 mm",
    "Glue binding / saddle stitch"
   ],
   [
    "128 pages",
    "100 GSM art paper",
    "6.4 mm",
    "Perfect binding"
   ],
   [
    "192 pages",
    "120 GSM art paper",
    "11.5 mm",
    "Perfect binding"
   ],
   [
    "256 pages",
    "80 GSM offset paper",
    "10.2 mm",
    "Thread sewing and glue"
   ],
   [
    "320 pages",
    "70 GSM offset paper",
    "11.2 mm",
    "Thread sewing and glue"
   ]
  ]
 },
 {
  "t": "h",
  "x": "9.1.3 The Print Shop's Most Trusted Trick: \"Paper Test with a Ruler\""
 },
 {
  "t": "p",
  "x": "Even with a perfect formula, paper with the same GSM can have different thicknesses from different mills. This is because the amount of space between the fibres can vary."
 },
 {
  "t": "note",
  "title": "The Print Expert's Practical Rule",
  "x": "Before printing the book, take sheets from the paper ream you bought. Use the number of sheets needed for the book. For example, for a 160-page book, take 80 sheets. Press the sheets together by hand. Use a steel ruler marked in millimetres to measure the total height in mm. No software in the world can give a more accurate spine width than this hands-on measurement!"
 },
 {
  "t": "h",
  "x": "9.2 Difference Between a Saddle Stitch Cover (No Spine) and a Glue Binding Cover (Flat Spine)"
 },
 {
  "t": "p",
  "x": "The cover structure changes completely depending on the binding type. Before starting the cover design, the designer must confirm whether the book will use staples or glue/thread."
 },
 {
  "t": "fig",
  "x": "Difference Between a Saddle Stitch Cover (No Spine) and a Glue Binding Cover (Flat Spine)",
  "img": "pin_vs_gum_binding",
  "h": 120
 },
 {
  "t": "h",
  "x": "1. Saddle Stitch Cover"
 },
 {
  "t": "p",
  "x": "This has no separate flat spine."
 },
 {
  "t": "p",
  "x": "There is only one Folding Line in the middle."
 },
 {
  "t": "li",
  "x": "Size calculation: If the front cover is 6 inches wide and the back cover is 6 inches wide, the total cover width will be exactly 12 inches."
 },
 {
  "t": "h",
  "x": "2. Perfect Binding Cover"
 },
 {
  "t": "p",
  "x": "This must have a Flat Spine area in the middle. Its width depends on the total thickness of the book's Forma (signatures)."
 },
 {
  "t": "li",
  "x": "Size calculation: If the front cover is 6 inches wide, the back cover is 6 inches wide, and the spine is 0.3 inches thick, the total cover size will be:"
 },
 {
  "t": "p",
  "x": "6+0.3+6=12.3 inches"
 },
 {
  "t": "p",
  "x": "(Also allow an extra 0.25 inches of bleed for trimming all sides.)"
 },
 {
  "t": "h",
  "x": "9.3 Book Cover Lamination and Special Premium Finishes"
 },
 {
  "t": "p",
  "x": "A book cover does more than hold the pages together; it is the first thing that attracts the reader and the main protection for the book."
 },
 {
  "t": "li",
  "x": "Thermal Matt Lamination: Gives the cover a rich, classic and soft look. It does not reflect light into the eyes or show fingerprints."
 },
 {
  "t": "li",
  "x": "Thermal Gloss Lamination: Gives a bright, shiny look with strong colours. It keeps the cover fully waterproof and free from stains."
 },
 {
  "t": "li",
  "x": "Spot UV, Foil and Embossed Finishes: After matt lamination, premium book or diary covers may have shiny Spot UV only on the title or logo, gold/silver hot Foil Stamping, or Embossing to raise the text."
 },
 {
  "t": "note",
  "title": "Note",
  "x": "The detailed machine processes and special techniques for this lamination, spot UV, foil blocks and embossing are explained in the post-press finishing chapter."
 },
 {
  "t": "h",
  "x": "9.4 Hardcover Books, Book Jackets and Pasted Notebook Covers"
 },
 {
  "t": "p",
  "x": "Besides normal paperbacks, 3 special cover types are most common in the book and diary market:"
 },
 {
  "t": "h",
  "x": "1. Hardcover with Thread Sewing"
 },
 {
  "t": "p",
  "x": "For books that need to last a lifetime (such as constitutions, dictionaries or religious books)—the inside Forma (signatures) are first sewn with strong thread before glue is applied."
 },
 {
  "t": "p",
  "x": "Next, strong 24 or 28 ounce Grey Board is cut and wrapped in printed paper or Rexine to make the hardcover. Gauze cloth is used to join this hard cover permanently to the sewn book block."
 },
 {
  "t": "h",
  "x": "Hardcover Binding Step by Step (4 Steps)"
 },
 {
  "t": "h",
  "x": "Step 1: Sewing Forma (signatures) and Cutting Board Sold by Ounce Weight"
 },
 {
  "t": "li",
  "x": "The printed Forma (signatures) are folded and placed in order, then sewn with thread to make a strong book block."
 },
 {
  "t": "li",
  "x": "Grey board (board sold by ounce weight) is used for the cover. Board about 1–1.5 mm thick is used for thin books, and 1.5–2 mm for thick or expensive books."
 },
 {
  "t": "li",
  "x": "The board is cut into 3 pieces: the front board, the back board and a narrow spine board in the middle. The boards extend about 3 mm beyond the book block on all sides, so the pages do not stick out."
 },
 {
  "t": "fig",
  "x": "Hardcover Step 1 — Sewing Forma (signatures) into a Book Block and Cutting the Cover Boards",
  "img": "img43",
  "h": 115
 },
 {
  "t": "h",
  "x": "Step 2: Wrapping the Boards in Printed Paper (Making the Case)"
 },
 {
  "t": "li",
  "x": "Glue is applied to the back of the printed cover paper or Rexine."
 },
 {
  "t": "li",
  "x": "The front board, spine board and back board are placed on it. Leave equal gaps (about 6–8 mm) between the boards so the book can open and close easily."
 },
 {
  "t": "li",
  "x": "Leave about 15–18 mm of extra paper on all sides and cut the corners at an angle. Then fold the extra paper inward and press it down. This is called the hard case."
 },
 {
  "t": "fig",
  "x": "Hardcover Step 2 — Applying Glue to Printed Paper, Placing the Boards and Folding All Sides to Make the Case",
  "img": "img44",
  "h": 115
 },
 {
  "t": "h",
  "x": "Step 3: Case-In"
 },
 {
  "t": "li",
  "x": "Glue is applied to the spine of the sewn book block; gauze cloth can be added for extra strength."
 },
 {
  "t": "li",
  "x": "Lining paper or endpapers are attached inside the case. Then the book block is placed exactly in the centre of the case. The front and back endpapers are pressed onto the inside of the boards."
 },
 {
  "t": "li",
  "x": "Finally, the book is kept under pressure for a few hours so the glue dries well and the cover does not bend."
 },
 {
  "t": "fig",
  "x": "Hardcover Step 3 — Fitting the Book Block into the Case with Glue and Endpapers",
  "img": "img45",
  "h": 115
 },
 {
  "t": "h",
  "x": "2. Dust Jacket"
 },
 {
  "t": "p",
  "x": "A loose cover with colour printing and matt lamination is placed over a premium hardcover book to protect it from dust and stains. This is called a dust jacket."
 },
 {
  "t": "p",
  "x": "It has extra flaps of 3 to 4 inches at both ends, which fold inside the hardcover. An introduction to the author or a summary of the book is printed on these flaps."
 },
 {
  "t": "h",
  "x": "Step 4: Adding the Jacket"
 },
 {
  "t": "li",
  "x": "Jacket size = front cover + spine + back cover + flaps on both sides. Its height is kept the same as the hardcover."
 },
 {
  "t": "li",
  "x": "Place the jacket over the book and fold the flaps inside the covers. The hardcover book is now complete."
 },
 {
  "t": "fig",
  "x": "Hardcover Step 4 — Placing the Dust Jacket over the Book and Folding the Flaps Inside",
  "img": "img46",
  "h": 115
 },
 {
  "t": "h",
  "x": "3. 600 GSM Pasted Covers for Notebooks and Diaries"
 },
 {
  "t": "p",
  "x": "Many business clients want covers for executive notebooks or conference pads that are more flexible than hardboard but much stronger than normal covers."
 },
 {
  "t": "p",
  "x": "Since an offset press cannot directly handle 600 GSM card, 300 GSM art cards are printed and laminated on both sides. Two cards are then glued together to make a 600 GSM extra-thick cover. It does not curve like a bow and feels very high-quality in the hand."
 },
 {
  "t": "h",
  "x": "The Ounce Mystery of Grey Board for Hardcover Books and Rigid Boxes"
 },
 {
  "t": "p",
  "x": "In local wholesale printing and packaging markets (such as Nayabazar or Arambagh in Dhaka), binding board thickness is not given in GSM or millimetres. Instead, it is measured in \"Ounce\"—for example, 8 ounce, 12 ounce, 16 ounce, 24 ounce or 28 ounce board."
 },
 {
  "t": "h",
  "x": "The Mystery Behind the Name Ounce"
 },
 {
  "t": "p",
  "x": "This measurement system comes from British times. The name is based on how many sheets are in a bundle of a fixed weight."
 },
 {
  "t": "li",
  "x": "Simple rule: The lower the ounce number, the thinner the board (more sheets in a bundle). The higher the ounce number, the thicker and heavier the board (fewer sheets in a bundle). For example—24 ounce board is three times as thick and strong as 8 ounce board."
 },
 {
  "t": "h",
  "x": "9.5 Press Tips for Arranging Cover CTP Plates"
 },
 {
  "t": "p",
  "x": "When sending cover plates for CTP output, the designer and output operator must follow these 3 technical rules exactly:"
 },
 {
  "t": "h",
  "x": "1. Always Keep the Front Cover Near the Gripper or Pins"
 },
 {
  "t": "p",
  "x": "When printing a cover, the most important part is the front cover (the front face of the book). When arranging the CTP plate, always place the front cover closest to the machine's pin side or gripper. A small change in colour shade on the back cover matters less. But the front cover colour must be fully correct, sharp and bright."
 },
 {
  "t": "h",
  "x": "2. Covers Printed on Both Sides (Front & Inside Cover)"
 },
 {
  "t": "p",
  "x": "If the cover also has printing on the inside (Inside Front Cover and Inside Back Cover), remember these points when arranging the reverse-side plate:"
 },
 {
  "t": "li",
  "x": "Behind the front cover, place: Inside Front."
 },
 {
  "t": "li",
  "x": "Behind the back cover, place: Inside Back."
 },
 {
  "t": "h",
  "x": "3. Keep the Back of the Spine as a Blank Glue Area"
 },
 {
  "t": "p",
  "x": "The perfect binding machine applies Hot-melt Glue to the inside of the spine. So the spine area on the inside plate must have no ink, lamination or varnish. If glue is applied over ink, the cover may come loose from the book block and fall off after some time."
 },
 {
  "t": "h",
  "x": "9.6 Modern Binding Machinery for Books, Notebooks and Diaries"
 },
 {
  "t": "p",
  "x": "a) Heavy-Duty Wire Staplers for Notebooks (Saddle Stitching)"
 },
 {
  "t": "p",
  "x": "School notebooks or 20-40 page catalogues are held together with two staples through the centre fold. An ordinary office stapler cannot do press work. A heavy-duty Wire Stitcher is used instead."
 },
 {
  "t": "fig",
  "x": "Heavy-Duty Wire Stitcher — Staple Binding Through the Centre Fold of a Notebook",
  "img": "img47",
  "h": 115
 },
 {
  "t": "li",
  "x": "1. Stitching Wire Spool: This machine does not use boxes of ready-made staples. A large coil of shiny GI iron wire sits on the machine head (usually 24 or 26 gauge stitching wire)."
 },
 {
  "t": "li",
  "x": "2. Automatic Staple Making and Punching: As soon as the operator presses the pedal, the machine cuts a piece of wire from the coil and quickly forms it into a 'U'-shaped staple. In the same movement, the staple passes down through the notebook's centre fold. The lower clamp then bends both wire ends neatly against the back to lock them in place (Clinching)."
 },
 {
  "t": "li",
  "x": "3. Saddle Table (V-shape): The table that holds the notebook for stapling is shaped like an upside-down 'V'—just like a horse's saddle. The notebook's centre fold fits exactly over the table's centre ridge, keeping the staples straight."
 },
 {
  "t": "p",
  "x": "b) Book Thread Sewing for Books and Diaries"
 },
 {
  "t": "p",
  "x": "For books that must last many years (such as reference books, dictionaries or executive diaries) and open 180 degrees on a table (Lay-Flat), strong thread is sewn through the centre of each Forma (signature). All the signatures are then joined one after another with chain stitches."
 },
 {
  "t": "fig",
  "x": "Thread Sewing Machine — Sewing the Forma (signatures) Together with Thread",
  "img": "img33",
  "h": 125
 },
 {
  "t": "h",
  "x": "1. Hand Sewing Versus Modern Sewing Machines"
 },
 {
  "t": "p",
  "x": "In local bookbinding workshops, hand sewing with thread stretched on wooden frames makes strong books, but it is very slow (50–100 books a day). Modern semi-automatic or automatic book sewing machines (such as Aster or Smyth) can sew 80 to more than 100 Forma (signatures) accurately per minute."
 },
 {
  "t": "h",
  "x": "2. How the Machine Works"
 },
 {
  "t": "li",
  "x": "Saddle Feeding: A folded Forma (signature) is opened and placed over the machine's upside-down 'V' support."
 },
 {
  "t": "li",
  "x": "Pre-piercing: Sharp needles first make holes at set distances along the fold of the Forma (signature), so the paper does not tear."
 },
 {
  "t": "li",
  "x": "Needle and Thread Loops: A needle enters through a hole and makes a thread loop. A hook needle beside it catches the loop."
 },
 {
  "t": "li",
  "x": "Chain Stitches and Joining Signatures: The thread of the first Forma (signature) joins to the second, then the second to the third—in this way, every signature in the book is joined with chain stitches in one continuous thread."
 },
 {
  "t": "h",
  "x": "3. Finishing Steps After Sewing"
 },
 {
  "t": "li",
  "x": "Book Pressing: The thread makes the spines of the Forma (signatures) swell. So the sewn books are pressed to make their spines flat."
 },
 {
  "t": "li",
  "x": "Spine Glue and Gauze: Hot glue is applied to the sewn spine, and strong, net-like gauze cloth is attached over it. The two ends of the gauze are pasted inside the cover to firmly support the full weight of the book."
 },
 {
  "t": "li",
  "x": "Cover Pasting and Cutting: Attach the hardcover or paperback cover, then trim three sides on a Polar cutting machine. The book is now ready."
 },
 {
  "t": "h",
  "x": "4. 3 Production Checks for Thread Sewing"
 },
 {
  "t": "li",
  "x": "Check Signature Order: Use the small black Collating Mark on the spine of each Forma (signature) to feed them in the correct order, so the pages do not get mixed up."
 },
 {
  "t": "li",
  "x": "Thread Tension: If the thread is too loose, gaps will form between the Forma (signatures). If it is too tight, the paper will tear along their folds."
 },
 {
  "t": "li",
  "x": "Choose Needles to Suit the Paper: If a needle is too thick for thin paper, it can make large holes. Glue may enter these holes and stick the inside pages together."
 },
 {
  "t": "p",
  "x": "c) Perfect Glue Binding and Milling Cutter"
 },
 {
  "t": "p",
  "x": "Perfect binding uses only glue, with no thread or staples, to hold a 300-400-page book firmly to its cover. With ordinary glue, pages come loose as soon as the book is opened. There are two keys to making the binding last."
 },
 {
  "t": "fig",
  "x": "Glue binding machine — joining the book spine and cover with glue",
  "img": "img32",
  "h": 125
 },
 {
  "t": "h",
  "x": "1. Hot-Melt Glue Resin"
 },
 {
  "t": "p",
  "x": "The machine's glue tank holds solid plastic beads. An electric heater melts them at 160° to 180° Celsius until they flow like liquid lava. Within a few seconds of touching the paper, the glue sets as hard as stone."
 },
 {
  "t": "h",
  "x": "2. Milling & Notching Cutter"
 },
 {
  "t": "p",
  "x": "As the book's spine passes through the machine, a toothed saw blade spins quickly below it. It cuts into the folded edges of the Forma (signatures), making grooves or teeth and opening up the paper fibres. The hot glue then enters these teeth and fibres by 1–2 mm and holds like roots. When the cover is pressed onto it, the pages never come loose."
 },
 {
  "t": "p",
  "x": "d) Wire-O / Spiral Binding for Diaries and Notebooks"
 },
 {
  "t": "p",
  "x": "Many commercial diaries and executive notebooks use no glue or thread. They need to fold back fully through 360 degrees for use on a table."
 },
 {
  "t": "li",
  "x": "Process: After the Forma (signatures) are folded and cut, a heavy-duty punching machine makes square holes along the spine edge of all the pages at a 3:1 or 2:1 ratio."
 },
 {
  "t": "li",
  "x": "Wire-O locking: Metal wire shaped like the English letter 'C' is passed through the holes. A wire-closing machine presses it into a perfect round 'O' to lock it."
 },
 {
  "t": "note",
  "title": "Pre-press rule",
  "x": "Leave a safety gap of at least 10 to 12 mm (half an inch) in the inner margin of the book pages. This keeps the punching blade from cutting any text."
 },
 {
  "t": "p",
  "x": "e) Traditional Manual Hand Screw Press"
 },
 {
  "t": "p",
  "x": "Even in the age of modern automatic machines, the hand screw press is an essential printing-shop tool. It has a cast-iron frame and a wheel turned with both hands."
 },
 {
  "t": "h",
  "x": "1. Drying Glue on Memo Pads and Receipt Books"
 },
 {
  "t": "p",
  "x": "After Pad Glue is applied to one end of a cash memo or voucher book, the paper tends to curl as it dries. Put a stack of pads under the screw press, apply firm pressure, and lock it for half an hour. The glued end of each pad becomes perfectly flat and hard, like a wooden board."
 },
 {
  "t": "h",
  "x": "2. Finishing Leather and Hardcover Books"
 },
 {
  "t": "p",
  "x": "After a diary or hardboard book cover is glued, it must be kept under pressure. Otherwise, the moisture and heat from the glue can cause the cover board to warp into a bow shape. Keeping it under a screw press keeps the cover perfectly straight for life."
 },
 {
  "t": "h",
  "x": "9.7 Mechanical Differences Between Spiral, Wire-O and Comb Binding"
 },
 {
  "t": "p",
  "x": "Mechanical binding is very popular for desk calendars, executive notebooks, diaries and office presentation documents. But many people confuse spiral binding with Wire-O:"
 },
 {
  "t": "p",
  "x": "Feature            Plastic Spiral         Metal Wire-O / Twin Loop      Plastic Comb Binding"
 },
 {
  "t": "p",
  "x": "─────────────────────────────────────────────────────────────────────────────────────────────────────────────"
 },
 {
  "t": "p",
  "x": "Material              Plastic or PVC spring coil    Double-loop metal wire                Comb-like plastic teeth"
 },
 {
  "t": "p",
  "x": "Hole shape       Usually Round Holes   Usually Square Holes     Long Rectangular slots"
 },
 {
  "t": "p",
  "x": "360° folding        Folds fully back    Folds fully back through 360°     Cannot fold back (opens 180°)"
 },
 {
  "t": "p",
  "x": "Premium look        Basic study notes or manuals      Elegant look for calendars and diaries         Basic office report files"
 },
 {
  "t": "p",
  "x": "Locking method       Coil is twisted through the holes     \"C\" wire is clamped into an \"O\"     Comb teeth are opened to insert pages"
 },
 {
  "t": "fig",
  "x": "Ring or Spiral Coil Binding Versus Double-Loop Wire-O Binding",
  "img": "img48",
  "h": 105
 },
 {
  "t": "h",
  "x": "An Easy Way to Recognise Comb Binding"
 },
 {
  "t": "p",
  "x": "Comb binding has plastic teeth like a comb. The teeth are passed through punched pages and closed. A suitable comb opener can open them again to add or replace pages. This binding is used for office reports and presentations."
 },
 {
  "t": "fig",
  "x": "Plastic comb binding — binding with comb-like teeth",
  "img": "img49",
  "h": 105
 },
 {
  "t": "fig",
  "x": "Spiral binding machine — punching holes and inserting wire",
  "img": "img38",
  "h": 105
 },
 {
  "t": "h",
  "x": "9.8 3 Practical Machines and Methods for Punching and Binding"
 },
 {
  "t": "p",
  "x": "Factories use 3 types of machines, depending on the amount of paper to be punched:"
 },
 {
  "t": "li",
  "x": "1. Small and Local Shops: Desktop Manual Punching Machine"
 },
 {
  "t": "li",
  "x": "How it works: This is a small tabletop machine. It has a large handle or lever on one side."
 },
 {
  "t": "li",
  "x": "Process: Insert 10 to 15 sheets at a time into the machine's slot. Press the lever down by hand. The punch pins come down and make holes through the whole stack at once."
 },
 {
  "t": "note",
  "title": "Limitations",
  "x": "It is very slow and needs a lot of manual effort for large jobs."
 },
 {
  "t": "li",
  "x": "2. Bulk Production in the Press: Heavy-Duty Pedal/Motor Punching Machine"
 },
 {
  "t": "li",
  "x": "Where it is used: Commercial printing presses that make calendars and diaries, and large binding factories."
 },
 {
  "t": "p",
  "x": "This is a heavy machine made entirely of cast iron. It runs by pressing a mechanical Foot Pedal or by using an electric motor."
 },
 {
  "t": "p",
  "x": "It has a wide table and a strong Paper Guide at the side. This keeps the holes in exactly the same position each time paper is loaded."
 },
 {
  "t": "p",
  "x": "A whole bundle or thick Forma (signature) can be punched very quickly in one press (30 to 50+ sheets or heavy board at once)."
 },
 {
  "t": "h",
  "x": "Interchangeable Tooling"
 },
 {
  "t": "p",
  "x": "The main strength of this machine is that its upper blade or Comb Bar can be removed and changed easily. Round dies for spiral binding, square 3:1 or 2:1 dies for Wire-O, and a half-round die for the central Thumb Cut / Hanger Notch in wall calendars can be set together."
 },
 {
  "t": "li",
  "x": "3. Large Orders and Automation: Spiral/Wire-O Punching with Die-Cutting"
 },
 {
  "t": "p",
  "x": "When an order is very large (such as 20,000 to 50,000 calendars or diaries)—punching small stacks one by one on a separate punching machine takes far too much time."
 },
 {
  "t": "h",
  "x": "How the Press Makes the Die"
 },
 {
  "t": "p",
  "x": "A special die is made by placing rows of round or square Punching Punches/Pins in a plywood board at set distances. The calendar hanger notch is also included in the same die."
 },
 {
  "t": "li",
  "x": "Benefit: With one press on a standard die-cutting machine, accurate holes are made in every page on the full sheet. On 100% of the sheets, the holes are exactly the same distance from the edge, with no change in position."
 },
 {
  "t": "h",
  "x": "9.9 Wire-O Closer"
 },
 {
  "t": "p",
  "x": "In spiral binding, the wire is twisted through the holes, then its ends are bent with pliers to lock it. Wire-O does not work this way. It needs an accurate closing machine."
 },
 {
  "t": "li",
  "x": "Process: When Wire-O wire is bought, it is open like the English letter \"C\"."
 },
 {
  "t": "p",
  "x": "The \"C\"-shaped wire teeth are passed through the holes in the pages."
 },
 {
  "t": "p",
  "x": "The pages and wire are then placed in a Wire Closer or clamping press. Equal mechanical pressure is applied from both sides."
 },
 {
  "t": "li",
  "x": "Result: In one press, the open \"C\"-shaped wire becomes a perfectly round \"O\" shape and locks closed."
 },
 {
  "t": "li",
  "x": "Warning: If the pressure is slightly too low, the wire will open and pages will come out when the calendar pages are turned. If the pressure is too high, the wire will become too flat, and the pages will catch and tear when turned."
 },
 {
  "t": "h",
  "x": "9.10 3 Golden Rules for Pre-Press Designers and Operators"
 },
 {
  "t": "h",
  "x": "1. Punch Margin: 10 to 12 mm"
 },
 {
  "t": "p",
  "x": "On the binding edge of a book, notebook, or calendar, keep all text and important design elements at least 10 to 12 millimeters (half an inch) inside the edge. Otherwise, the punching blade may cut holes through the customer's important text or a face in a picture."
 },
 {
  "t": "h",
  "x": "2. Calendar Thumb Cut"
 },
 {
  "t": "p",
  "x": "For a wall calendar, a half-moon-shaped Thumb Cut must be made in the middle of the wire binding so it can hang from a nail on the wall. The designer must know in advance where this central notch will fall. Keep a circular area of at least 1 inch around that point free of text or the year."
 },
 {
  "t": "h",
  "x": "3. Making the Cover Board Larger"
 },
 {
  "t": "p",
  "x": "If a diary or executive notebook has a hardboard cover, the cover must extend at least 3 millimeters beyond the inside pages on the right, top, and bottom. This is called Square Overhang, and it protects the inside pages."
 }
];
export default blocks;
