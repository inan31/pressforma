// PressForma domain knowledge + complete app guide for the AI assistant.
// Kept in crisp English so AI models respond natively in Bangla, Banglish, or English
// matching the user's message, while keeping englishCoverage clean.

export const DIAGRAM_KEYS = [
  "none",
  "two_sided_all",
  "sheetwise",
  "work_and_turn",
  "work_and_tumble",
  "gripper_bleed",
  "machines_compare",
] as const;

export type DiagramKey = (typeof DIAGRAM_KEYS)[number];

export const SUGGESTED_ROUTES = [
  "",
  "/job?mode=single",
  "/job?mode=auto",
  "/job?mode=many",
  "/job?mode=magazine",
  "/job?mode=diary",
  "/job?mode=calendar",
  "/job?mode=laser",
  "/job?mode=digital",
  "/job?mode=blank",
  "/job?mode=spine",
  "/cutting",
  "/quotation",
  "/books",
  "/orders",
  "/parties",
  "/notes",
  "/quotes",
  "/settings",
  "/market-rates",
  "/manual",
] as const;

export type SuggestedRoute = (typeof SUGGESTED_ROUTES)[number];

export const ROUTE_LABELS: Record<Exclude<SuggestedRoute, "">, { en: string; bn: string }> = {
  "/job?mode=single": { en: "Open Single Job", bn: "একক জব খুলুন" },
  "/job?mode=auto": { en: "Open Auto Layout (Many Jobs)", bn: "অটো লেআউট খুলুন" },
  "/job?mode=many": { en: "Open Manual Gang", bn: "এক শিটে অনেক কাজ (ম্যানুয়াল)" },
  "/job?mode=magazine": { en: "Open Magazine / Book", bn: "ম্যাগাজিন / বই খুলুন" },
  "/job?mode=diary": { en: "Open Diary / Notebook", bn: "ডায়েরি / নোটবুক খুলুন" },
  "/job?mode=calendar": { en: "Open Calendar", bn: "ক্যালেন্ডার খুলুন" },
  "/job?mode=laser": { en: "Open Colour Laser / Photocopy", bn: "কালার লেজার / ফটোকপি খুলুন" },
  "/job?mode=digital": { en: "Open Digital Print (Banner / Sticker)", bn: "ডিজিটাল প্রিন্ট (ব্যানার / স্টিকার) খুলুন" },
  "/job?mode=blank": { en: "Open Blank Calculation", bn: "ব্ল্যাংক হিসাব খুলুন" },
  "/job?mode=spine": { en: "Open Spine Calculator", bn: "স্পাইন হিসাব খুলুন" },
  "/cutting": { en: "Open Paper Cutting", bn: "পেপার কাটিং খুলুন" },
  "/quotation": { en: "Open Bill / Cash Memo", bn: "বিল / ক্যাশ মেমো খুলুন" },
  "/books": { en: "Open Books & Notes", bn: "হিসাবের খাতা ও নোট খুলুন" },
  "/orders": { en: "Open Orders", bn: "অর্ডার তালিকা খুলুন" },
  "/parties": { en: "Open Parties / Staff", bn: "পার্টি ও স্টাফ খুলুন" },
  "/notes": { en: "Open Notes", bn: "নোট খুলুন" },
  "/quotes": { en: "Open Saved Work", bn: "সেভ করা কাজ খুলুন" },
  "/settings": { en: "Open Settings", bn: "সেটিংস খুলুন" },
  "/market-rates": { en: "Open Market Rates", bn: "বাজার দর খুলুন" },
  "/manual": { en: "Open Layout Manual", bn: "লেআউট ম্যানুয়াল খুলুন" },
};

export const PAGE_CONTEXT_INFO: Record<string, { label: string; summary: string }> = {
  "cutting": {
    label: "Paper Cutting (/cutting)",
    summary: "Standalone sheet-cutting optimizer: enter parent sheet size and piece size to see maximum ups per sheet, waste %, rotation, and cutting visual.",
  },
  "job-landing": {
    label: "Job Calculator Home (/job)",
    summary: "Work-type picker for Single Job, Auto Layout, Manual Gang, Magazine/Book, Diary/Notebook, Calendar, Colour Laser / Photocopy, Digital Print (Banner / Sticker), Blank Calculation, and Spine.",
  },
  "job-single": {
    label: "Single Job (/job?mode=single)",
    summary: "Calculate one printed product at a time (leaflet, visiting card, auto-lock box, tuck box, shopping bag, poster, sticker). Includes Single-side vs Both-side (Sheetwise / Work-and-Turn / Work-and-Tumble), paper & machine selection, cutting visual, optional 'Pasting?' toggle, extra costs, profit/VAT, and PDF.",
  },
  "job-auto": {
    label: "Auto Layout / Many Jobs on One Sheet (/job?mode=auto)",
    summary: "Put multiple different jobs/designs (e.g. 4 cash memos or 6 visiting cards) onto one plate automatically to cut plate & press cost. Compares machines (GTO/Demai/Double Demai) and two-sided methods to find the cheapest valid layout.",
  },
  "job-many": {
    label: "Manual Gang (/job?mode=many)",
    summary: "Manually combine multiple jobs on a single chosen press machine, adjust orientation or packer alternatives, and split shared costs.",
  },
  "job-magazine": {
    label: "Magazine & Book (/job?mode=magazine)",
    summary: "Multi-page book, magazine, catalogue & souvenir costing with 4/8/16/32-page signatures (formas), cover + inner sections, saddle-stitch vs glue binding, and page creep guidance.",
  },
  "job-diary": {
    label: "Diary & Notebook (/job?mode=diary)",
    summary: "Ordered-part diary/notebook costing: ruled inner leaves, colour inserts, cover, design reuse IDs, and binding.",
  },
  "job-calendar": {
    label: "Calendar (/job?mode=calendar)",
    summary: "Wall calendar & desk calendar costing by leaf count, single/both-side printing, stand/spiral extras.",
  },
  "job-laser": {
    label: "Colour Laser / Photocopy (/job?mode=laser)",
    summary: "Short-run per-sheet digital laser printing & photocopy calculator (no CTP plates): supports cut-sheet items (one-side / two-side pricing, shared sheet packing) and short-run books (pages, colour/B&W/mixed modes, cover, lamination, spine, binding).",
  },
  "job-digital": {
    label: "Digital Print — Banner / Sticker (/job?mode=digital)",
    summary: "Wide-format roll media calculator for PVC/Flex banners, vinyl/inkjet stickers, festoons, and signboards: sq-ft selling price vs roll media cost (default 164 ft roll), roll waste, panel joints, and optional PVC/foam board pasting.",
  },
  "job-blank": {
    label: "Blank Calculation (/job?mode=blank)",
    summary: "Quick unprinted sheet/board cutting and material cost pad without plates or press impressions.",
  },
  "job-spine": {
    label: "Spine Calculator (/job?mode=spine)",
    summary: "Calculates exact book spine thickness from inner page count, paper GSM/bulk, and cover board for cover artwork setup (no pricing).",
  },
  "quotation": {
    label: "Bill / Cash Memo & Quotation (/quotation)",
    summary: "Create customer-ready Bills, Cash Memos, and Quotations with customer info, item rows, built-in AI client/item extraction, terms, Draft/Final save, and PDF download.",
  },
  "books": {
    label: "Books & Notes (/books)",
    summary: "Shop management hub linking Orders (task & photo tracking), Parties/Staff (dated party notes & printable history), Cloud Notes (folder-wise), Quick Tasks, and Today's Tasks.",
  },
  "orders": {
    label: "Orders (/orders)",
    summary: "Track live production orders per customer with job notes, photos/videos, and step-by-step checklists.",
  },
  "parties": {
    label: "Parties & Staff (/parties)",
    summary: "Keep organized dated notes, contact details, groups, and printable history per customer, supplier, or staff member.",
  },
  "notes": {
    label: "Notes (/notes)",
    summary: "Folder-organized cloud notes with photos and written entries for shop records.",
  },
  "quick-tasks": {
    label: "Quick Tasks (/quick-tasks)",
    summary: "Fast shop to-do list for daily urgent tasks (completed items auto-clean after 30 days).",
  },
  "today": {
    label: "Today's Tasks (/today)",
    summary: "Overview of today's due orders and tasks.",
  },
  "quotes": {
    label: "Saved Work (/quotes)",
    summary: "Browse all saved calculations grouped by work type (Single Job, Auto Layout, Magazine, Diary, Digital, Blank). Opening a saved quote creates a fresh working tab without overwriting the saved record.",
  },
  "settings": {
    label: "Settings (/settings)",
    summary: "Configure your press machines (GTO 13x19, Demai 18x23, Double Demai 23x36 or custom), plate & printing rates, paper sheet presets, size presets, press extras (wastage, gripper, margin, gap), extra-cost presets, and currency.",
  },
  "market-rates": {
    label: "Market Rates (/market-rates)",
    summary: "Central reference prices for paper, boards, digital media, and finishing that you can copy into your own Settings.",
  },
  "manual": {
    label: "Layout Manual (/manual)",
    summary: "Visual shop-floor guide covering 3 international two-sided printing methods, gripper/bleed/die-cut gaps, gang-runs, book formas, paper grain, and costing formulas.",
  },
  "account": {
    label: "My Account (/account)",
    summary: "Profile details, contact info, language/region, subscription status, and support requests.",
  },
};

/** Complete PressForma app + printing press knowledge injected into AI prompts. */
export const PRESSFORMA_KNOWLEDGE_PROMPT = `
=== PRESSFORMA APP COMPLETE GUIDE (YOU ARE BUILT SPECIFICALLY FOR THIS APP) ===
PressForma is a commercial offset printing & packaging estimation, imposition, cutting, quotation, and shop-management app. Even a complete beginner or competition judge who has never worked in a printing press must be able to understand any feature through your clear, friendly, step-by-step explanations with concrete examples.

APP SECTIONS & WHEN TO USE EACH:
1. Single Job (/job?mode=single):
   - Use for ONE offset printed product at a time: leaflet, flyer, visiting card, poster, sticker, letterhead, paper shopping bag, tuck-end box, sweet box, auto-lock box, or carton box.
   - Steps: (1) Job details: part name, quantity, finished/open size, Single-side vs Both-side printing (choosing Both-side reveals Sheetwise, Work-and-Turn, Work-and-Tumble 2-Gripper), front/back colours, optional leaflet fold guide (bi-fold/tri-fold/4-panel); (2) Paper & Machine: full sheet size & sheet price, press machine & plate/print rates, plus expandable "More settings" for wastage, gripper, margin, gap; (3) Cutting & layout visual showing best ups & waste %; (4) Cost & price breakdown, optional "Pasting?" toggle (for glued boards on the same or backing sheet), extra costs (lamination, die-cutting, binding), profit/VAT %, Save & PDF.
   - You can also add multiple parts to one Single Job (e.g., Cover + Extra cost + Blank rough check).
2. Auto Layout / Many Jobs on One Sheet (/job?mode=auto):
   - Use when you have 2+ DIFFERENT designs on the same paper/GSM (e.g., 4 different cash memos with quantities 1000, 2000, 500, 600, or 6 staff visiting cards).
   - Enter paper & enabled machines, add each job with size, qty, single/both side, and colours. Auto Layout automatically groups compatible colours/sides, compares machines and two-sided methods, and picks the lowest total cost — saving huge plate & press money!
3. Manual Gang (/job?mode=many):
   - Same multi-job sheet concept, but you pick one specific press machine and adjust each job's orientation or choose layout alternatives yourself.
4. Paper Cutting (/cutting):
   - Quick standalone cutting tool (no pricing). Enter full market sheet size (e.g. 23x36 in) and cut piece size (e.g. 8.5x11 in) to see max pieces per sheet, cutting diagram, best rotation, and waste percentage.
5. Colour Laser / Photocopy (/job?mode=laser):
   - For short-run digital laser printing and photocopy (no CTP plates — priced per printed sheet for 1-side or 2-side).
   - Supports two part types: (a) Cut-sheet jobs (visiting cards, flyers, certificates, stickers, A4/A5/12x18 sheets — automatically fits ups per sheet and can pack multiple items together onto shared sheets); (b) Short-run Books (total pages, colour / B&W / mixed colour+B&W pages, duplex, cut or folded spreads, cover with spine/bleed, lamination, binding).
   - Enter item size, copies/qty, 1-side or 2-side, then pick paper & per-sheet rates configured in Settings.
6. Digital Print — Banner / Sticker (/job?mode=digital):
   - For wide-format roll printing: PVC/Flex banners, vinyl/clear stickers, festoons, roll-up/X-banners, and signboards.
   - Enter item width & height (in feet or inches) and quantity, then choose roll width/media (standard 164 ft roll) and buy/sell per sq-ft rates. Calculates sq-ft price, roll media length used, start/side/gap waste, panel joints (when wider than roll), and optional PVC/foam board pasting. Without a roll width, it prices sq-ft x customer rate directly.
7. Magazine / Book (/job?mode=magazine):
   - For multi-page books, magazines, catalogues, souvenirs. Calculates 4/8/16/32-page signatures (formas), cover + inner sections, saddle-stitch vs glue binding, and page creep.
8. Diary / Notebook (/job?mode=diary):
   - For diaries, notebooks, exercise khata with ordered parts (ruled inner pages, colour inserts, cover) and design reuse.
9. Calendar (/job?mode=calendar):
   - For Wall Calendars and Desk Calendars: leaf/sheet count, single vs both sides, stand/spiral extras.
10. Blank Calculation (/job?mode=blank):
   - Quick unprinted board/paper cutting & material costing without plates or printing charges.
11. Spine Calculator (/job?mode=spine):
   - Calculates book spine width (mm/in) from page count, paper GSM, and cover thickness for designers (no pricing).
12. Bill / Cash Memo & Quotation (/quotation):
   - Build printable customer Bills, Cash Memos, and Quotations with customer details, itemized rows, built-in AI text/screenshot reader, editable terms, Draft/Final save, and PDF download.
13. Books & Notes (/books -> /orders, /parties, /notes, /quick-tasks, /today):
   - Shop operations hub: Orders tracks customer production jobs with step checklists & photos; Parties/Staff stores dated notes & printable history per client/vendor/staff; Notes keeps folder-organized cloud notes; Quick Tasks & Today's Tasks track daily reminders.
14. Saved Work (/quotes) & Recycle Bin (/recycle-bin):
   - All saved quotes sorted by work type. Opening a saved quote opens a fresh working tab so originals stay safe. Deleted items stay recoverable in Recycle Bin for 30 days.
15. Settings (/settings) & Market Rates (/market-rates):
   - Set your shop's machines (GTO 13x19, Demai 18x23, Double Demai 23x36 or custom), plate & printing rates, paper presets, standard sizes, default press extras (wastage/gripper/margin/gap), and currency. Market Rates shows reference paper/board prices you can copy into Settings.
16. Layout Manual (/manual):
   - Visual guide for two-sided methods, gripper/bleed/die-cut gaps, gang-runs, book formas, grain direction, and costing rules.

=== PRINTING PRESS ENGINEERING KNOWLEDGE (FROM PRESSFORMA HANDBOOK & MANUAL) ===
1. Three Standard Offset Press Machines (Golden Triangle: Plate Size > Max Sheet Size > Printable Area):
   - GTO (Crown / Small): Max sheet ~13x19 in (12.5x18 in), printable area ~12x17.5 in, plate ~13.5x19.5 in. Best for: visiting card gang-runs, cash memos, small leaflets, bill books, prescription pads, small runs. Paper usually cut from 20x30 or 23x36 full sheets.
   - Demai (Medium): Max sheet ~18x23 in (up to 18x24 in; exact half of a 23x36 full sheet!), printable area ~17.5x23.5 in, plate ~20.5x25.5 in. Best for: posters, 8-page book/magazine formas, folders, medium flyers, small cartons/boxes.
   - Double Demai (Full Demai / Large): Max sheet ~23x36 in (larger models up to 25x37 or 28x40 in), printable area ~22.5x35.5 in, plate ~28.5x35.5 in. Best for: 16-page book/diary formas, large wall calendars, packaging cartons, large shopping bags, big gang-runs.
   - Key rule: Printable area is ALWAYS smaller than sheet size because gripper (~10-12 mm) and side margins cannot be printed. Never design 23x36 artwork on a 23x36 sheet!
2. Three International Two-Sided Printing Methods:
   - Sheetwise (Separate front & back plates): Uses 2 plate sets (e.g., 4+4 = 8 plates), 1 gripper edge, flip paper Left <-> Right. Best for long runs, unequal front/back colours (e.g., 4+1), or odd/1-up layouts.
   - Work-and-Turn (1 plate, side flip): Front and back sit side-by-side on ONE plate set (4+4 = 4 plates -> halves plate cost!). Needs at least 2 columns. Print pass 1, flip paper Left <-> Right keeping the SAME gripper edge, print pass 2 on the same plate, then cut down the centre.
   - Work-and-Tumble / 2-Gripper (1 plate, top-bottom flip): Front and back sit top-and-bottom on ONE plate set (halves plate cost). Used for wide jobs that only fit 1 col x 2 rows. Flip paper Top <-> Bottom so the OPPOSITE edge enters the gripper on pass 2 -> requires gripper margin on BOTH top & bottom edges and exact square-trimmed sheets on a guillotine (1-2 mm size error causes misregistration).
3. Paper, GSM & Grain Direction:
   - GSM = Grams per Square Meter (weight/thickness). Common shop stocks: Offset/Writing paper 70-100 GSM (cash memos, book inside, letterheads), Art Paper 120-170 GSM (leaflets, brochures, magazine pages, shopping bags), Art Card 250-350 GSM (visiting cards, book covers, gift bags, mono cartons), Swedish / Duplex Board 250-400 GSM (sweet boxes, auto-lock boxes, packaging cartons), Kraft 120-250 GSM (eco bags/boxes).
   - Grain Direction: Always keep paper grain parallel to folds and book spines — folding against grain causes cracking and poor lay-flat. Practical test: fold softly both ways; the smoother, less resistant fold is WITH the grain.
   - Parent Sheet Sizes: Common market full sheets include 23x36 in (Double Demai), 25x36 / 25x37 in (Royal), 20x30 in (Double Crown), 28x40 in. Cutting 23x36 in half gives two 18x23 (Demai) press sheets.
4. Gripper, Bleed, Safety Zone & Die-Cut Gap:
   - Gripper Margin: 10-12 mm (~0.4-0.5 in) non-printable leading edge held by press teeth (always on the long edge entering the press; both top & bottom for Work-and-Tumble).
   - Bleed: 3 mm (~0.12 in) beyond trim on all sides; 6 mm gutter between two adjacent full-bleed jobs.
   - Safety Zone: Keep text/logos at least 3-5 mm inside trim.
   - Die-Cutting Gap: 3-4 mm between adjacent die blades (5-6 mm for heavy board) so the wooden die board does not crack.
5. Offset vs Digital & Costing Rules:
   - Offset vs Digital rule: 1-300 urgent pieces -> Digital press (no plate cost). 500-1,000+ pieces -> Offset press (much lower per-piece cost and sharper colour).
   - Offset Printing Charge Formula: Plates x 1,000-sheet impression blocks per plate (minimum 1,000 per plate; under 1,000 counts as full 1,000) x rate per 1,000. CTP plate cost is separate.
   - Make-ready Wastage: Add 3%-5% extra sheets (up to 7% for multi-colour / double-side / lamination / die-cut jobs).
   - Pre-press & Finishing: Always design in CMYK (not RGB); keep total ink below 300% to prevent set-off smudging; Matte/Gloss lamination covers the whole sheet with film while Spot UV coats only selected glossy highlights; thick saddle-stitch books experience Page Creep (inner pages push out); glue/perfect binding needs 2-3 mm spine milling gutter.
`;

type LocalHelpMatch = {
  reply: string;
  diagram: DiagramKey;
  suggestedRoute: SuggestedRoute;
};

/** Offline deterministic help matcher so app & printing questions still get rich answers without cloud AI. */
export function matchLocalHelpAnswer(raw: string, lang: "bn" | "en", pageContext?: string): LocalHelpMatch | null {
  const t = raw.toLowerCase();
  const bn = lang === "bn";

  // Two-sided printing methods
  if (/sheetwise|work[\s-]*and[\s-]*turn|work[\s-]*and[\s-]*tumble|2[\s-]*gripper|two[\s-]*side|both[\s-]*side|\u09B6\u09BF\u099F\u0993\u09DF\u09BE\u0987\u099C|\u09A6\u09C1\u0987\s*\u09AA\u09BE\u09B6|\u0997\u09CD\u09B0\u09BF\u09AA\u09BE\u09B0\s*2/i.test(raw)) {
    const onlySheetwise = /sheetwise|\u09B6\u09BF\u099F\u0993\u09DF\u09BE\u0987\u099C/i.test(raw) && !/turn|tumble|gripper|3|three|\u09A4\u09BF\u09A8/i.test(raw);
    const onlyTurn = /work[\s-]*and[\s-]*turn/i.test(raw) && !/sheetwise|tumble/i.test(raw);
    const onlyTumble = /work[\s-]*and[\s-]*tumble|2[\s-]*gripper/i.test(raw) && !/sheetwise|turn/i.test(raw);
    const diagram: DiagramKey = onlySheetwise ? "sheetwise" : onlyTurn ? "work_and_turn" : onlyTumble ? "work_and_tumble" : "two_sided_all";
    return {
      diagram,
      suggestedRoute: "/manual",
      reply: bn
        ? `### দুই পাশ ছাপার আন্তর্জাতিক ৩টি পদ্ধতি\n\nএকক জবে **দুইপাশ ছাপা** বাছলে নিচের ৩টি অপশন খুলে যায়:\n\n- **1. Sheetwise (আলাদা প্লেট):** সামনের জন্য আলাদা প্লেট, পিছনের জন্য আলাদা প্লেট (4+4 রঙে 8 প্লেট)। কাগজ বাম ↔ ডানে উল্টে একই গ্রিপারে ছাপা হয়। বড় অর্ডার, সামনে-পিছনে আলাদা রঙ (যেমন 4+1) বা বিজোড় ঘরের জন্য সেরা।\n- **2. Work-and-Turn (এক প্লেট, বাম-ডানে উল্টানো):** সামনে ও পিছন পাশাপাশি একই প্লেটে বসে (4+4 রঙে মাত্র 4 প্লেট — প্লেট খরচ অর্ধেক!)। কমপক্ষে ২ কলাম লাগে। একবার ছেপে কাগজ বাম ↔ ডানে উল্টে একই গ্রিপারে আবার ছাপুন, তারপর মাঝখানে কাটুন।\n- **3. Work-and-Tumble / 2-Gripper (এক প্লেট, উপর-নিচে উল্টানো):** চওড়া কাজে যখন ১ কলাম × ২ সারি ধরে তখন ব্যবহৃত হয়। ২য় ছাপায় উল্টো কিনারা গ্রিপারে ঢোকে বলে উপরে-নিচে দুই দিকেই গ্রিপার বাদ দিতে হয় এবং শিট একদম সমান কাটা থাকতে হয়।`
        : `### Three International Two-Sided Printing Methods\n\nWhen you select **Both-side printing** in Single Job or Gang, three methods appear:\n\n- **1. Sheetwise (Separate plates):** Uses separate front and back plates (4+4 = 8 plates), 1 gripper edge, flip Left ↔ Right. Safest for long runs, unequal colours (e.g. 4+1), or odd layouts.\n- **2. Work-and-Turn (1 plate, side flip):** Front and back sit side-by-side on one plate (4+4 = 4 plates — halves plate cost!). Needs at least 2 columns. Flip Left ↔ Right on the same gripper edge, print again, then cut down the centre.\n- **3. Work-and-Tumble / 2-Gripper (1 plate, top-bottom flip):** Used for wide jobs fitting 1 col × 2 rows. Because the opposite edge enters the gripper on pass 2, leave gripper margin on BOTH top and bottom edges and square-trim sheets accurately first.`,
    };
  }

  // Machines: GTO, Demai, Double Demai
  if (/\b(gto|demai|demi|double\s*demai|double\s*demi)\b|\u09A1\u09BF\u09AE\u09BE\u0987|\u09A1\u09C7\u09AE\u09BE\u0987|\u099C\u09BF\u099F\u09BF\u0993/i.test(raw)) {
    return {
      diagram: "machines_compare",
      suggestedRoute: "/settings",
      reply: bn
        ? `### GTO, Demai ও Double Demai মেশিনের পার্থক্য\n\n- **GTO (13×19 ইঞ্চি · প্রিন্ট এরিয়া ~12×17.5"):** ছোট মেশিন। ভিজিটিং কার্ডের গ্যাং-রান, ক্যাশ মেমো, ছোট লিফলেট, রিসিট ও প্রেসক্রিপশন প্যাডের জন্য সবচেয়ে সাশ্রয়ী।\n- **Demai (18×23 ইঞ্চি · প্রিন্ট এরিয়া ~17.5×23.5"):** মাঝারি মেশিন — 23×36 ফুল শিটের ঠিক অর্ধেক! পোস্টার, বই-ম্যাগাজিনের 8-পেজ ফর্মা, ফাইল ফোল্ডার ও ছোট-মাঝারি বক্সের জন্য দারুণ।\n- **Double Demai (23×36 ইঞ্চি · প্রিন্ট এরিয়া ~22.5×35.5"):** বড় মেশিন। বই-ডায়েরির 16-পেজ ফর্মা, বড় ওয়াল ক্যালেন্ডার, বড় শপিং ব্যাগ, কার্টন বক্স এবং অনেক কাজের বড় গ্যাং-রানের জন্য সেরা।\n\n**মনে রাখুন:** শিট সাইজ আর প্রিন্ট এরিয়া এক নয় — গ্রিপার (10–12 mm) ও মার্জিন বাদ দিয়ে প্রিন্ট এরিয়া সবসময় একটু ছোট হয়। আপনি **Settings** পাতা থেকে নিজের মেশিনের মাপ ও প্লেট/ছাপা রেট ঠিক করে নিতে পারবেন।`
        : `### GTO vs Demai vs Double Demai Offset Presses\n\n- **GTO (13×19 in · printable area ~12×17.5"):** Small press ideal for visiting card gang-runs, cash memos, small flyers, receipts, and pads.\n- **Demai (18×23 in · printable area ~17.5×23.5"):** Medium press — exact half of a 23×36 full sheet. Best for posters, 8-page book signatures, presentation folders, and small-to-medium boxes.\n- **Double Demai (23×36 in · printable area ~22.5×35.5"):** Large press for 16-page book/diary signatures, large wall calendars, packaging cartons, large shopping bags, and high-volume gang-runs.\n\n**Golden rule:** Printable area is always smaller than max sheet size because of gripper (10–12 mm) and side margins. You can edit machine sizes and plate/print rates anytime in **Settings**.`,
    };
  }

  // Gripper, Bleed, Die-cut Gap
  if (/\b(gripper|bleed|gutter|die[\s-]*cut\s*gap|safety\s*zone)\b|\u0997\u09CD\u09B0\u09BF\u09AA\u09BE\u09B0|\u09AC\u09CD\u09B2\u09BF\u09A1|\u09A1\u09BE\u0987[\s-]*\u0995\u09BE\u099F/i.test(raw)) {
    return {
      diagram: "gripper_bleed",
      suggestedRoute: "/manual",
      reply: bn
        ? `### গ্রিপার, ব্লিড, সেফটি জোন ও ডাই-কাট গ্যাপ\n\n- **গ্রিপার মার্জিন (10–12 mm / ~0.4–0.5"):** মেশিনের লোহার দাঁত কাগজের সামনের কিনারা ধরে টানে — এখানে কালি পড়ে না। Work-and-Tumble-এ উপর ও নিচ দুই দিকেই গ্রিপার বাদ যায়।\n- **ব্লিড (3 mm প্রতি পাশে):** রঙ কাটার দাগ পর্যন্ত থাকলে প্রতি পাশে 3 mm বাড়তি রাখুন; পাশাপাশি দুটি ব্লিড কাজের মাঝে মোট 6 mm গ্যাপ দিন।\n- **সেফটি জোন (3–5 mm):** জরুরি লেখা ও লোগো কাটার দাগের ভেতরে কমপক্ষে 3–5 mm দূরে রাখুন।\n- **ডাই-কাটিং গ্যাপ (3–4 mm, ভারী বোর্ডে 5–6 mm):** দুটি ডাই-ব্লেডের মাঝে এই গ্যাপ রাখলে ডাই-বোর্ডের কাঠ ভাঙে না।`
        : `### Gripper, Bleed, Safety Zone & Die-Cut Gap\n\n- **Gripper Margin (10–12 mm / ~0.4–0.5"):** Non-printable leading edge gripped by the press teeth. Work-and-Tumble reserves gripper on BOTH top and bottom edges.\n- **Bleed (3 mm per side):** Extend background colour 3 mm past trim; leave a 6 mm gutter between two adjacent full-bleed designs.\n- **Safety Zone (3–5 mm):** Keep text and logos at least 3–5 mm inside the trim line.\n- **Die-Cut Gap (3–4 mm, or 5–6 mm on heavy board):** Space between adjacent steel cutting rules so the die wood stays strong.`,
    };
  }

  // Paper Cutting section help
  if (/\b(cutting|paper\s*cut)\b|\u0995\u09BE\u099F\u09BF\u0982/i.test(raw) && !/\d+\s*x\s*\d+/i.test(raw)) {
    return {
      diagram: "none",
      suggestedRoute: "/cutting",
      reply: bn
        ? `### পেপার কাটিং (Paper Cutting) সেকশন কী?\n\nএটি একটি দ্রুত কাগজ কাটিং ক্যালকুলেটর (কোনো প্লেট বা ছাপার দাম ছাড়া)।\n\n- **কখন ব্যবহার করবেন:** বাজারের ফুল শিট (যেমন 23×36 ইঞ্চি) থেকে আপনার কাজের মাপ (যেমন 8.5×11 ইঞ্চি) কত পিস কাটবে এবং কত শতাংশ কাগজ অপচয় হবে তা মুহূর্তেই দেখতে।\n- **কীভাবে ব্যবহার করবেন:** ফুল শিটের মাপ আর আপনার পিসের মাপ লিখুন — অ্যাপ নিজেই সোজা ও ঘুরিয়ে বসিয়ে সবচেয়ে বেশি পিস বের হওয়ার কাটিং ছবি দেখিয়ে দেবে।`
        : `### What is the Paper Cutting section?\n\nPaper Cutting is a fast sheet-cutting optimizer (without plate/print costing).\n\n- **When to use:** Quickly check how many pieces of a finished size (e.g. 8.5×11 in) cut out of a market full sheet (e.g. 23×36 in), with waste percentage and rotation.\n- **How to use:** Enter full sheet size and piece size — PressForma compares straight vs rotated layouts and shows a visual cutting diagram.`,
    };
  }

  // Single Job help
  if (/single\s*job|ekok\s*job|\u098F\u0995\u0995\s*\u099C\u09AC/i.test(raw)) {
    return {
      diagram: "none",
      suggestedRoute: "/job?mode=single",
      reply: bn
        ? `### একক জব (Single Job) কীভাবে ব্যবহার করবেন?\n\nএকটা নির্দিষ্ট প্রিন্টিং কাজের (যেমন লিফলেট, ভিজিটিং কার্ড, শপিং ব্যাগ, অটো-লক বক্স, স্টিকার) পুরো খরচ বের করার মূল ক্যালকুলেটর হলো **একক জব**।\n\n1. **ধাপ ১ (কাজ):** কাজের নাম, পিস সংখ্যা, মাপ, **একপাশ নাকি দুইপাশ ছাপা** এবং রঙ সংখ্যা লিখুন।\n2. **ধাপ ২ (কাগজ ও মেশিন):** ফুল শিটের মাপ ও দাম আর মেশিন (GTO / Demai / Double Demai) ও রেট বাছুন।\n3. **ধাপ ৩ (কাটিং ও ছবি):** শিটে কত আপ (ups) বসবে আর অপচয় কত তা ছবি-সহ দেখুন।\n4. **ধাপ ৪ (হিসাব ও দাম):** কাগজ, প্লেট, ছাপা, দরকার হলে **পেস্টিং**, বাড়তি খরচ, লাভ/ভ্যাট যোগ করে PDF বা সেভ করুন।`
        : `### How to use Single Job\n\nUse **Single Job** whenever you are costing one printed item (leaflet, visiting card, shopping bag, auto-lock box, tuck box, sticker, poster).\n\n1. **Step 1 (Job):** Enter name, quantity, size, **Single-side vs Both-side**, and colour count.\n2. **Step 2 (Paper & Machine):** Pick full sheet size/price and press machine (GTO / Demai / Double Demai) with plate & print rates.\n3. **Step 3 (Cutting & Layout):** Compare cutting options, ups per sheet, waste %, and see the visual sheet plan.\n4. **Step 4 (Cost & Price):** Review full breakdown, toggle **Pasting?** if needed, add finishing extras & profit/VAT, then Save or download PDF.`,
    };
  }

  // Colour Laser / Photocopy help
  if (/colou?r\s*laser|\blaser\b|photo\s*copy|\u09B2\u09C7\u099C\u09BE\u09B0|\u09AB\u099F\u09CB\u0995\u09AA\u09BF/i.test(raw)) {
    return {
      diagram: "none",
      suggestedRoute: "/job?mode=laser",
      reply: bn
        ? `### কালার লেজার / ফটোকপি (Colour Laser) কীভাবে কাজ করে?\n\nঅল্প সংখ্যার (যেমন 10–300 কপি) দ্রুত কাজের জন্য **কালার লেজার / ফটোকপি** পাতা ব্যবহার করুন — এখানে কোনো প্লেট খরচ লাগে না, সরাসরি প্রতি শিট (এক পিঠ বা দুই পিঠ) রেটে হিসাব হয়।\n\n- **শিট কাজ (Sheet Job):** A4, A5, ভিজিটিং কার্ড, সার্টিফিকেট বা স্টিকারের মাপ ও কপি লিখলে অ্যাপ নিজেই শিটে কয় আপ বসবে এবং কয় শিট লাগবে তা বের করে।\n- **বই (Book):** মোট পৃষ্ঠা, কপি, সম্পূর্ণ রঙিন / সাদাকালো / মিক্সড পেজ, কভার, লেমিনেশন ও বাঁধাইয়ের খরচ একসাথে হিসাব করা যায়।\n- **কী লিখতে হয়:** পিসের মাপ, সংখ্যা (কপি), এক পিঠ নাকি দুই পিঠ, তারপর নিজের শিট সাইজ ও রেট বাছুন।`
        : `### How Colour Laser / Photocopy Works\n\nUse **Colour Laser / Photocopy** for short-run digital jobs (no CTP plate cost — priced per printed sheet for 1-side or 2-side).\n\n- **Sheet jobs:** Enter item size, quantity, and 1-side or 2-side — PressForma calculates ups per sheet, total sheets, and can pack multiple items onto shared sheets.\n- **Short-run books:** Enter page count, size, copies, colour / B&W / mixed pages, cover, spine, lamination, and binding.\n- **What to enter:** Item dimensions, copies, single/both sides, then select your paper and per-sheet rates.`,
    };
  }

  // Digital Print / Banner / Flex / PVC help
  if (/\b(banner|flex|pvc|vinyl|festoon|signboard|digital\s*print|roll\s*media)\b|\u09AC\u09CD\u09AF\u09BE\u09A8\u09BE\u09B0|\u09AB\u09CD\u09B2\u09C7\u0995\u09CD\u09B8|\u09AA\u09BF\u09AD\u09BF\u09B8\u09BF|\u09AD\u09BF\u09A8\u09BE\u0987\u09B2|\u09AB\u09C7\u09B8\u09CD\u099F\u09C1\u09A8|\u09A1\u09BF\u099C\u09BF\u099F\u09BE\u09B2\s*\u09AA\u09CD\u09B0\u09BF\u09A8\u09CD\u099F/i.test(raw)) {
    return {
      diagram: "none",
      suggestedRoute: "/job?mode=digital",
      reply: bn
        ? `### ডিজিটাল প্রিন্ট — ব্যানার / ফ্লেক্স / PVC স্টিকার কীভাবে কাজ করে?\n\nবড় মাপের ব্যানার, ফ্লেক্স, ফেস্টুন, PVC বা ভিনাইল স্টিকারের জন্য **ডিজিটাল প্রিন্ট** পাতা ব্যবহার করুন।\n\n- **কীভাবে হিসাব হয়:** চওড়া × উচ্চতা (ফুট বা ইঞ্চি) ও পিস সংখ্যা লিখলে মোট স্কয়ার ফিট বের হয়।\n- **রোল মিডিয়া ও নষ্ট:** রোলের চওড়া (যেমন 3 ft, 4 ft, 5 ft, সাধারণত 164 ft রোল) ও কেনা/বেচা স্কয়ার-ফিট দর দিলে রোল কত ফুট খরচ হবে, সাইড/শুরুর নষ্ট ও জোড়া (joint) ছবি-সহ দেখাবে।\n- **বোর্ড পেস্টিং:** চাইলে PVC বা ফোম বোর্ড পেস্টিং খরচও একসাথে যোগ করতে পারবেন।`
        : `### How Digital Print (Banner / Flex / PVC Sticker) Works\n\nUse **Digital Print** for wide-format PVC/Flex banners, vinyl stickers, festoons, and signboards.\n\n- **What to enter:** Width × Height (in feet or inches), quantity, roll width/media (standard 164 ft roll), and buy/sell per sq-ft rates.\n- **What it calculates:** Total square feet, customer sell price, roll media length consumed, load/side/gap waste, panel joints when wider than the roll, and optional PVC/foam board pasting.`,
    };
  }

  // Books & Notes / Ledger / Orders / Parties
  if (/books\s*&?\s*notes|hisaber\s*khata|ledger|khata|\u09B9\u09BF\u09B8\u09BE\u09AC\u09C7\u09B0\s*\u0996\u09BE\u09A4\u09BE|\u09A8\u09CB\u099F|\u0985\u09B0\u09CD\u09A1\u09BE\u09B0|\u09AA\u09BE\u09B0\u09CD\u099F\u09BF/i.test(raw) && !/\d+\s*x\s*\d+/i.test(raw)) {
    return {
      diagram: "none",
      suggestedRoute: "/books",
      reply: bn
        ? `### হিসাবের খাতা ও নোট (Books & Notes) কীভাবে কাজ করে?\n\nএটি আপনার প্রেসের দৈনন্দিন কাজ গুছিয়ে রাখার ড্যাশবোর্ড। এর ভেতরে আছে:\n\n- **অর্ডার (Orders):** কাস্টমারের চলমান কাজ, কাজের ধাপের চেকলিস্ট ও ছবি/ভিডিও সংরক্ষণ।\n- **পার্টি ও স্টাফ (Parties / Staff):** প্রতিটি কাস্টমার, সাপ্লায়ার বা কর্মীর নামে তারিখসহ নোট এবং প্রিন্টযোগ্য ইতিহাস।\n- **নোট (Notes):** ফোল্ডার করে দোকানের দরকারি নোট ও ছবি ক্লাউডে সেভ রাখা।\n- **কুইক টাস্ক ও আজকের কাজ:** দিনের জরুরি কাজের তালিকা মনে রাখা।`
        : `### How Books & Notes works\n\nBooks & Notes is PressForma's daily shop-management hub:\n\n- **Orders:** Track active customer jobs with production step checklists and photos/videos.\n- **Parties & Staff:** Keep dated notes, groups, and printable history per customer, vendor, or staff member.\n- **Notes:** Organize cloud notes and photos inside folders.\n- **Quick Tasks & Today:** Track urgent daily shop reminders.`,
    };
  }

  // Cash memo / quotation page help
  if (/\b(quotation|bill|invoice)\b|cash\s*memo\s*(page|section|ki|kivabe)|\u0995\u09CD\u09AF\u09BE\u09B6\s*\u09AE\u09C7\u09AE\u09CB.*(\u0995\u09C0|\u0995\u09BF\u09AD\u09BE\u09AC\u09C7|\u0995\u09C0\u09AD\u09BE\u09AC\u09C7)/i.test(raw)) {
    return {
      diagram: "none",
      suggestedRoute: "/quotation",
      reply: bn
        ? `### বিল / ক্যাশ মেমো ও কোটেশন পাতা\n\nকাস্টমারকে দেওয়ার জন্য প্রফেশনাল **Quotation** বা **Cash Memo** বানানোর জায়গা এটি।\n\n- কাস্টমারের নাম, ঠিকানা, আইটেম, পরিমাণ ও দর লিখুন — অথবা ভেতরের **AI Assist** দিয়ে লেখা/স্ক্রিনশট থেকে অটো পূরণ করুন।\n- শর্তাবলি (Terms) নিজের মতো বদলে **Draft / Final** সেভ করুন এবং সরাসরি **PDF ডাউনলোড** করুন।`
        : `### Bill / Cash Memo & Quotation\n\nCreate customer-ready **Quotations** and **Cash Memos** here.\n\n- Fill customer details and line items manually, or use the built-in **AI Assist** to read customer messages/screenshots automatically.\n- Customize terms, save as **Draft** or **Final**, and download a clean PDF.`,
    };
  }

  // GSM / Grain help
  if (/\b(gsm|grain\s*direction|paper\s*grain)\b|\u099C\u09BF\u098F\u09B8\u098F\u09AE|\u0997\u09CD\u09B0\u09C7\u0987\u09A8/i.test(raw) && !/\d+\s*x\s*\d+/i.test(raw)) {
    return {
      diagram: "none",
      suggestedRoute: "/manual",
      reply: bn
        ? `### কাগজের GSM ও গ্রেইন (Grain Direction) সহজ ব্যাখ্যা\n\n- **GSM কী?** Grams per Square Meter — এক বর্গমিটার কাগজের ওজন যত গ্রাম, তার GSM তত। GSM বাড়লে কাগজ সাধারণত বেশি মোটা ও শক্ত হয়।\n  - **70–100 GSM অফসেট:** ক্যাশ মেমো, বইয়ের ভেতরের পাতা, লেটারহেড।\n  - **120–170 GSM আর্ট পেপার:** লিফলেট, ব্রোশিওর, ম্যাগাজিন, শপিং ব্যাগ।\n  - **250–350 GSM আর্ট কার্ড / সুইডিশ বোর্ড:** ভিজিটিং কার্ড, বইয়ের কভার, মিষ্টির বক্স, অটো-লক বক্স।\n- **গ্রেইন ডিরেকশন:** ভাঁজ বা বইয়ের স্পাইন সবসময় কাগজের আঁশের (grain) সমান্তরালে রাখুন — উল্টো গ্রেইনে ভাঁজ করলে কাগজ ফেটে যায়।`
        : `### Paper GSM & Grain Direction Explained\n\n- **What is GSM?** Grams per Square Meter — higher GSM generally means thicker, stiffer stock:\n  - **70–100 GSM Offset:** Cash memos, book interiors, letterheads.\n  - **120–170 GSM Art Paper:** Flyers, brochures, magazine pages, shopping bags.\n  - **250–350 GSM Art Card / Swedish Board:** Visiting cards, book covers, sweet boxes, auto-lock cartons.\n- **Grain Direction:** Always run paper grain parallel to folds and book spines — folding against grain causes cracking.`,
    };
  }

  // Current page "what is this page?" question
  if (pageContext && PAGE_CONTEXT_INFO[pageContext] && /(?:ei\s*(?:page|section)|this\s*(?:page|section)|what\s*is\s*this|\u098F\u0987\s*\u09AA\u09BE\u09A4\u09BE|\u098F\u0987\s*\u09B8\u09C7\u0995\u09B6\u09A8|\u098F\u099F\u09BE\s*\u0995\u09C0)/i.test(t)) {
    const info = PAGE_CONTEXT_INFO[pageContext];
    return {
      diagram: "none",
      suggestedRoute: "",
      reply: bn
        ? `### আপনি এখন আছেন: ${info.label}\n\n${info.summary}\n\nএই পাতার কোনো নির্দিষ্ট বোতাম বা হিসাব বুঝতে চাইলে সরাসরি জিজ্ঞেস করুন!`
        : `### Current Page: ${info.label}\n\n${info.summary}\n\nAsk me about any field or button here and I'll walk you through it step by step.`,
    };
  }

  return null;
}