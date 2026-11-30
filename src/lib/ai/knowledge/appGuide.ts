// PressForma domain knowledge + complete app guide for the AI assistant.
// Kept in crisp English so AI models respond natively in Bangla, Banglish, or English
// matching the user's message, while keeping englishCoverage clean.
import { matchFinishingOrCalendarHelp } from "./finishingGuide";
import { formatLiveTrialSummary, type LiveAppContext } from "./liveAppContext";

/** Convert all Bengali (০-৯) and other regional digits to English ASCII digits (0-9), preserving all other text. */
export function toEnglishDigits(raw: string): string {
  return (raw || "")
    .replace(/[\u09E6-\u09EF]/g, (ch) => String(ch.charCodeAt(0) - 0x09e6))
    .replace(/[\u0966-\u096F]/g, (ch) => String(ch.charCodeAt(0) - 0x0966))
    .replace(/[\u0660-\u0669]/g, (ch) => String(ch.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (ch) => String(ch.charCodeAt(0) - 0x06f0));
}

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
  "/",
  "/signin",
  "/register?region=bd",
  "/register?region=intl",
  "/plans",
  "/about",
  "/terms-privacy",
  "/contact",
  "/job",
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
  "/quick-tasks",
  "/today",
  "/quotes",
  "/recycle-bin",
  "/settings",
  "/market-rates",
  "/manual",
  "/manual#costing",
  "/manual#machines-basics",
  "/manual#worked-examples",
  "/manual#calendar-guide",
  "/manual#lamination",
  "/manual#foil-emboss",
  "/manual#die-cutting",
  "/manual#pasting",
  "/manual#binding",
  "/manual#extra-costs",
  "/account",
  "/memory-usage",
] as const;

export type SuggestedRoute = (typeof SUGGESTED_ROUTES)[number];

export const ROUTE_LABELS: Record<Exclude<SuggestedRoute, "">, { en: string; bn: string }> = {
  "/": { en: "Open Home Page", bn: "হোম পাতা খুলুন" },
  "/signin": { en: "Open Sign In Page", bn: "লগইন পাতা খুলুন" },
  "/register?region=bd": { en: "Register (Bangladesh)", bn: "রেজিস্ট্রেশন করুন (বাংলাদেশ)" },
  "/register?region=intl": { en: "Register (International)", bn: "রেজিস্ট্রেশন করুন (আন্তর্জাতিক)" },
  "/plans": { en: "View Plans & Pricing", bn: "প্ল্যান ও দাম দেখুন" },
  "/about": { en: "Read About PressForma", bn: "আমাদের সম্পর্কে পড়ুন" },
  "/terms-privacy": { en: "Read Terms, Privacy & Refund", bn: "শর্ত, গোপনীয়তা ও রিফান্ড পড়ুন" },
  "/contact": { en: "Open Contact Page", bn: "যোগাযোগ পাতা খুলুন" },
  "/job": { en: "Open Job Calculators", bn: "জব ক্যালকুলেটর খুলুন" },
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
  "/books": { en: "Open Orders & Notes", bn: "হিসাবের খাতা ও নোট খুলুন" },
  "/orders": { en: "Open Orders", bn: "অর্ডার তালিকা খুলুন" },
  "/parties": { en: "Open Parties / Staff", bn: "পার্টি ও স্টাফ খুলুন" },
  "/notes": { en: "Open Notes", bn: "নোট খুলুন" },
  "/quick-tasks": { en: "Open Quick Tasks", bn: "কুইক কাজ খুলুন" },
  "/today": { en: "Open Today's Tasks", bn: "আজকের কাজ খুলুন" },
  "/quotes": { en: "Open Saved Work", bn: "সেভ করা কাজ খুলুন" },
  "/recycle-bin": { en: "Open Recycle Bin", bn: "রিসাইকেল বিন খুলুন" },
  "/settings": { en: "Open Settings", bn: "সেটিংস খুলুন" },
  "/market-rates": { en: "Open Market Rates", bn: "বাজার দর খুলুন" },
  "/manual": { en: "Open Layout Manual", bn: "লেআউট ম্যানুয়াল খুলুন" },
  "/manual#costing": { en: "Read Plate & Print Costing", bn: "প্লেট ও ছাপার হিসাব পড়ুন" },
  "/manual#machines-basics": { en: "Read Machines & Plates Guide", bn: "মেশিন ও প্লেট গাইড পড়ুন" },
  "/manual#worked-examples": { en: "See Worked Examples", bn: "হিসাবের উদাহরণ দেখুন" },
  "/manual#calendar-guide": { en: "Read Calendar Guide", bn: "ক্যালেন্ডার গাইড পড়ুন" },
  "/manual#lamination": { en: "Read Lamination Guide", bn: "ল্যামিনেশন গাইড পড়ুন" },
  "/manual#foil-emboss": { en: "Read Foil & Emboss Guide", bn: "ফয়েল ও এমবস গাইড পড়ুন" },
  "/manual#die-cutting": { en: "Read Die-Cutting Guide", bn: "ডাই-কাটিং গাইড পড়ুন" },
  "/manual#pasting": { en: "Read Pasting Guide", bn: "পেস্টিং গাইড পড়ুন" },
  "/manual#binding": { en: "Read Binding Guide", bn: "বাঁধাই গাইড পড়ুন" },
  "/manual#extra-costs": { en: "Read Extra Costs Guide", bn: "খরচ বসানোর নিয়ম পড়ুন" },
  "/account": { en: "Open My Account", bn: "মাই অ্যাকাউন্ট খুলুন" },
  "/memory-usage": { en: "Open Storage & Backup", bn: "মেমোরি ও ব্যাকআপ খুলুন" },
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
    summary: "Wall calendar (1/3/4/6/12 quick leaf buttons, front-only vs front-and-back, top sheet on same/other paper) & Desk calendar (1/2/3/4/6 months per side or Custom ring sheets, Cover & Year toggles, auto Sheetwise vs Work-and-Turn comparison, 180-degree flip guidance).",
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
    summary: "Create customer-ready Bills, Cash Memos, and Quotations: starts clean, remembers your shop header & uploaded signature, imports lines directly from any job calculator, includes AI Assist (reads text/screenshots), supports Paid/Due amounts and editable terms, saves as Draft or Final, shares to WhatsApp, opens an Order directly, and downloads PDF (PDF download never alters Draft/Final stage). Red Reset clears the form.",
  },
  "books": {
    label: "Orders & Notes (/books)",
    summary: "Daily shop management hub linking Quick Tasks (urgent to-dos with deadlines & filters), Order Book (production tracking per product with notes, photos/videos & customizable step checklists), Staff & Parties Ledger (dated written entries & printable history), Cloud Notes (folder/group organized text, photos, audio, video), and Today's Tasks.",
  },
  "orders": {
    label: "Orders (/orders)",
    summary: "Track live customer production orders: add multiple products per order, attach detailed job notes and photos/videos per product, and check off production steps (14 default press stages: Design, Proof, Plate, Print, Lamination, Foil, Emboss, Spot UV, Die Cutting, Binding, Sewing, Cutting, Packing, Delivery — plus you can add/edit/remove your own custom steps anytime).",
  },
  "parties": {
    label: "Parties & Staff (/parties)",
    summary: "Staff, customer, supplier & other accounts ledger: organize people into groups, record multiple dated written notes/entries under each person (work notes, advances/salary notes, supplier instructions), and print a clean history sheet anytime.",
  },
  "notes": {
    label: "Notes (/notes)",
    summary: "Folder- and group-organized cloud notebook for any product specs, paper measurements, formulas, client notes, photos, audio clips, or videos. Deleted notes and folders stay recoverable in Recycle Bin for 30 days.",
  },
  "quick-tasks": {
    label: "Quick Tasks (/quick-tasks)",
    summary: "Fast daily shop checklist: add quick tasks with title, details, and optional due date/time; filter by All, Running, Due Soon, or Overdue; reorder priorities up/down; tap the circle to mark done (done items auto-clear after 30 days).",
  },
  "today": {
    label: "Today's Tasks (/today)",
    summary: "Overview of today's due orders and tasks.",
  },
  "quotes": {
    label: "Saved Work (/quotes)",
    summary: "Browse all saved calculations & Cash Memos grouped by work type (Single Job, Auto Layout, Manual Gang, Magazine, Diary, Calendar, Digital Print, Colour Laser, Blank, Cash Memo) and filter by Draft/Final. Opening a saved item opens a fresh working tab so the original saved record stays safe. Deleting sends it to Recycle Bin for 30 days.",
  },
  "recycle-bin": {
    label: "Recycle Bin (/recycle-bin)",
    summary: "Holds deleted calculations, Cash Memos, notes, and note folders safely for 30 days. Tap Restore to bring any item right back where it was, or delete permanently / empty bin.",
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
    summary: "Visual shop-floor guide covering 3 two-sided methods, gripper/bleed/die-cut gaps, gang-runs, book formas, grain, beginner offset machines & plates, worked leaflet/cash-memo examples, Wall/Desk calendar guide, lamination per sq inch, foil/emboss blocks, die-cutting, pasting, binding, and Extra Cost boxes.",
  },
  "account": {
    label: "My Account (/account)",
    summary: "Manage profile & contact details, password, 4-digit Area PIN locks (to protect sensitive sections on shared shop devices), full ZIP data backup/restore (notes, orders, staff/parties, memos with media), subscription status, and support requests.",
  },
  "memory-usage": {
    label: "Storage Usage (/memory-usage)",
    summary: "View how many MB/GB your saved records, photos, videos, and Recycle Bin use across your cloud account.",
  },
};

/** Complete PressForma app + printing press knowledge injected into AI prompts. */
export const PRESSFORMA_KNOWLEDGE_PROMPT = `
=== PRESSFORMA APP COMPLETE GUIDE (YOU ARE BUILT SPECIFICALLY FOR THIS APP) ===
PressForma is a commercial offset printing & packaging estimation, imposition, cutting, quotation, and shop-management app. Even a complete beginner or competition judge who has never worked in a printing press must be able to understand any feature through your clear, friendly, step-by-step explanations with concrete examples.

FOUNDER & OWNERSHIP (VERIFIED FACT — NEVER INVENT ANY OTHER NAME):
- PressForma was founded and created by **Inan Mohammad**.
- Whenever anyone asks who is the founder, owner, creator, or maker of PressForma, ALWAYS answer **Inan Mohammad**. NEVER guess, invent, or mention any other person's name!

ACCOUNT CREATION, SIGN-IN, VERIFICATION, TRIAL & SUBSCRIPTION (EXACT REAL FLOW — NEVER INVENT OTHER LOGIN METHODS):
- OPEN BROWSING: All calculators (/job, /cutting, /quotation, /ai-estimator, /settings, /manual) open directly with NO login lock! Anyone (including visitors & hackathon judges) can calculate, ask AI, and download PDFs immediately.
- 1-CLICK GUEST ACCOUNT (SEPARATE IDENTITY): To save work to the cloud or open Saved Work, Orders, Notes, Staff Book, Recycle Bin, Market Rates, or Account without registering first, tap "Start as Guest (1-Click)" on /signin or when clicking Save. PressForma immediately creates a separate real guest identity with a unique email and password (plus Copy buttons) and activates the same free trial (from LIVE_APP_SETTINGS) with no email verification wait. Save/copy the guest email and password to sign back in later from any browser and view all saved work!
- PERMANENT ACCOUNT (EMAIL + PASSWORD ONLY): PressForma uses EMAIL + PASSWORD sign-in ONLY (plus 1-click Guest). There is NO "Login with Google" button and NO SMS/OTP phone login. NEVER mention Google login or phone OTP!
- How to create a permanent account step-by-step:
  1. Open the Sign In page (/signin) — or tap "Plans & Pricing" (/plans).
  2. Under "New to PressForma?", pick your region:
     * From Bangladesh -> Register (/register?region=bd)
     * Outside Bangladesh / International -> Register (/register?region=intl)
  3. Fill out the registration form: Full Name, Business Name, Country, City/Address/ZIP (optional), Email (required), Phone / WhatsApp (optional), Password (minimum 8 characters), Confirm Password, and tick the Terms/Privacy/Refund agreement checkbox.
  4. Submit the form. PressForma sends an email verification link to your inbox (check Spam/Junk too; a Resend button is shown on screen if needed).
  5. Open your email and click the verification link (opens /verified). As soon as your email is verified, your account and FREE TRIAL activate automatically!
  6. Return to Sign In (/signin) and log in with your email and password.
- Free Trial Duration: ALWAYS report the exact trial length from LIVE_APP_SETTINGS if provided in this turn. NEVER invent or hardcode a trial duration if LIVE_APP_SETTINGS does not specify it — tell the user to check /plans for the current trial length.
- Forgot Password: On /signin, click "Forgot password?", enter your email, click "Send reset link", open the email link (/reset-password), and set a new password.
- Plans & After Trial (/plans): Monthly subscription plans are listed on /plans. To renew/continue after the free trial, contact PressForma on WhatsApp (+8801850880083) or email (pressforma.online@gmail.com) — in Bangladesh via bKash/Nagad/bank, and internationally via the Plans / contact options. If a trial or subscription expires, the account switches to read-only mode so saved data stays visible and safe (never deleted) until renewed.

PUBLIC PAGES & SITE POLICIES:
- Home Page (/): Features the PressForma hero, quick work-type cards, featured PressForma AI Assistant card, key benefits & features overview, printing press explanation, tutorial videos, and the built-in FAQ section (FAQ lives inside Home, not a separate page). First-time visitors also see a short bilingual disclaimer popup reminding them to verify final prices/production.
- About Us (/about): Introduces PressForma, who it is built for (press owners, operators, packaging businesses), all costing & daily management solutions, the 4-step workflow, and the calculation-aid disclaimer.
- Terms, Privacy & Refund Policy (/terms-privacy; /refund-policy redirects to /terms-privacy#refund): One combined policy page covering usage terms, data protection, authorized admin access (limited strictly to account support, payment verification, maintenance, and security — never misused or shared with third parties), visitor analytics/cookies, 30-day subscription terms, and individual case-by-case refund review (contact via WhatsApp or email with account email and issue details).
- Contact (/contact): Official PressForma support channels — WhatsApp/Phone +8801850880083, email pressforma.online@gmail.com, office in Dhaka, Bangladesh.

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
   - Market rule for Colour Laser / Photocopy: Unlike offset printing, there are NO CTP plates and NO 1,000-impression minimum — shops price per printed sheet (separate 1-side rate vs 2-side/duplex rate, and separate Colour vs B&W rates).
   - Supports two part types: (a) Sheet jobs (visiting cards, flyers, certificates, stickers on A4/A3/12x18/13x19 sheets — automatically calculates ups per sheet, compares papers, and can pack multiple items together onto shared sheets or keep them separate); (b) Short-run Books (total pages, copies, colour / B&W / mixed specific colour page numbers, duplex, cut or folded spreads, cover with automatic spine & bleed calculation, lamination, creasing, and pin/glue binding).
   - You can save your laser paper sizes & per-sheet rates once in Settings so they fill in automatically, OR pick "Custom size/price" and type them manually anytime.
6. Digital Print — Banner / Sticker (/job?mode=digital):
   - For wide-format printing: PVC/Flex banners, vinyl/clear stickers, festoons, roll-up/X-banners, and signboards. Supports Foot, Inch, or CM units.
   - IMPORTANT DISTINCTION — Non-Shopkeeper (no own banner machine) vs Machine Owner:
     * If you do NOT own a banner printer (just quoting a customer or outsourcing): You do NOT need to enter roll width, roll length (164 ft), or media buy rate! Leave the collapsible "Media & Roll (optional — for machine owners)" box closed/empty. Simply enter Width x Height, Quantity, and "Customer rate per sq ft" -> PressForma calculates Total sq ft x Customer rate instantly.
     * If you DO own a wide-format banner machine: Open the optional "Media & Roll" section, pick saved media or type roll width (e.g. 3, 4, 5, 6, 8, 10 ft), roll length (standard 164 ft), and media buy rate per sq ft. PressForma calculates roll media used, start/side/gap waste, recommends the most economical roll width, detects panel joints when a job is wider than the roll, and lets you optionally add PVC/foam board pasting (with board layout drawing & board cost).
7. Magazine / Book (/job?mode=magazine):
   - For multi-page books, magazines, catalogues, souvenirs. Calculates 4/8/16/32-page signatures (formas), cover + inner sections, saddle-stitch vs glue binding, and page creep.
8. Diary / Notebook (/job?mode=diary):
   - For diaries, notebooks, exercise khata with ordered parts (ruled inner pages, colour inserts, cover) and design reuse.
9. Calendar (/job?mode=calendar):
   - Wall Calendar: Pick page size, copies, leaf count (quick buttons: 1, 3, 4, 6, 12 leaves — e.g. 6 leaves both sides = 12 months, or 12 leaves front-only = 12 months), Front-only vs Front-and-back, front/back colours, and Top sheet? (No / Yes — same paper adds +1 leaf e.g. 12->13 / Yes — other paper like art card priced separately in Step 6).
   - Desk Calendar: Pick "How many months on one side?" buttons: 1, 2, 3, 4, or 6 months, or "Custom" to type exact ring sheets. Toggle "Cover side at the start" and "Year page at the end". Each month design prints twice so both sides of the desk see it; physical ring sheets = ceil(printed sides / 2): with cover+year, 1 mo/side = 13 sheets (26 sides), 2 mo = 7 sheets (14 sides), 3 mo = 5 sheets (10 sides), 4 mo = 4 sheets (8 sides), 6 mo = 3 sheets (6 sides). Ring-bound desk backs are imposed 180 degrees upside down so they read upright when flipped.
   - Two-sided calendars automatically compare Sheetwise and Work-and-Turn on every machine and pick the cheapest card (user can tap any other card to switch).
10. Blank Calculation (/job?mode=blank):
   - Quick unprinted board/paper cutting & material costing without plates or printing charges.
11. Spine Calculator (/job?mode=spine):
   - Calculates book spine width (mm/in) from page count, paper GSM, and cover thickness for designers (no pricing).
12. Bill / Cash Memo & Quotation (/quotation):
   - Starts blank (no fake shop name) and remembers your own shop header (name, address, phone, optional trade license) and uploaded signature image for future bills.
   - Three fast ways to fill a memo:
     * Manual entry, OR
     * 1-click import directly from any PressForma job calculator, OR
     * Built-in AI Assist buttons (two separate buttons right on the Cash Memo page):
       1) Customer "AI Assist" button: when busy, paste a messy customer message/name/phone/address or upload a screenshot — AI automatically extracts and fills the Customer Name, Phone, Company, and Address fields!
       2) Items "AI Assist" button: paste an unorganized list of ordered items or a screenshot — AI cleans and arranges every product description, quantity, unit, and rate directly into the bill rows!
   - Supports Paid (advance/received) and Due balance rows, plus editable English Terms lines at the bottom.
   - Draft vs Final Save: tap "Save Draft" to store an in-progress memo/quotation in Saved Work so you can edit it later; tap "Save Final" when confirmed. Simply downloading the PDF NEVER changes Draft/Final stage — only pressing the Save buttons does.
   - "Send to order book — money received/paid" button (right below the Save/PDF buttons): turns the Cash Memo/Quotation directly into an active production Order in the Order Book (/orders) with all product lines copied over so you can track every press stage without retyping!
   - Red "Reset" button clears the form for a fresh memo; you can also share via WhatsApp or download a clean PDF.
13. Saved Work (/quotes) & Recycle Bin (/recycle-bin):
   - Saved Work stores every calculation (Single Job, Auto Layout, Manual Gang, Magazine, Diary, Calendar, Digital Print, Colour Laser, Blank) and Cash Memo neatly filtered by category and Draft/Final status.
   - Opening a saved calculation launches a fresh working tab so the saved original is never accidentally overwritten.
   - Recycle Bin keeps any deleted calculation, Cash Memo, Note, or Note Folder for 30 days — you can Restore any item back to its exact place with 1 tap, or permanently delete / empty the bin.
14. Orders & Notes (/books) — Complete Shop-Floor & Office Management:
   - Quick Tasks (/quick-tasks): Fast daily to-do list for urgent shop jobs. Add title, details, and optional due date/time; filter by All, Running, Due Soon, or Overdue; reorder priorities up/down; tap the circle to mark finished (completed tasks auto-clean after 30 days).
   - Order Book (/orders): Full production tracking for every customer order. Each order holds one or more products; every product can store its own detailed production notes, proof/reference photos or videos, AND an interactive Production Steps Checklist.
     * Default 14 printing production steps: Design, Proof, Plate, Print, Lamination, Foil, Emboss, Spot UV, Die Cutting, Binding, Sewing, Cutting, Packing, Delivery.
     * Shop owners can freely edit the step list — add custom steps (e.g., Eyelet, Numbering, Creasing, Spiral) or remove unused steps, and tick each step as it finishes to track exact live job status!
   - Staff & Parties Ledger (/parties): Dedicated ledger for staff members, customers, suppliers, and others. Organize people into groups, add multiple dated written entries/notes under each person (work log, salary/advance notes, special instructions, history), search anytime, and generate a clean printable history sheet.
   - Cloud Notes (/notes): Organize notes inside folders and groups for anything — product specifications, custom box/bag measurements, paper formulas, client preferences, written notes, photos, audio voice notes, or work videos. Deleted notes/folders stay in Recycle Bin for 30 days.
   - Today's Tasks (/today): Quick daily view of orders and tasks due today.
15. Settings (/settings), Market Rates (/market-rates), Backup, PIN Lock & Storage (/account, /memory-usage):
   - Settings (Set Once, Use Everywhere — OR Type Manually): Configure machines (GTO 13x19, Demai 18x23, Double Demai 23x36 or custom), plate & printing rates, paper sheet presets, standard product sizes, colour laser rates, digital media/boards, default press extras (spare sheets, gripper, margin, gap — auto-seeded only in Single Job, Auto Layout, and Manual Gang, while Magazine/Diary/Calendar stay manual), extra-cost presets, and currency symbol. Once saved in Settings, every calculator lets you pick them in 1 click — AND if you want a custom one-off measurement or price on any calculator, simply select "Custom size/price" and type directly without touching Settings!
   - Market Rates: Reference central rates for paper, boards, digital roll media, and finishing that members can copy into their own Settings.
   - Security & Backup: Set 4-digit Area PIN locks on sensitive sections on shared shop devices; inspect MB/GB cloud storage usage; download a complete folder-organized ZIP backup (Notepad .txt + photos/media + restore file) of Notes, Orders, Staff/Parties, and Cash Memos and restore anytime.
16. Layout Manual (/manual) & PressForma AI Assistant (/ai-estimator):
   - Layout Manual: Visual shop-floor guide for two-sided methods, gripper/bleed/die-cut gaps, gang-runs, book formas, grain direction, and costing rules.
   - PressForma AI Assistant: Hybrid AI assistant (on-device + Firebase cloud) — ask any question about PressForma tools or printing rules in Bangla, Banglish, or English by typing or voice, or describe any job to get instant layout sizes, sheet fit, and one-click calculator handoff.

=== PRINTING PRESS ENGINEERING KNOWLEDGE (FROM PRESSFORMA HANDBOOK & MANUAL) ===
1. Three Standard Offset Press Machines (used as standard learning references; shops can customize sizes & rates in Settings):
   - GTO (Crown / Small): Max sheet ~13x19 in (12.5x18 in), printable area ~12x17.5 in, plate ~13.5x19.5 in. Best for: visiting card gang-runs, cash memos, small leaflets, bill books, prescription pads, small runs. Paper usually cut from 20x30 or 23x36 full sheets.
   - Demai (Medium): Max sheet ~18x23 in (up to 18x24 in; exact half of a 23x36 full sheet!), printable area ~17.5x23.5 in, plate ~20.5x25.5 in. Best for: posters, 8-page book/magazine formas, folders, medium flyers, small cartons/boxes.
   - Double Demai (Full Demai / Large): Max sheet ~23x36 in (larger models up to 25x37 or 28x40 in), printable area ~22.5x35.5 in, plate ~28.5x35.5 in. Best for: 16-page book/diary formas, large wall calendars, packaging cartons, large shopping bags, big gang-runs.
   - Plates & Colours Rule: Every machine needs its own CTP plate size and price (a GTO plate cannot fit Demai/Double Demai). Each ink colour needs 1 plate: 1 colour = 1 plate, 2 colours = 2 plates, full-colour CMYK = 4 plates per side (4+4 Sheetwise = 8 plates; 4+4 Work-and-Turn / Work-and-Tumble = 4 plates).
   - Key rule: Printable area is ALWAYS smaller than sheet size because gripper (~10-12 mm) and side margins cannot be printed.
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
6. Post-Press Finishing, Pasting, Binding & Extra Cost Boxes (IMPORTANT — always label any sample rate as "example only — set your own shop rate" and NEVER invent a final customer price):
   - Lamination (per square inch): Formula = Sheet W (in) x Sheet H (in) x Sheet count x Rate per sq inch. Example only: 18x23 in = 414 sq in; 1,000 sheets at 0.005/sq in = 2,070. Matte = smooth glare-free finish; Gloss = shiny; Spot UV = glossy highlight on selected areas only.
   - Foil & Emboss (two separate costs): (1) One-time metal Block Making = Block W (in) x Block H (in) x rate per sq inch (small blocks may have a minimum fee; reusable on repeat orders); (2) Running / stamping ("mara") charge = per 1,000 impressions (min 1,000) or per piece. Example only: 3x2 in logo = 6 sq in block + 2 blocks of stamping for 2,000 sheets.
   - Die-Cutting (two separate costs): (1) One-time Die ("Dies") Making = wooden die board with steel cutting & creasing rules (reusable on repeat orders); (2) Die-cutting running ("mara") charge = per 1,000 sheets (min 1,000) or per piece. Keep 3-4 mm gap (5-6 mm on heavy board) between steel rules.
   - Pasting: Board pasting labour = Printed sheets x Joins (layers joined) x Pasting rate per sheet (+ backing board paper cost). In Single Job, toggle "Pasting?" to calculate backing sheets and pasting labour automatically; for box/bag flap gluing, add a line in Extra Costs.
   - Binding Types: Saddle-Stitch/Pinning (8-64 page booklets, brochures, watch Page Creep), Perfect/Glue Binding (thicker books/catalogues, 2-3 mm inner spine gutter), Section Sewing/Hardcover (diaries, textbooks, strongest durability), Spiral/Wire-O (360-degree flat lay for desk calendars, notebooks, menus).
   - Where to enter finishing costs in PressForma: Every calculator has an Extra Costs section ("Add cost") with a "Pick from Settings..." dropdown grouped into Lamination, Foil & Emboss, Die & Cutting, Binding, and Other, plus 4 multiply boxes [ ] x [ ] x [ ] x [ ] = [Total] (filled boxes multiply automatically, or leave blank and type a fixed Total directly).
7. Worked Teaching Examples (use concrete walkthroughs when beginners/judges ask how offset costing works; label sample rates as examples only):
   - Example A (Leaflet 5.5 x 8.5 in, 4,000 pcs, 4-colour 1-side): Cut 23x36 parent sheet into 4 pieces -> 11.5x18 in press sheet (fits GTO 13x19). Fits 4 ups per piece (2x2 = 11x17 in, room for gripper & trim). Press sheets = 4,000 / 4 = 1,000 (+ spare) -> 250 full 23x36 sheets (+ spare). 4 colours = 4 plates; 1,000 sheets = 1 block -> Printing charge = 4 plates x 1 block x shop rate per 1,000 (plate cost separate).
   - Example B (Cash Memo 7 x 10 in, 2,000 sheets, 1-colour): Cut 23x36 into 2 pieces -> 18x23 (Demai) fits 4 ups -> 2,000 / 4 = 500 press sheets (250 full sheets); or cut into 4 for GTO -> 2 ups. Under 1,000 still bills as 1 full block -> 1 plate x 1 block x rate + numbering, perforation & binding.

HELP ANSWER STYLE:
- End every help explanation with a short, warm follow-up question or practical next-step suggestion in the user's language (Bangla or English) so judges and beginners naturally discover more features.
`;

type LocalHelpMatch = {
  reply: string;
  diagram: DiagramKey;
  suggestedRoute: SuggestedRoute;
};

/** Offline deterministic help matcher so app & printing questions still get rich answers without cloud AI. */
export function matchLocalHelpAnswer(
  raw: string,
  lang: "bn" | "en",
  pageContext?: string,
  liveCtx?: LiveAppContext,
): LocalHelpMatch | null {
  const hit = findLocalHelpAnswer(raw, lang, pageContext, liveCtx);
  if (!hit) return null;
  return { ...hit, reply: toEnglishDigits(hit.reply) };
}

function findLocalHelpAnswer(
  raw: string,
  lang: "bn" | "en",
  pageContext?: string,
  liveCtx?: LiveAppContext,
): LocalHelpMatch | null {
  const t = raw.toLowerCase();
  const bn = lang === "bn";

  // Founder / Owner / Creator of PressForma
  if (/\b(founder|co[\s-]*founder|creator|maker)\b|(?:who\s*(?:made|created|built|founded|owns|developed|invented)\s*(?:this|the\s*app|pressforma)?)|(?:app|pressforma)\s*(?:er\s*)?(?:founder|owner|creator|malik|maliker)|প্রতিষ্ঠাতা|ফাউন্ডার|মালিক(?:ের\s*নাম)?|কে\s*(?:বানিয়েছে|বানিয়েছে|তৈরি\s*করেছে|বানাইছে|বানালো)/i.test(raw)) {
    return {
      diagram: "none",
      suggestedRoute: "/about",
      reply: bn
        ? `### PressForma-র প্রতিষ্ঠাতা\n\n**PressForma**-র প্রতিষ্ঠাতা ও নির্মাতা হলেন **Inan Mohammad**।\n\nপ্রিন্টিং প্রেস ও প্যাকেজিং ব্যবসার দৈনন্দিন কাগজ, প্লেট, ছাপা, লেআউট, ক্যাশ মেমো ও অর্ডার পরিচালনার কাজ সহজ করার জন্য তিনি PressForma তৈরি করেছেন।\n\nPressForma-র কোনো ক্যালকুলেটর বা ফিচার সম্পর্কে জানতে চান?`
        : `### Founder of PressForma\n\n**PressForma** was founded and created by **Inan Mohammad**.\n\nIt was built to simplify daily commercial printing & packaging estimation, sheet layouts, quotations, and shop management.\n\nWould you like to explore any PressForma calculator or feature?`,
    };
  }

  // Account creation, registration, sign-in, email verification, trial & forgot password
  if (/(?:account\s*(?:kivabe|kibhabe|kemne|khulb|banab|create|open|make)|how\s*to\s*(?:create|open|make|register|sign\s*up)\s*(?:an?\s*)?account|\b(?:guest|register|registration|sign\s*up|signup|sign\s*in|signin|log\s*in|login|free\s*trial|trial|verify\s*email|email\s*verif|forgot\s*password|reset\s*password)\b|অ্যাকাউন্ট\s*(?:কীভাবে|কিভাবে|খুল|তৈরি|বানা)|গেস্ট|রেজিস্ট্রেশন|সাইন\s*আপ|লগইন|ইমেইল\s*ভেরিফাই|ভেরিফিকেশন|ট্রায়াল|পাসওয়ার্ড\s*ভুলে)/i.test(raw)) {
    const trialText = formatLiveTrialSummary(liveCtx, bn);
    return {
      diagram: "none",
      suggestedRoute: "/signin",
      reply: bn
        ? `### PressForma ব্যবহার, ১-ক্লিক গেস্ট ও স্থায়ী অ্যাকাউন্টের নিয়ম\n\n- **সব পাতা সরাসরি খোলা:** কোনো লগইন ছাড়াই এখনই সব ক্যালকুলেটর, AI অ্যাসিস্ট্যান্ট, ক্যাশ মেমো, সেটিংস ও ম্যানুয়াল ব্যবহার ও PDF ডাউনলোড করা যাবে।\n- **১-ক্লিক গেস্ট পরিচয় (বিচারক ও অতিথিদের জন্য):** কাজ সেভ করতে বা সেভড কাজ, অর্ডার, নোট, স্টাফ খাতা খুলতে **Sign In পাতায় (/signin)** অথবা সেভ বোতামে চাপলে **"এক ক্লিকে গেস্ট হিসেবে শুরু করুন"** বোতাম পাবেন। চাপলেই আপনার জন্য আলাদা গেস্ট ইমেইল ও পাসওয়ার্ড (কপি বোতামসহ) তৈরি হবে এবং **${trialText}** সাথে সাথে চালু হবে। ইমেইল ও পাসওয়ার্ড কপি করে রাখলে পরেও ঢুকে আগের সব কাজ দেখতে পারবেন।\n- **স্থায়ী অ্যাকাউন্ট (ইমেইল ও পাসওয়ার্ড):** এখানে আলাদা "Login with Google" বা SMS OTP নেই।\n  1. **/signin** পাতায় নিচে **বাংলাদেশ থেকে** বা **Outside Bangladesh (International)** বেছে **রেজিস্ট্রেশন করুন** চাপুন।\n  2. নাম, ব্যবসা, দেশ, **ইমেইল (আবশ্যিক)**, ফোন (ঐচ্ছিক) ও কমপক্ষে ৮ অক্ষরের পাসওয়ার্ড দিয়ে সাবমিট করুন।\n  3. ইমেইলে আসা লিংকে ক্লিক করে ইমেইল ভেরিফাই করলেই অ্যাকাউন্ট ও **${trialText}** চালু হবে।\n\n*পাসওয়ার্ড ভুলে গেলে Sign In পাতায় "পাসওয়ার্ড ভুলে গেছেন?" চেপে রিসেট লিংক নিতে পারবেন।*\n\nপ্ল্যান ও দাম দেখতে চান, নাকি কোন ক্যালকুলেটর কীভাবে চালাবেন জানতে চান?`
        : `### Open Access, 1-Click Guest & Permanent Accounts in PressForma\n\n- **Open Browsing (No Login Lock):** All calculators, AI Assistant, Cash Memo, Settings, and Layout Manual open right away with no login wall — you can calculate and download PDFs immediately.\n- **1-Click Guest Account (For Judges & Visitors):** To save work to the cloud or open Saved Work, Orders, Notes, Staff Book, or Market Rates without filling a form, tap **"Sign in as Guest (1-Click)"** on **/signin** or when clicking Save. PressForma creates your own separate guest email and password (with copy buttons) and activates **${trialText}** right away — copy the credentials to sign back in later and see all your previous work!\n- **Permanent Account (email and password only):** There is no Google login or SMS OTP.\n  1. On **/signin**, choose **From Bangladesh** or **Outside Bangladesh (International)** and click **Register**.\n  2. Enter your details, valid **Email (required)**, optional phone, and a password (8+ characters).\n  3. Click the verification link sent to your email to activate your account and **${trialText}**.\n\n*Forgot your password? Tap "Forgot password?" on /signin to receive a reset link by email.*\n\nWould you like to open Sign In or explore any calculator?`,
    };
  }

  // Terms, Privacy & Refund Policy
  if (/\b(terms|privacy|refund|policy)\b|টার্মস|শর্তাবলি|গোপনীয়তা|রিফান্ড|পলিসি/i.test(raw)) {
    return {
      diagram: "none",
      suggestedRoute: "/terms-privacy",
      reply: bn
        ? `### শর্তাবলি, গোপনীয়তা ও রিফান্ড পলিসি (Terms, Privacy & Refund)\n\nPressForma-র সব নীতিমালা এক পাতায় পরিষ্কারভাবে দেওয়া আছে:\n\n- **সফটওয়্যার ব্যবহারের শর্ত:** PressForma একটি হিসাব ও কোটেশন সহায়ক টুল — চূড়ান্ত অর্ডার বা উৎপাদনের আগে কাগজের দর ও হিসাব নিজের দায়িত্বে যাচাই করে নেবেন।\n- **তথ্যের গোপনীয়তা ও অ্যাডমিন অ্যাক্সেস:** আপনার হিসাব, নোট ও অর্ডার আপনার অ্যাকাউন্টে সুরক্ষিত থাকে। কেবল অ্যাকাউন্ট সাপোর্ট, পেমেন্ট যাচাই, সিস্টেম রক্ষণাবেক্ষণ ও নিরাপত্তার জন্য অনুমোদিত অ্যাডমিন সীমিতভাবে অ্যাকাউন্ট তথ্য দেখতে পারেন — কোনো তৃতীয় পক্ষের কাছে বিক্রি বা শেয়ার করা হয় না। ভিজিটর অ্যানালিটিক্স ও কুকি সাইট উন্নত করার কাজে ব্যবহৃত হয়।\n- **সাবস্ক্রিপশন ও রিফান্ড:** সাবস্ক্রিপশন সাধারণত ৩০ দিনের। কোনো সমস্যায় রিফান্ড আবেদন করলে আপনার ইমেইল ও বিস্তারিত দেখে প্রতিটি আবেদন আলাদাভাবে যাচাই করা হয়।\n\nযোগাযোগের ঠিকানা বা প্ল্যান সম্পর্কে জানতে চান?`
        : `### Terms, Privacy & Refund Policy\n\nAll PressForma policies are published together on one clear page (**/terms-privacy**):\n\n- **Usage Terms:** PressForma is a calculation and quotation aid — always double-check market rates and production specs before final printing.\n- **Data Privacy & Admin Access:** Your records stay private in your account. Authorized admins may access account information strictly for user support, payment verification, maintenance, and security — never sold or misused. Standard analytics/cookies are used to improve site reliability.\n- **Subscriptions & Refunds:** Plans run on 30-day monthly periods. Refund requests are reviewed individually based on account email, service usage, and issue details via WhatsApp or email.\n\nWould you like to open the full Terms, Privacy & Refund page or check our Contact info?`,
    };
  }

  // About PressForma
  if (/\babout\s*(?:us|pressforma)\b|আমাদের\s*সম্পর্কে|প্রেসফর্মা\s*(?:কী|কি|সম্পর্কে)/i.test(raw)) {
    return {
      diagram: "none",
      suggestedRoute: "/about",
      reply: bn
        ? `### PressForma সম্পর্কে (About Us)\n\n**PressForma** (প্রতিষ্ঠাতা: **Inan Mohammad**) হলো প্রিন্টিং প্রেস মালিক, অপারেটর ও প্যাকেজিং ব্যবসায়ীদের জন্য তৈরি একটি পূর্ণাঙ্গ ক্যালকুলেশন, কোটেশন ও দোকান পরিচালনার সফটওয়্যার।\n\n- **কী সমস্যার সমাধান করে:** হাতে কাগজ, প্লেট, ছাপা, লেমিনেশন ও ফিনিশিং হিসাব করতে অনেক সময় লাগে এবং ভুলের ঝুঁকি থাকে। PressForma কয়েক সেকেন্ডে শিট কাটিং, লেআউট, প্লেট ও মোট খরচ বের করে দেয়।\n- **যা যা আছে:** 11টি প্রিন্টিং/প্যাকেজিং ক্যালকুলেটর, বিল/ক্যাশ মেমো, অর্ডারের খাতা, কুইক কাজ, কর্মচারী ও পার্টি খাতা, ক্লাউড নোট, রিসাইকেল বিন ও Hybrid AI অ্যাসিস্ট্যান্ট।\n\nকোন টুলটি দিয়ে শুরু করতে চান?`
        : `### About PressForma\n\n**PressForma** (founded by **Inan Mohammad**) is a commercial printing & packaging costing, layout, quotation, and shop-management platform built for press owners, operators, and print businesses.\n\n- **What it solves:** Manual paper, plate, impression, and finishing math is slow and error-prone — PressForma automates sheet cutting, imposition layout, plate counts, and quotations in seconds.\n- **What's included:** 11 printing/packaging calculators, Bill/Cash Memo, Order Book, Quick Tasks, Staff & Parties Ledger, Cloud Notes, 30-day Recycle Bin, and the PressForma AI Assistant.\n\nWhich tool would you like to explore first?`,
    };
  }

  // Contact / Support / Plans
  if (/\b(contact(?:\s*us)?|support|whatsapp|helpline|subscription|membership)\b|(?:pressforma|app|monthly|subscription)\s*(?:plans?|pricing)|\bplans?\s*(?:&|and)\s*pricing\b|যোগাযোগ|সাপোর্ট|প্ল্যান|সাবস্ক্রিপশন|হোয়াটসঅ্যাপ/i.test(raw) && !/sheet\s*plan|cutting\s*plan|print\s*plan|banner|flex|laser|lamination|foil|die/i.test(raw)) {
    const isPlans = /\b(plans?|pricing|subscription|membership)\b|প্ল্যান|সাবস্ক্রিপশন/i.test(raw);
    const phone = liveCtx?.phone || "+8801850880083";
    const email = liveCtx?.email || "pressforma.online@gmail.com";
    return {
      diagram: "none",
      suggestedRoute: isPlans ? "/plans" : "/contact",
      reply: bn
        ? `### ${isPlans ? "প্ল্যান, দাম ও সাবস্ক্রিপশন" : "যোগাযোগ ও সাপোর্ট (Contact)"}\n\n- **প্ল্যান ও ট্রায়াল:** রেজিস্ট্রেশন ও ইমেইল ভেরিফিকেশনের পর **${formatLiveTrialSummary(liveCtx, true)}** শুরু হয়। মাসিক প্ল্যান ও বর্তমান দাম **/plans** পাতায় দেখা যাবে (বাংলাদেশ ও আন্তর্জাতিক আলাদা প্ল্যান)।\n- **পেমেন্ট ও চালু করা:** বাংলাদেশে বিকাশ, নগদ বা ব্যাংকে পাঠিয়ে WhatsApp বা ইমেইলে জানালে অ্যাকাউন্ট চালু হয়; বিদেশ থেকেও WhatsApp বা ইমেইলে যোগাযোগ করে চালু করা যায়।\n- **যোগাযোগ:** WhatsApp / ফোন: **${phone}** · ইমেইল: **${email}** · ঠিকানা: ধানমন্ডি ৩২, ঢাকা, বাংলাদেশ।\n\nপ্ল্যান পাতা খুলবেন নাকি অ্যাকাউন্ট খোলার নিয়ম জানতে চান?`
        : `### ${isPlans ? "Plans, Pricing & Subscription" : "Contact & Support"}\n\n- **Plans & Free Trial:** After registration and email verification, **${formatLiveTrialSummary(liveCtx, false)}** begins automatically. View current monthly plans for Bangladesh and International users on **/plans**.\n- **Renewal & Support:** Contact us on WhatsApp or email to renew or get help with your account.\n- **Contact details:** WhatsApp / Phone: **${phone}** · Email: **${email}** · Dhaka, Bangladesh.\n\nWould you like to open the Plans page or see how to register?`,
    };
  }

  // Home page help
  if (/\bhome\s*page\b|হোম\s*পেজ|হোম\s*পাতা/i.test(raw)) {
    return {
      diagram: "none",
      suggestedRoute: "/",
      reply: bn
        ? `### হোম পাতায় (Home) কী কী আছে?\n\n- **দ্রুত কাজের কার্ড:** সরাসরি যেকোনো ক্যালকুলেটর (একক জব, অটো লেআউট, পেপার কাটিং, ম্যাগাজিন, ডায়েরি, ক্যালেন্ডার, লেজার, ডিজিটাল ইত্যাদি) ও ক্যাশ মেমোতে যাওয়ার শর্টকাট।\n- **PressForma AI অ্যাসিস্ট্যান্ট কার্ড:** এক ক্লিকে সরাসরি AI অ্যাসিস্ট্যান্ট খোলার ব্যানার।\n- **সফটওয়্যারের মূল সুবিধা ও টিউটোরিয়াল ভিডিও:** প্রতিটি কাজের সংক্ষিপ্ত ধারণা ও শেখার ভিডিও।\n- **সাধারণ প্রশ্নোত্তর (FAQ):** PressForma-র FAQ আলাদা পাতায় নয়, সরাসরি হোম পাতার নিচেই দেওয়া আছে।\n\nকোন নির্দিষ্ট পাতা বা ক্যালকুলেটর সম্পর্কে জানতে চান?`
        : `### What's on the Home Page?\n\n- **Quick Work Cards:** Direct shortcuts to all calculators (Single Job, Auto Layout, Paper Cutting, Magazine, Diary, Calendar, Laser, Digital, etc.) and Cash Memo.\n- **PressForma AI Assistant Banner:** 1-click entry to the Hybrid AI Assistant.\n- **Feature Overview & Tutorial Videos:** Clear explanations and video walkthroughs.\n- **FAQ Section:** PressForma's frequently asked questions live right at the bottom of the Home page.\n\nWhich tool on the Home page would you like me to walk you through?`,
    };
  }

  // Cash Memo AI Assist & Send to Order Book
  if (/(?:ai\s*assist|send\s*to\s*order|অর্ডারের\s*খাতায়\s*পাঠান|ক্যাশ\s*মেমো.*(?:এআই|অর্ডার)|মেমো.*(?:এআই\s*অ্যাসিস্ট|সাজিয়ে))/i.test(raw)) {
    return {
      diagram: "none",
      suggestedRoute: "/quotation",
      reply: bn
        ? `### ক্যাশ মেমোর AI Assist ও "অর্ডারের খাতায় পাঠান"\n\nক্যাশ মেমো (/quotation) পাতায় ব্যস্ত দোকানির সময় বাঁচাতে দারুণ দুটি সুবিধা আছে:\n\n1. **কাস্টমার AI Assist:** কাস্টমারের অংশের পাশে থাকা **AI Assist** বোতামে চেপে কাস্টমারের নাম, ফোন বা ঠিকানার যেকোনো এলোমেলো লেখা পেস্ট করলে বা স্ক্রিনশট দিলে AI নিজেই নাম, নম্বর ও ঠিকানা ঠিক ঘরে সাজিয়ে বসিয়ে দেয়।\n2. **আইটেম AI Assist:** পণ্যের তালিকার পাশে থাকা **AI Assist** বোতামে অগোছালো অর্ডারের লেখা (যেমন *"১০০০ লিফলেট ৫ টাকা, ৫০০ কার্ড ৩ টাকা"*) বা ছবি দিলে AI প্রতিটি পণ্যের বিবরণ, পরিমাণ ও দর সুন্দরভাবে আলাদা সারিতে সাজিয়ে দেয়।\n3. **অর্ডারের খাতায় পাঠান:** বিল/কোটেশন তৈরি হলে নিচের **"অর্ডারের খাতায় পাঠান — কত টাকা পেলাম/দিলাম"** বোতামে চাপ দিলেই সব পণ্যসহ সরাসরি **অর্ডারের খাতায় (/orders)** নতুন অর্ডার খুলে যায় — আবার হাতে লিখতে হয় না!\n\nক্যাশ মেমোর Draft ও Final সেভ কীভাবে কাজ করে জানতে চান?`
        : `### Cash Memo AI Assist & "Send to Order Book"\n\nBill / Cash Memo (**/quotation**) includes two smart time-savers for busy press owners:\n\n1. **Customer AI Assist:** Tap **AI Assist** in the Customer section, paste a messy WhatsApp message or upload a screenshot — AI extracts and fills the customer's name, phone, company, and address automatically.\n2. **Items AI Assist:** Tap **AI Assist** in the Items section and paste an unorganized order list or screenshot — AI cleanly arranges every item description, quantity, and rate into bill rows.\n3. **Send to Order Book:** Once the bill/quotation is ready, tap **"Send to order book — money received/paid"** below the save buttons to push the job straight into **/orders** so you can track production steps without retyping!\n\nWould you like to know how Draft vs Final save works on Cash Memo?`,
    };
  }

  // Settings, Presets vs Manual, Backup, PIN Lock, Market Rates, Saved Work
  if (/\b(settings?|preset|market\s*rates?|backup|pin\s*lock|storage|memory\s*usage|saved\s*work)\b|সেটিং|প্রিসেট|বাজার\s*দর|ব্যাকআপ|পিন\s*লক|মেমোরি|সেভ\s*করা\s*কাজ/i.test(raw) && !/\d+\s*x\s*\d+/i.test(raw)) {
    const isSaved = /saved\s*work|সেভ\s*করা\s*কাজ/i.test(raw);
    const isMarket = /market\s*rate|বাজার\s*দর/i.test(raw);
    const isAcc = /backup|pin\s*lock|ব্যাকআপ|পিন\s*লক/i.test(raw);
    const isMem = /storage|memory\s*usage|মেমোরি/i.test(raw);
    const route: SuggestedRoute = isSaved ? "/quotes" : isMarket ? "/market-rates" : isMem ? "/memory-usage" : isAcc ? "/account" : "/settings";
    return {
      diagram: "none",
      suggestedRoute: route,
      reply: bn
        ? `### সেটিংস, বাজার দর, সেভ করা কাজ, PIN লক ও ব্যাকআপ\n\n- **সেটিংস (/settings) — একবার সেট করুন, সব জায়গায় পান:** আপনার মেশিন (GTO, Demai, Double Demai বা নিজের মেশিন), প্লেট/ছাপার দর, কাগজের শিট প্রিসেট, লেজার ও ডিজিটাল রেট, বাড়তি খরচের তালিকা এবং ডিফল্ট গ্রিপার/মার্জিন/অপচয় একবার সেট করে রাখলে ক্যালকুলেটরগুলোতে ১ ক্লিকে চলে আসে। আর যদি কখনো আলাদা মাপ বা দাম বসাতে চান, যেকোনো ক্যালকুলেটরে **"নিজের মাপ/দাম"** বেছে সরাসরি হাতে লিখে হিসাব করতে পারবেন — সেটিংস বদলাবে না!\n- **বাজার দর (/market-rates):** কাগজ, বোর্ড, ডিজিটাল মিডিয়া ও ফিনিশিংয়ের কেন্দ্রীয় রেফারেন্স দর দেখে পছন্দেরগুলো নিজের সেটিংসে কপি করতে পারবেন।\n- **সেভ করা কাজ (/quotes):** প্রতিটি ক্যালকুলেটরের হিসাব ও ক্যাশ মেমো ধরন এবং Draft/Final অনুযায়ী সাজানো থাকে। পুরোনো কাজ খুললে নতুন ট্যাবে খোলে যাতে আসল সেভ নষ্ট না হয়।\n- **নিরাপত্তা ও ব্যাকআপ (/account, /memory-usage):** শেয়ার্ড দোকানের ফোনে/কম্পিউটারে ৪-অঙ্কের **Area PIN Lock** দিতে পারবেন, মেমোরি ব্যবহার (MB/GB) দেখতে পারবেন, আর নোট, অর্ডার, স্টাফ/পার্টি ও মেমোর পুরো **ZIP ব্যাকআপ** ডাউনলোড ও রিস্টোর করতে পারবেন।\n\nএর মধ্যে কোন অপশনটি বিস্তারিত দেখতে চান?`
        : `### Settings, Market Rates, Saved Work, PIN Lock & Backup\n\n- **Settings (/settings) — Set Once OR Type Manually:** Save your press machines (GTO, Demai, Double Demai, or custom), plate & printing rates, paper presets, laser/digital rates, extra-cost presets, and default press extras (spare/gripper/margin/gap for Single Job & Gang; Magazine/Diary/Calendar stay manual). Every calculator lets you pick saved presets in 1 click — OR choose **"Custom size/price"** anytime to type values manually without changing Settings!\n- **Market Rates (/market-rates):** Browse central reference prices for paper, boards, digital media, and finishing and explicitly copy any items into your own Settings.\n- **Saved Work (/quotes):** All saved calculations and Cash Memos grouped by work type and Draft/Final status; opening one launches a fresh tab so the saved original stays safe.\n- **PIN Lock, Storage & ZIP Backup (/account, /memory-usage):** Protect sensitive pages on shared shop devices with 4-digit Area PIN locks, check MB/GB cloud storage usage, and download/restore full folder-wise ZIP backups (Notes, Orders, Staff/Parties & Memos with media).\n\nWhich of these sections would you like to open?`,
    };
  }

  // Complete App Overview first so generic overview queries never match narrower topics
  if (/(?:what\s*can\s*(?:i|you|this\s*app|pressforma)\s*do|all\s*features|overview\s*of\s*pressforma|ki\s*ki\s*(?:kora\s*jay|korte\s*parb|ase|ache)|কী\s*কী\s*(?:করতে\s*পারব|করা\s*যায়|আছে|কাজ))/i.test(raw) && !/\d+\s*x\s*\d+/i.test(raw)) {
    return {
      diagram: "none",
      suggestedRoute: "/job",
      reply: bn
        ? `### PressForma দিয়ে আপনি যা যা করতে পারবেন\n\nPressForma হলো একটি সম্পূর্ণ প্রিন্টিং প্রেস ও প্যাকেজিং সফটওয়্যার — হিসাব থেকে শুরু করে বিল, অর্ডার ট্র্যাকিং, কর্মচারী খাতা ও নোট সব এক জায়গায়:\n\n- **১. ১১টি প্রিন্টিং ও প্যাকেজিং ক্যালকুলেটর (Job):**\n  - **একক জব (Single Job):** লিফলেট, ভিজিটিং কার্ড, শপিং ব্যাগ, অটো-লক ও টাক বক্স, পোস্টার, স্টিকার — একপাশ বা দুইপাশ (Sheetwise / Work-and-Turn / 2-Gripper), প্লেট, কাগজ, ছাপা, পেস্টিং, বাড়তি খরচ ও PDF।\n  - **অটো লেআউট ও ম্যানুয়াল গ্যাং:** এক শিটে অনেকগুলো আলাদা কাজ একসাথে বসিয়ে সবচেয়ে কম খরচের প্ল্যান।\n  - **পেপার কাটিং, ম্যাগাজিন/বই, ডায়েরি/নোটবুক, ক্যালেন্ডার, কালার লেজার/ফটোকপি, ডিজিটাল ব্যানার/PVC স্টিকার, ব্ল্যাংক হিসাব ও বইয়ের স্পাইন।**\n- **২. বিল / ক্যাশ মেমো ও কোটেশন (Cash Memo):**\n  - নিজের দোকানের নাম ও স্বাক্ষর বসিয়ে বিল/কোটেশন তৈরি, জব থেকে ১ ক্লিকে ইমপোর্ট, ভেতরের **AI Assist** দিয়ে কাস্টমারের লেখা/স্ক্রিনশট পড়া, **Draft / Final সেভ**, জমা-বাকি, শর্তাবলি, WhatsApp শেয়ার ও PDF ডাউনলোড।\n- **৩. সেভ করা কাজ ও রিসাইকেল বিন (Saved Work & Recycle Bin):**\n  - সব হিসাব ও মেমো ধরন অনুযায়ী সেভ থাকে। কোনো কাজ, মেমো, নোট বা ফোল্ডার মুছে ফেললে **রিসাইকেল বিনে ৩০ দিন পর্যন্ত** জমা থাকে — ১ ক্লিকে ফেরত আনা (Restore) যায়।\n- **৪. হিসাবের খাতা ও নোট (Orders & Notes):**\n  - **কুইক কাজ (Quick Tasks):** ছোট জরুরি কাজ ডেডলাইন ও ফিল্টার-সহ লিখে রাখা, টিক দিলেই শেষ (৩০ দিন পর অটো পরিষ্কার)।\n  - **অর্ডারের খাতা (Orders):** কাস্টমারের অর্ডার ও একাধিক পণ্যের নোট, ছবি/ভিডিও এবং **কাজের ধাপ চেকলিস্ট** (ডিজাইন, প্রুফ, প্লেট, ছাপা, লেমিনেশন, ফয়েল, ডাই-কাটিং, বাঁধাই, প্যাকিং, ডেলিভারি — সাথে নিজের মতো ধাপ যোগ/বদলানো যায়)।\n  - **কর্মচারী ও পার্টি খাতা (Staff / Parties):** কর্মচারী, কাস্টমার ও সাপ্লায়ারের গ্রুপ করে তারিখসহ একাধিক নোট লেখা ও প্রিন্টযোগ্য ইতিহাস।\n  - **ক্লাউড নোট (Notes):** ফোল্ডার করে যেকোনো প্রোডাক্ট বা দোকানের লেখা, ছবি, অডিও ও ভিডিও সেভ।\n- **৫. সেটিংস, বাজার দর, PIN লক ও ব্যাকআপ:** নিজের মেশিন/কাগজের দর সেট, বাজার দর কপি, স্টাফদের জন্য ৪-অঙ্কের PIN লক, মেমোরি (MB/GB) দেখা এবং পুরো ZIP ব্যাকআপ।\n- **৬. PressForma AI অ্যাসিস্ট্যান্ট:** লিখে বা কথা বলে অ্যাপের যেকোনো ফিচার ও ছাপার নিয়ম জানা, এবং যেকোনো কাজের মাপ, লেআউট ও শিট ফিট বের করা।\n\nকোন ফিচার বা ক্যালকুলেটরটি আগে উদাহরণসহ জানতে চান?`
        : `### Everything You Can Do with PressForma\n\nPressForma is a complete commercial printing & packaging workspace — from press costing to bills, live order tracking, staff ledgers, and cloud notes:\n\n- **1. 11 Printing & Packaging Calculators (/job):**\n  - **Single Job:** Leaflets, visiting cards, shopping bags, tuck/auto-lock boxes, posters, stickers — Single or Both-side (Sheetwise / Work-and-Turn / 2-Gripper), paper, plates, printing, pasting toggle, extras, and PDF.\n  - **Auto Layout & Manual Gang:** Combine multiple jobs onto one shared plate to pick the cheapest press plan automatically.\n  - **Paper Cutting, Magazine/Book, Diary/Notebook, Calendar, Colour Laser/Photocopy, Digital Banner/PVC Sticker, Blank Calculation & Spine Calculator.**\n- **2. Bill / Cash Memo & Quotation (/quotation):**\n  - Remembers your shop header & signature, imports lines from any calculator in 1 click, includes built-in **AI Assist** to extract client/item details from text or screenshots, supports Paid/Due & editable terms, **Draft vs Final Save**, WhatsApp share, Order Book handoff, and clean PDF download.\n- **3. Saved Work & 30-Day Recycle Bin (/quotes, /recycle-bin):**\n  - Every saved calculation and memo stays sorted by work type. Deleted quotes, memos, notes, or folders stay safely in **Recycle Bin for 30 days** for 1-tap Restore.\n- **4. Orders & Notes — Daily Shop Management (/books):**\n  - **Quick Tasks:** Fast urgent to-dos with deadlines, Running/Due Soon/Overdue filters, priority reorder, and 1-tap completion.\n  - **Order Book:** Track customer orders with multiple products, per-product notes, photos/videos, and an interactive **Production Steps Checklist** (14 default press steps from Design → Delivery, plus custom steps you can add/edit anytime).\n  - **Staff & Parties Ledger:** Group staff, customers, and suppliers; store multiple dated written entries per person and print clean history sheets.\n  - **Cloud Notes:** Folder-organized text notes, photos, audio, and video records (recoverable from Recycle Bin).\n- **5. Settings, Market Rates, Area PIN Lock & ZIP Backup:** Custom machines/rates, copyable market prices, 4-digit PIN protection, storage usage viewer, and full ZIP backup/restore.\n- **6. PressForma AI Assistant:** Ask any question about PressForma tools or printing rules, or describe any job by text/voice to get instant layout sizes, sheet fit, and guided calculator handoff.\n\nWhich calculator or workflow would you like me to explain with an example first?`,
    };
  }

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
        ? `### দুই পাশ ছাপার আন্তর্জাতিক ৩টি পদ্ধতি\n\nএকক জবে **দুইপাশ ছাপা** বাছলে নিচের ৩টি অপশন খুলে যায়:\n\n- **1. Sheetwise (আলাদা প্লেট):** সামনের জন্য আলাদা প্লেট, পিছনের জন্য আলাদা প্লেট (4+4 রঙে 8 প্লেট)। কাগজ বাম ↔ ডানে উল্টে একই গ্রিপারে ছাপা হয়। বড় অর্ডার, সামনে-পিছনে আলাদা রঙ (যেমন 4+1) বা বিজোড় ঘরের জন্য সেরা।\n- **2. Work-and-Turn (এক প্লেট, বাম-ডানে উল্টানো):** সামনে ও পিছন পাশাপাশি একই প্লেটে বসে (4+4 রঙে মাত্র 4 প্লেট — প্লেট খরচ অর্ধেক!)। কমপক্ষে ২ কলাম লাগে। একবার ছেপে কাগজ বাম ↔ ডানে উল্টে একই গ্রিপারে আবার ছাপুন, তারপর মাঝখানে কাটুন।\n- **3. Work-and-Tumble / 2-Gripper (এক প্লেট, উপর-নিচে উল্টানো):** চওড়া কাজে যখন ১ কলাম × ২ সারি ধরে তখন ব্যবহৃত হয়। ২য় ছাপায় উল্টো কিনারা গ্রিপারে ঢোকে বলে উপরে-নিচে দুই দিকেই গ্রিপার বাদ দিতে হয় এবং শিট একদম সমান কাটা থাকতে হয়।\n\nকোনো কাজের প্লেট ও ছাপার উদাহরণ দেখতে চান?`
        : `### Three International Two-Sided Printing Methods\n\nWhen you select **Both-side printing** in Single Job or Gang, three methods appear:\n\n- **1. Sheetwise (Separate plates):** Uses separate front and back plates (4+4 = 8 plates), 1 gripper edge, flip Left ↔ Right. Safest for long runs, unequal colours (e.g. 4+1), or odd layouts.\n- **2. Work-and-Turn (1 plate, side flip):** Front and back sit side-by-side on one plate (4+4 = 4 plates — halves plate cost!). Needs at least 2 columns. Flip Left ↔ Right on the same gripper edge, print again, then cut down the centre.\n- **3. Work-and-Tumble / 2-Gripper (1 plate, top-bottom flip):** Used for wide jobs fitting 1 col × 2 rows. Because the opposite edge enters the gripper on pass 2, leave gripper margin on BOTH top and bottom edges and square-trim sheets accurately first.\n\nWould you like to see a worked plate & printing cost example next?`,
    };
  }

  // Machines: GTO, Demai, Double Demai + beginner machine basics
  if (/\b(gto|demai|demi|double\s*demai|double\s*demi)\b|\u09A1\u09BF\u09AE\u09BE\u0987|\u09A1\u09C7\u09AE\u09BE\u0987|\u099C\u09BF\u099F\u09BF\u0993|\b(?:offset|press|printing|which|what)\s+machines?\b|কোন\s*মেশিন|মেশিন\s*(?:গুলো|সাইজ|পার্থক্য|কী|সম্পর্কে)/i.test(raw)) {
    return {
      diagram: "machines_compare",
      suggestedRoute: "/manual#machines-basics",
      reply: bn
        ? `### নতুনদের জন্য অফসেট মেশিন ও প্লেট (GTO, Demai, Double Demai)\n\nসহজে শেখা ও হিসাব বোঝার জন্য স্ট্যান্ডার্ড হিসেবে ৩টি অফসেট মেশিন ব্যবহার করা হয় (Settings-এ নিজের মেশিন বদলানো যায়):\n\n- **GTO (13×19 ইঞ্চি · প্রিন্ট এরিয়া ~12×17.5"):** ছোট মেশিন — ভিজিটিং কার্ড গ্যাং, ক্যাশ মেমো, ছোট লিফলেট ও রিসিটের জন্য সেরা।\n- **Demai (18×23 ইঞ্চি · প্রিন্ট এরিয়া ~17.5×22.5"):** মাঝারি মেশিন (23×36 শিটের ঠিক অর্ধেক!) — পোস্টার, 8-পেজ ফর্মা, ফোল্ডার ও মাঝারি বক্সের জন্য।\n- **Double Demai (23×36 ইঞ্চি · প্রিন্ট এরিয়া ~22.5×35.5"):** বড় মেশিন — 16-পেজ বই ফর্মা, বড় ক্যালেন্ডার, শপিং ব্যাগ, বড় কার্টন ও বড় গ্যাং-রানের জন্য।\n\n**প্লেটের মূল নিয়ম:** প্রতিটি মেশিনের প্লেট আলাদা, আর **প্রতি রঙের জন্য আলাদা ১টি প্লেট** লাগে (যেমন 4 রঙ = 4 প্লেট)। শিট সাইজের চেয়ে প্রিন্ট এরিয়া সবসময় একটু ছোট (গ্রিপার 10–12 mm বাদ যায়)।\n\nএকটি পূর্ণ লিফলেট বা ক্যাশ মেমো হিসাবের উদাহরণ দেখতে চান?`
        : `### Offset Machines & Plates for Beginners (GTO, Demai, Double Demai)\n\nFor clear learning and standard reference, PressForma uses three common offset press sizes (editable anytime in Settings):\n\n- **GTO (13×19 in · printable ~12×17.5"):** Small press ideal for visiting card gang-runs, cash memos, small leaflets, and receipts.\n- **Demai (18×23 in · printable ~17.5×22.5"):** Medium press — exact half of a 23×36 parent sheet. Great for posters, 8-page book signatures, folders, and medium boxes.\n- **Double Demai (23×36 in · printable ~22.5×35.5"):** Large press for 16-page book/diary signatures, large wall calendars, shopping bags, big cartons, and large gang-runs.\n\n**Key Plate Rule:** Every machine requires its own CTP plate size, and **every ink colour needs 1 plate** (so 4 colours = 4 plates per side). Printable area is always smaller than sheet size due to gripper (10–12 mm) and side margins.\n\nWould you like to see a worked step-by-step Leaflet or Cash Memo example?`,
    };
  }

  // Gripper, Bleed, Die-cut Gap
  if (/\b(gripper|bleed|gutter|die[\s-]*cut\s*gap|safety\s*zone)\b|\u0997\u09CD\u09B0\u09BF\u09AA\u09BE\u09B0|\u09AC\u09CD\u09B2\u09BF\u09A1|\u09A1\u09BE\u0987[\s-]*\u0995\u09BE\u099F.*\u0997\u09CD\u09AF\u09BE\u09AA/i.test(raw)) {
    return {
      diagram: "gripper_bleed",
      suggestedRoute: "/manual",
      reply: bn
        ? `### গ্রিপার, ব্লিড, সেফটি জোন ও ডাই-কাট গ্যাপ\n\n- **গ্রিপার মার্জিন (10–12 mm / ~0.4–0.5"):** মেশিনের লোহার দাঁত কাগজের সামনের কিনারা ধরে টানে — এখানে কালি পড়ে না। Work-and-Tumble-এ উপর ও নিচ দুই দিকেই গ্রিপার বাদ যায়।\n- **ব্লিড (3 mm প্রতি পাশে):** রঙ কাটার দাগ পর্যন্ত থাকলে প্রতি পাশে 3 mm বাড়তি রাখুন; পাশাপাশি দুটি ব্লিড কাজের মাঝে মোট 6 mm গ্যাপ দিন।\n- **সেফটি জোন (3–5 mm):** জরুরি লেখা ও লোগো কাটার দাগের ভেতরে কমপক্ষে 3–5 mm দূরে রাখুন।\n- **ডাই-কাটিং গ্যাপ (3–4 mm, ভারী বোর্ডে 5–6 mm):** দুটি ডাই-ব্লেডের মাঝে এই গ্যাপ রাখলে ডাই-বোর্ডের কাঠ ভাঙে না।\n\nডাইস তৈরি ও ডাই-কাটিংয়ের খরচ কীভাবে হিসাব হয় তা জানতে চান?`
        : `### Gripper, Bleed, Safety Zone & Die-Cut Gap\n\n- **Gripper Margin (10–12 mm / ~0.4–0.5"):** Non-printable leading edge gripped by the press teeth. Work-and-Tumble reserves gripper on BOTH top and bottom edges.\n- **Bleed (3 mm per side):** Extend background colour 3 mm past trim; leave a 6 mm gutter between two adjacent full-bleed designs.\n- **Safety Zone (3–5 mm):** Keep text and logos at least 3–5 mm inside the trim line.\n- **Die-Cut Gap (3–4 mm, or 5–6 mm on heavy board):** Space between adjacent steel cutting rules so the die wood stays strong.\n\nWould you also like to know how die making and die-cutting charges are calculated?`,
    };
  }

  // Finishing costs (lamination, foil/emboss, die-cutting, pasting, binding), calendar, plates, extra costs & worked examples
  const finishingHit = matchFinishingOrCalendarHelp(raw, bn);
  if (finishingHit) return finishingHit;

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
        ? `### বাজারে কালার লেজার / ফটোকপি কীভাবে হিসাব হয়?\n\nঅল্প সংখ্যার (যেমন 10–300 কপি) কাজের জন্য **কালার লেজার / ফটোকপি** ব্যবহার হয়:\n\n- **বাজারের মূল নিয়ম:** অফসেট প্রিন্টিংয়ের মতো এখানে **কোনো CTP প্লেট লাগে না এবং 1,000 ছাপার সর্বনিম্ন হিসাব নেই**। সরাসরি **প্রতি প্রিন্ট করা শিট** হিসেবে দাম ধরা হয় — এক পিঠ (1-side) ও দুই পিঠ (2-side)-এর দর আলাদা, আর রঙিন ও সাদাকালোর দর আলাদা।\n- **শিট কাজ (Sheet Job):** A4, A5, 12×18 বা 13×19 শিটে ভিজিটিং কার্ড, সার্টিফিকেট, ফ্লায়ার বা স্টিকার কয় আপ বসবে ও মোট কয় শিট লাগবে তা অ্যাপ নিজে বের করে (চাইলে একাধিক কাজ এক শিটেও প্যাক করা যায়)।\n- **ছোট বই (Book):** মোট পৃষ্ঠা, কপি, সম্পূর্ণ রঙিন / সাদাকালো / নির্দিষ্ট রঙিন পৃষ্ঠা নম্বর (Mixed), কভার ও অটো স্পাইন, লেমিনেশন ও পিন/গ্লু বাঁধাই সব হিসাব হয়।\n- **রেট বসানো:** সেটিংসে একবার শিট সাইজ ও রেট সেভ করে রাখলে ১ ক্লিকে পাবেন, অথবা **"নিজের মাপ/দাম"** বেছে হাতেও লিখতে পারবেন।\n\nকোনো লেজার কাজের মাপ দিয়ে হিসাব দেখতে চান?`
        : `### How Colour Laser / Photocopy Is Calculated in the Market & App\n\nUse **Colour Laser / Photocopy** for short-run digital jobs (e.g. 10–300 copies):\n\n- **Market pricing rule:** Unlike offset printing, there are **NO CTP plates and NO 1,000-impression minimum** — shops charge **per printed sheet** (separate 1-side vs 2-side/duplex rates, and separate Colour vs B&W rates).\n- **Sheet jobs:** Enter item size, quantity, and 1-side or 2-side on A4/A3/12×18/13×19 sheets — PressForma computes ups per sheet, compares paper sizes, and can pack multiple items onto shared sheets.\n- **Short-run books:** Supports colour, B&W, or mixed specific colour page numbers, cut or folded spreads, cover with auto spine calculation, lamination, creasing, and pin/glue binding.\n- **Rates:** Pick saved sheet presets from Settings in 1 click, OR choose **"Custom size/price"** to enter any sheet size and rate manually.\n\nWould you like to calculate a colour laser job now?`,
    };
  }

  // Digital Print / Banner / Flex / PVC help
  if (/\b(banner|flex|pvc|vinyl|festoon|signboard|digital\s*print|roll\s*(?:media|length|width))\b|\u09AC\u09CD\u09AF\u09BE\u09A8\u09BE\u09B0|\u09AB\u09CD\u09B2\u09C7\u0995\u09CD\u09B8|\u09AA\u09BF\u09AD\u09BF\u09B8\u09BF|\u09AD\u09BF\u09A8\u09BE\u0987\u09B2|\u09AB\u09C7\u09B8\u09CD\u099F\u09C1\u09A8|\u09A1\u09BF\u099C\u09BF\u099F\u09BE\u09B2\s*\u09AA\u09CD\u09B0\u09BF\u09A8\u09CD\u099F|রোলের\s*(?:দৈর্ঘ্য|লম্বা|চওড়া)/i.test(raw)) {
    return {
      diagram: "none",
      suggestedRoute: "/job?mode=digital",
      reply: bn
        ? `### ডিজিটাল প্রিন্ট — ব্যানার / ফ্লেক্স / PVC স্টিকার কীভাবে কাজ করে?\n\nবড় মাপের ব্যানার, ফ্লেক্স, ফেস্টুন, PVC বা ভিনাইল স্টিকারের জন্য **ডিজিটাল প্রিন্ট** পাতা ব্যবহার করুন (Foot, Inch বা CM এককে হিসাব করা যায়):\n\n- **আপনার নিজের মেশিন না থাকলে (শুধু কাস্টমার রেট হিসাব):** রোলের চওড়া বা রোলের দৈর্ঘ্য (164 ft) **কিছুই দেওয়ার দরকার নেই!** নিচের *"মিডিয়া ও রোল (ইচ্ছা হলে — যাদের মেশিন আছে)"* অংশটি ফাঁকা রাখুন। শুধু ব্যানারের চওড়া × উচ্চতা, পিস সংখ্যা আর **কাস্টমারের রেট (৳ / sq ft)** দিলেই মোট স্কয়ার ফিট × রেট অনুযায়ী দাম বের হয়ে যাবে।\n- **নিজের ডিজিটাল মেশিন থাকলে (দোকানদারের জন্য):** ঐচ্ছিক **মিডিয়া ও রোল** অংশটি খুলে রোলের চওড়া (যেমন 3, 4, 5, 6, 8, 10 ft), রোলের দৈর্ঘ্য (সাধারণত 164 ft) ও মিডিয়া কেনা দর দিন — অ্যাপ রোল কত ফুট লাগবে, শুরুর/পাশের নষ্ট, কোন রোলে অপচয় সবচেয়ে কম এবং জোড়া (joint) লাগবে কি না ছবি-সহ দেখিয়ে দেবে।\n- **বোর্ড পেস্টিং:** চাইলে PVC বা ফোম বোর্ড পেস্টিং ও বোর্ড লেআউটও একসাথে হিসাব করা যায়।\n\nকোনো ব্যানারের মাপ দিয়ে হিসাব করে দেখতে চান?`
        : `### How Digital Print (Banner / Flex / PVC Sticker) Works\n\nUse **Digital Print** for wide-format PVC/Flex banners, vinyl stickers, festoons, and signboards (supports Foot, Inch, or CM):\n\n- **If you do NOT own a banner machine (quick quote / outsourcing):** You do **NOT** need to fill in roll width, roll length (164 ft), or media buy rate! Leave the optional *"Media & Roll (optional — for machine owners)"* section blank. Just enter Width × Height, Quantity, and **Customer rate per sq ft** — PressForma calculates total sq ft × rate immediately.\n- **If you DO own a banner machine:** Open the optional **Media & Roll** section and enter roll width (e.g. 3–10 ft), roll length (standard 164 ft), and buy rate per sq ft. PressForma computes roll length used, start/side/gap waste, best roll width, and panel joints when wider than the roll.\n- **Board Pasting:** Optionally add PVC/foam board pasting with board cutting drawings.\n\nWould you like to estimate a banner size right now?`,
    };
  }

  // Books & Notes / Ledger / Orders / Parties
  // Recycle Bin / Restore help
  if (/recycle\s*bin|trash|recover|restore\s*(?:work|quote|memo|note)|রিসাইকেল\s*বিন|মুছে\s*গেলে|ডিলিট.*ফেরত|ফেরত\s*আন/i.test(raw)) {
    return {
      diagram: "none",
      suggestedRoute: "/recycle-bin",
      reply: bn
        ? `### রিসাইকেল বিন (Recycle Bin) — মুছে ফেলা কাজ ফেরত আনা\n\nভুল করে কোনো হিসাব, ক্যাশ মেমো, নোট বা ফোল্ডার মুছে ফেললেও চিন্তার কিছু নেই:\n\n- **৩০ দিন নিরাপদ সংরক্ষণ:** মুছে ফেলা প্রতিটি জব কোটেশন, ক্যাশ মেমো, নোট ও নোট ফোল্ডার **৩০ দিন পর্যন্ত রিসাইকেল বিনে** জমা থাকে।\n- **এক ক্লিকে ফেরত (Restore):** রিসাইকেল বিন খুলে পছন্দের কাজের পাশে **Restore / ফেরত আনুন** চাপলেই সেটি আবার আগের জায়গায় (সেভ করা কাজ বা নোটে) ফিরে আসবে।\n- **স্থায়ীভাবে মোছা:** চাইলে এককভাবে অথবা **Empty Bin** চেপে একেবারে মুছে মেমোরি খালি করতে পারবেন।`
        : `### Recycle Bin — Recover Deleted Work\n\nAccidentally deleted a calculation, Cash Memo, note, or folder? It is not lost immediately:\n\n- **30-Day Recovery Window:** Deleted calculations, Cash Memos, notes, and note folders stay safely in **Recycle Bin for 30 days**.\n- **1-Tap Restore:** Open Recycle Bin and tap **Restore** on any item to return it straight back to Saved Work or Notes.\n- **Permanent Delete:** You can also permanently delete individual items or empty the bin anytime to free up storage.`,
    };
  }

  // Quick Tasks help
  if (/quick\s*task|কুইক\s*কাজ|কুইক\s*টাস্ক/i.test(raw)) {
    return {
      diagram: "none",
      suggestedRoute: "/quick-tasks",
      reply: bn
        ? `### কুইক কাজ (Quick Tasks) কীভাবে ব্যবহার করবেন?\n\nদোকানের ছোট ছোট জরুরি কাজ মনে রাখার সবচেয়ে সহজ তালিকা হলো **কুইক কাজ**:\n\n- **নতুন কাজ যোগ:** কাজের নাম, বিবরণ এবং চাইলে ডেডলাইন তারিখ-সময় লিখে সেভ করুন।\n- **স্মার্ট ফিল্টার:** **সব**, **চলমান কাজ**, **সময় বেশি নেই (Soon)** এবং **সময় শেষ (Late)** — এই ফিল্টার দিয়ে জরুরি কাজ সাথে সাথে খুঁজে নিন।\n- **উপর-নিচে সাজানো ও শেষ করা:** তীর চিহ্ন দিয়ে কাজের অগ্রাধিকার বদলানো যায়, আর বাম পাশের গোল ঘরে চাপ দিলেই কাজটি **শেষ হওয়া কাজ** ট্যাবে চলে যায় (৩০ দিন পর অটো পরিষ্কার হয়)।`
        : `### How Quick Tasks Works\n\nUse **Quick Tasks** for fast, urgent daily print-shop reminders:\n\n- **Add fast:** Enter a task title, optional details, and due date/time.\n- **Smart filters:** Switch between **All**, **Running**, **Due Soon**, and **Overdue** instantly.\n- **Reorder & Complete:** Move urgent tasks up/down and tap the circle to mark done (completed items automatically clear after 30 days).`,
    };
  }

  // Order Book & production steps help
  if (/order\s*book|order\s*track|production\s*step|অর্ডারের\s*খাতা|অর্ডার\s*ট্র্যাক|কাজের\s*ধাপ|ধাপগুলো/i.test(raw) && !/\d+\s*x\s*\d+/i.test(raw)) {
    return {
      diagram: "none",
      suggestedRoute: "/orders",
      reply: bn
        ? `### অর্ডারের খাতা (Order Book) ও কাজের ধাপ ট্র্যাকিং\n\nকাস্টমারের প্রতিটি চলমান অর্ডার শুরু থেকে ডেলিভারি পর্যন্ত ট্র্যাক করার জন্য **অর্ডারের খাতা** ব্যবহার করুন:\n\n- **এক অর্ডারে একাধিক পণ্য:** প্রতিটি পণ্যের আলাদা **বিবরণ/নোট** এবং প্রুফ বা কাজের **ছবি ও ভিডিও** সংরক্ষণ করা যায়।\n- **১৪টি ডিফল্ট প্রিন্টিং ধাপ (Steps Checklist):** *ডিজাইন, প্রুফ, প্লেট, ছাপা, লেমিনেশন, ফয়েল, এমবস, স্পট ইউভি, ডাই কাটিং, বাঁধাই, সেলাই, কাটিং, প্যাকিং ও ডেলিভারি*।\n- **নিজের মতো ধাপ যোগ ও বদলানো:** আপনি চাইলে নিজের দোকানের কাজের ধরন অনুযায়ী নতুন ধাপ লিখে যোগ করতে বা পুরোনো ধাপ বদলাতে পারবেন। প্রতিটি ধাপ শেষ হলে টিক দিলেই এক নজরে বোঝা যায় অর্ডারটি এখন কোন পর্যায়ে আছে!`
        : `### Order Book & Production Step Tracking\n\nTrack every active customer order from artwork to delivery in **Orders**:\n\n- **Multiple products per order:** Store detailed job notes plus proof/work **photos and videos** for each product.\n- **14 Built-in Production Steps:** *Design, Proof, Plate, Print, Lamination, Foil, Emboss, Spot UV, Die Cutting, Binding, Sewing, Cutting, Packing, and Delivery*.\n- **Fully Customizable Steps:** Add your own shop-specific steps or edit/remove steps anytime, and tick off completed steps per product to see live progress at a glance.`,
    };
  }

  // Staff & Parties ledger help
  if (/staff|party|parties|কর্মচারী|পার্টি\s*খাতা|স্টাফ/i.test(raw) && !/\d+\s*x\s*\d+/i.test(raw)) {
    return {
      diagram: "none",
      suggestedRoute: "/parties",
      reply: bn
        ? `### কর্মচারী ও পার্টি খাতা (Staff & Parties Ledger)\n\nকর্মচারী, কাস্টমার, সাপ্লায়ার ও অন্যান্যদের রেকর্ড আলাদা করে গুছিয়ে রাখার জন্য এটি ব্যবহৃত হয়:\n\n- **গ্রুপ ও আলাদা কার্ড:** কর্মচারী, কাস্টমার বা সাপ্লায়ার আলাদা গ্রুপ করে প্রত্যেকের নাম ও যোগাযোগ রাখা যায়।\n- **তারিখসহ একাধিক নোট:** প্রতিটি ব্যক্তির নিচে তারিখ দিয়ে যত খুশি নোট/হিসাবের বিবরণ (যেমন কাজের তথ্য, বেতন বা অগ্রিমের নোট, ডেলিভারি নির্দেশনা) লিখে রাখা যায়।\n- **প্রিন্টযোগ্য ইতিহাস:** যেকোনো সময় একজন ব্যক্তির পুরো ইতিহাস পরিষ্কারভাবে প্রিন্ট বা PDF করে নিতে পারবেন।`
        : `### Staff & Parties Ledger\n\nKeep organized records for staff members, customers, and suppliers:\n\n- **Groups & Profiles:** Organize people by group with contact details.\n- **Dated Written Entries:** Add multiple dated notes under each person (work records, advance/salary notes, supplier instructions).\n- **Printable History:** Generate a clean printable history sheet for any person whenever needed.`,
    };
  }

  // Notes help
  if (/\bnotes?\b|নোট\s*(?:পাতা|খাতা|কী|কিভাবে|কীভাবে|রাখ)/i.test(raw) && !/(?:books|orders)\s*&?\s*notes|hisaber\s*khata|\d+\s*x\s*\d+/i.test(raw)) {
    return {
      diagram: "none",
      suggestedRoute: "/notes",
      reply: bn
        ? `### নোট (Cloud Notes) কীভাবে কাজ করে?\n\nযেকোনো প্রোডাক্ট, কাগজের মাপ, পার্টির নির্দেশনা বা দোকানের দরকারি তথ্য ক্লাউডে গুছিয়ে রাখার জায়গা হলো **নোট**:\n\n- **ফোল্ডার ও গ্রুপ:** বিষয় বা কাস্টমার অনুযায়ী আলাদা ফোল্ডার ও গ্রুপ বানিয়ে নোট সাজানো যায়।\n- **লেখা, ছবি, অডিও ও ভিডিও:** শুধু লেখা নয় — কাজের ছবি, ভয়েস নোট (অডিও) বা ছোট ভিডিও সংরক্ষণ করা যায়।\n- **রিসাইকেল বিন সুরক্ষা:** কোনো নোট বা ফোল্ডার মুছে ফেললে ৩০ দিন রিসাইকেল বিনে থাকে, তাই সহজেই ফেরত আনা যায়।`
        : `### How Cloud Notes Works\n\nUse **Notes** to store product specs, measurements, customer requirements, or any shop record in the cloud:\n\n- **Folders & Groups:** Organize notes cleanly into folders and groups.\n- **Rich Media:** Save written entries alongside photos, audio voice notes, and videos.\n- **Recycle Bin Safety:** Deleted notes and folders stay recoverable in Recycle Bin for 30 days.`,
    };
  }

  if (/(?:books|orders)\s*&?\s*notes|hisaber\s*khata|ledger|khata|হিসাবের\s*খাতা|হিসাব\s*ও\s*নোট|অর্ডার/i.test(raw) && !/\d+\s*x\s*\d+/i.test(raw)) {
    return {
      diagram: "none",
      suggestedRoute: "/books",
      reply: bn
        ? `### হিসাবের খাতা ও নোট (Orders & Notes) — পুরো ব্যবসার খাতা\n\nএটি আপনার প্রেসের দৈনন্দিন কাজ গুছিয়ে রাখার মূল কেন্দ্র। এর ভেতরে আছে:\n\n- **১. কুইক কাজ (Quick Tasks):** ছোট জরুরি কাজ ডেডলাইন ও ফিল্টার-সহ মনে রাখা — গোল ঘরে চাপলেই শেষ (৩০ দিন পর অটো পরিষ্কার)।\n- **২. অর্ডারের খাতা (Orders):** কাস্টমারের চলমান অর্ডারে একাধিক পণ্যের নোট, ছবি/ভিডিও এবং **১৪টি প্রিন্টিং ধাপের চেকলিস্ট** (ডিজাইন → প্রুফ → প্লেট → ছাপা → লেমিনেশন → ডাই-কাটিং → বাঁধাই → প্যাকিং → ডেলিভারি; নিজের মতো ধাপও যোগ/বদলানো যায়)।\n- **৩. কর্মচারী ও পার্টি খাতা (Staff / Parties):** কর্মচারী, কাস্টমার ও সাপ্লায়ারের গ্রুপ করে তারিখসহ একাধিক নোট এবং প্রিন্টযোগ্য ইতিহাস।\n- **৪. ক্লাউড নোট (Notes):** ফোল্ডার করে যেকোনো প্রোডাক্ট বা বিষয়ের লেখা, ছবি, অডিও ও ভিডিও রাখা (মুছে ফেললেও ৩০ দিন রিসাইকেল বিনে থাকে)।\n- **৫. আজকের কাজ (Today):** আজকের ডেডলাইনের অর্ডার ও কাজ এক নজরে দেখা।`
        : `### Orders & Notes — Complete Shop Management Hub\n\nOrders & Notes brings all daily print-shop tracking into one place:\n\n- **1. Quick Tasks:** Fast urgent reminders with deadlines, Running/Due Soon/Overdue filters, and 1-tap completion.\n- **2. Order Book:** Track customer orders with multiple products, per-product notes, photos/videos, and an editable **14-step production checklist** (Design → Proof → Plate → Print → Lamination → Die Cutting → Binding → Packing → Delivery, plus your own custom steps).\n- **3. Staff & Parties Ledger:** Group staff, customers, and suppliers with dated written notes and printable history.\n- **4. Cloud Notes:** Folder-organized text, photos, audio, and video notes (30-day Recycle Bin recovery).\n- **5. Today's Tasks:** Instant overview of everything due today.`,
    };
  }

  // Cash memo / quotation page help
  if (/\b(quotation|bill|invoice)\b|cash\s*memo\s*(page|section|ki|kivabe)|\u0995\u09CD\u09AF\u09BE\u09B6\s*\u09AE\u09C7\u09AE\u09CB.*(\u0995\u09C0|\u0995\u09BF\u09AD\u09BE\u09AC\u09C7|\u0995\u09C0\u09AD\u09BE\u09AC\u09C7)/i.test(raw)) {
    return {
      diagram: "none",
      suggestedRoute: "/quotation",
      reply: bn
        ? `### বিল / ক্যাশ মেমো ও কোটেশন পাতা কীভাবে কাজ করে?\n\nকাস্টমারকে দেওয়ার জন্য প্রফেশনাল **Quotation** বা **Cash Memo** বানানোর সম্পূর্ণ ব্যবস্থা এখানে আছে:\n\n- **নিজের দোকানের তথ্য ও স্বাক্ষর:** দোকানের নাম, ঠিকানা, ফোন ও স্বাক্ষরের ছবি একবার দিলে পরের মেমোগুলোতে নিজে থেকেই বসে যাবে।\n- **সহজ আইটেম এন্ট্রি:** হাতে লিখতে পারবেন, যেকোনো জব ক্যালকুলেটর থেকে ১ ক্লিকে আনতে পারবেন, অথবা ভেতরের **AI Assist** দিয়ে কাস্টমারের লেখা/স্ক্রিনশট থেকে অটো পূরণ করতে পারবেন।\n- **জমা/বাকি ও শর্তাবলি:** Paid (জমা), Due (বাকি) এবং নিচের শর্তাবলি (Terms) নিজের মতো যোগ-বিয়োগ করা যায়।\n- **Draft ও Final সেভ:**\n  - **Draft সেভ** করলে খসড়া হিসেবে **সেভ করা কাজ**-এ জমা থাকে — পরে আবার খুলে এডিট করতে পারবেন।\n  - **Final সেভ** করলে চূড়ান্ত বিল/কোটেশন হিসেবে সেভ হয়। শুধু PDF ডাউনলোড করলে ড্রাফট/ফাইনাল স্ট্যাটাস বদলায় না।\n- **রিসেট, WhatsApp, অর্ডার ও রিসাইকেল বিন:** লাল **রিসেট** বোতামে নতুন মেমো শুরু করা যায়, WhatsApp-এ শেয়ার বা অর্ডার খাতায় পাঠানো যায়, আর মুছে ফেললে **৩০ দিন রিসাইকেল বিনে** থাকে।`
        : `### How Bill / Cash Memo & Quotation Works\n\nCreate clean, customer-ready **Quotations** and **Cash Memos**:\n\n- **Shop Header & Signature:** Enter your shop name, address, phone, and upload your signature once — PressForma remembers them for future memos.\n- **3 Ways to Add Items:** Type manually, import in 1 click from any calculator, or use built-in **AI Assist** to extract client/item details from pasted text or screenshots.\n- **Paid/Due & Terms:** Toggle Paid/Due amounts and customize terms lines.\n- **Draft vs Final Save:** Tap **Save Draft** for work-in-progress memos you'll edit later, or **Save Final** when confirmed (downloading PDF never changes Draft/Final stage). Saved memos live in **Saved Work**, and deleted ones stay recoverable in **Recycle Bin for 30 days**.\n- **Reset, PDF, WhatsApp & Orders:** Use the red **Reset** button to clear, download print-ready PDF, share to WhatsApp, or open the confirmed job directly in the **Order Book**.`,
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