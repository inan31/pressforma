// Offline help answers for finishing costs, calendar, plates/machines for beginners, and worked examples.
// Kept separate from appGuide.ts to keep files modular and readable.
import type { DiagramKey, SuggestedRoute } from "./appGuide";

export type FinishingHelpMatch = {
  reply: string;
  diagram: DiagramKey;
  suggestedRoute: SuggestedRoute;
};

/** Match finishing, calendar, plate-per-colour, extra-cost boxes, and worked-example questions (bn/en). */
export function matchFinishingOrCalendarHelp(raw: string, bn: boolean): FinishingHelpMatch | null {
  // 1. Worked step-by-step examples (Leaflet 5.5x8.5 / Cash Memo 7x10)
  if (/(?:worked\s*example|calculation\s*example|leaflet\s*example|cash\s*memo\s*example|step[\s-]*by[\s-]*step\s*example|example\s*(?:of|for)\s*(?:leaflet|cash\s*memo|printing|cutting)|উদাহরণ\s*দিয়ে|হিসাবের\s*উদাহরণ|লিফলেট.*উদাহরণ|ক্যাশ\s*মেমো.*উদাহরণ|একটা\s*উদাহরণ)/i.test(raw)) {
    return {
      diagram: "none",
      suggestedRoute: "/manual#worked-examples",
      reply: bn
        ? `### হাতে-কলমে প্রিন্টিং হিসাবের ২টি সহজ উদাহরণ\n\n**উদাহরণ ১: লিফলেট (5.5 × 8.5 ইঞ্চি) — 4,000 পিস, 4 রঙ, ১ পাশ**\n1. বাজারের ফুল শিট **23 × 36 ইঞ্চি** কেটে **4 টুকরা** করলে প্রতিটি প্রেস শিট হয় **11.5 × 18 ইঞ্চি** (GTO মেশিনে ধরে)।\n2. প্রতি 11.5 × 18 শিটে 5.5 × 8.5 লিফলেট বসে **4 আপ** (2 × 2 = 11 × 17 ইঞ্চি, বাকিটা গ্রিপার ও কাটিং মার্জিন)।\n3. প্রেস শিট: 4,000 ÷ 4 আপ = **1,000 প্রেস শিট** (+ মেক-রেডি স্পেয়ার 50–100 শিট)। ফুল শিট: 1,000 ÷ 4 = **250 ফুল শিট** (+ স্পেয়ার)।\n4. প্লেট ও ছাপা: 4 রঙ = **4 প্লেট**। 1,000 শিট = 1 হাজার ব্লক → **4 প্লেট × 1 হাজার × আপনার প্রতি হাজারের রেট** (প্লেটের দাম আলাদা)।\n\n**উদাহরণ ২: ক্যাশ মেমো (7 × 10 ইঞ্চি) — 2,000 পাতা, 1 রঙ**\n- 23 × 36 ফুল শিট **2 টুকরা** করলে হয় **18 × 23 (Demai)** → প্রতি শিটে বসে **4 আপ** → 2,000 ÷ 4 = **500 প্রেস শিট** (250 ফুল শিট)। (4 টুকরা করে GTO-তে দিলে 2 আপ।)\n- 1,000-এর নিচে পূর্ণ 1 হাজার ধরা হয় → **1 প্লেট × 1 হাজার × রেট** + নাম্বারিং/পারফোরেশন/বাঁধাই।\n\n*(শুধু বোঝার উদাহরণ — চূড়ান্ত দামের জন্য Settings ও ক্যালকুলেটরে আপনার দোকানের নিজস্ব দর বসান।)*\n\nআপনার নিজের কোনো কাজের মাপ ও পিস বললে কি একসাথে হিসাব সাজিয়ে দেব?`
        : `### Two Worked Step-by-Step Printing Examples\n\n**Example 1: Leaflet (5.5 × 8.5 in) — 4,000 pcs, 4-colour, 1-side**\n1. Cut a **23 × 36 in** parent sheet into **4 pieces** → each press sheet is **11.5 × 18 in** (fits a GTO 13×19 press).\n2. On each 11.5 × 18 sheet, 5.5 × 8.5 fits **4 ups** (2 × 2 = 11 × 17 in, leaving gripper & trim allowance).\n3. Press sheets: 4,000 ÷ 4 = **1,000 press sheets** (+ 50–100 make-ready spare). Full sheets: 1,000 ÷ 4 = **250 parent sheets** (+ spare).\n4. Plates & print: 4 colours = **4 plates**; 1,000 sheets = 1 block → **4 plates × 1 block × your rate per 1,000** (plates priced separately).\n\n**Example 2: Cash Memo (7 × 10 in) — 2,000 sheets, 1-colour**\n- Cut 23 × 36 into **2 pieces** for **18 × 23 (Demai)** → **4 ups** per sheet → 2,000 ÷ 4 = **500 press sheets** (250 full sheets). (Cut into 4 for GTO gives 2 ups.)\n- Under 1,000 still bills as 1 full block → **1 plate × 1 block × your rate** + numbering, perforation & binding.\n\n*(Examples only — set your own shop rates in Settings or the calculator for final quotes.)*\n\nWould you like to try your own product size and quantity in Single Job?`,
    };
  }

  // 2. Calendar (Wall & Desk, months per side 1/2/3/4/6 or custom)
  if (/\bcalendars?\b|desk\s*calendar|wall\s*calendar|(?:1|2|3|4|6)\s*months?\s*(?:per\s*side|calendar)|ক্যালেন্ডার|ডেস্ক\s*ক্যালেন্ডার|ওয়াল\s*ক্যালেন্ডার|(?:১|২|৩|৪|৬|1|2|3|4|6)\s*মাস.*(?:পাতা|শিট|পাশ)/i.test(raw)) {
    return {
      diagram: "none",
      suggestedRoute: "/job?mode=calendar",
      reply: bn
        ? `### ক্যালেন্ডার ক্যালকুলেটর (ওয়াল ও ডেস্ক) কীভাবে কাজ করে?\n\n**১. ওয়াল ক্যালেন্ডার (দেয়ালে ঝোলানো):**\n- পাতার মাপ, কপি ও **কয় পাতা (টপ শিট ছাড়া)** বাছুন — দ্রুত বাটন আছে: **1, 3, 4, 6, 12 পাতা**।\n- **ছাপা কোন দিকে:** *শুধু সামনে* (যেমন 12 পাতায় 12 মাস, পিছন খালি) অথবা *সামনে-পিছনে দুই দিকেই* (যেমন 6 পাতায় 12 মাস)।\n- **উপরে টপ শিট আছে?** *নেই*, *আছে — একই কাগজে* (+1 পাতা, যেমন 12 → 13), বা *আছে — অন্য কাগজে* (যেমন আর্ট কার্ড, নিচে ধাপ 6-এ আলাদা কাগজ ও দাম দিন)।\n\n**২. ডেস্ক ক্যালেন্ডার (টেবিলে দাঁড়ানো):**\n- **এক পাশে কয়টা মাস থাকবে?** বাটন থেকে বাছুন **1, 2, 3, 4 বা 6 মাস** অথবা **নিজে দিন (Custom)** চেপে রিংয়ের মোট শিট লিখুন।\n- **শুরুতে কভার পাতা** ও **শেষে বছরের পাতা** টিক চালু রাখলে প্রতিটি মাসের নকশা ২ বার ছাপা হয় (টেবিলের দুই পাশ থেকেই দেখার জন্য) — রিংয়ে শিট লাগে:\n  - **1 মাস/পাশ:** 13 শিট (26 দিক) · **2 মাস:** 7 শিট (14 দিক) · **3 মাস:** 5 শিট (10 দিক) · **4 মাস:** 4 শিট (8 দিক) · **6 মাস:** 3 শিট (6 দিক)।\n- রিং-বাইন্ড ডেস্ক ক্যালেন্ডারের পিছনের নকশা ১৮০° উল্টো বসাতে হয়, আর দুই পাশের ছাপায় অ্যাপ নিজেই Sheetwise ও Work-and-Turn তুলনা করে সবচেয়ে সাশ্রয়ী কার্ডটি বেছে দেয়।\n\nআপনি কি ওয়াল না ডেস্ক ক্যালেন্ডার হিসাব করতে চান?`
        : `### How the Calendar Calculator Works (Wall & Desk)\n\n**1. Wall Calendar:**\n- Enter page size, copies, and **leaf count (without top sheet)** using quick buttons: **1, 3, 4, 6, or 12 leaves**.\n- **Printed sides:** *Front only* (e.g. 12 leaves = 12 months, back blank) or *Front and back* (e.g. 6 leaves = 12 months).\n- **Top sheet?:** *No*, *Yes — same paper* (+1 leaf, e.g. 12 → 13), or *Yes — other paper* (e.g. art card priced in Step 6).\n\n**2. Desk Calendar:**\n- Choose **How many months on one side?**: **1, 2, 3, 4, or 6 months**, or tap **Custom** to enter exact ring sheets.\n- With **Cover side at the start** and **Year page at the end** ticked, each month prints twice (so both sides of the desk see it):\n  - **1 mo/side:** 13 sheets (26 sides) · **2 mo:** 7 sheets (14 sides) · **3 mo:** 5 sheets (10 sides) · **4 mo:** 4 sheets (8 sides) · **6 mo:** 3 sheets (6 sides).\n- Back sides are imposed 180° upside down for ring flipping, and PressForma automatically compares Sheetwise vs Work-and-Turn to highlight the cheapest machine card.\n\nWould you like to open the Calendar calculator and try a Wall or Desk setup?`,
    };
  }

  // 3. Lamination (per square inch, matte vs gloss vs Spot UV)
  if (/laminat|spot\s*uv|ল্যামিনেশন|লেমিনেশন|নেমিনেশন|এলিমিনেশন|লিমিটেশন|ম্যাট\s*লেম|গ্লস\s*লেম|স্পট\s*(?:ইউভি|uv)/i.test(raw)) {
    return {
      diagram: "none",
      suggestedRoute: "/manual#lamination",
      reply: bn
        ? `### ল্যামিনেশন খরচ কীভাবে হিসাব হয় (প্রতি বর্গ ইঞ্চি)?\n\nবাণিজ্যিক প্রেসে ম্যাট (Matte) বা গ্লস (Gloss) ল্যামিনেশন সাধারণত পুরো প্রেস শিটের **প্রতি বর্গ ইঞ্চি (sq inch)** অনুযায়ী হিসাব হয়:\n\n- **সূত্র:** \`শিটের চওড়া (ইঞ্চি) × উচ্চতা (ইঞ্চি) × শিট সংখ্যা × প্রতি বর্গ ইঞ্চি দর\`\n- **ম্যাট বনাম গ্লস ও স্পট UV:** ম্যাট ল্যামিনেশন নরম প্রিমিয়াম ফিনিশ দেয় (বক্স, কার্ড, বইয়ের কভার); গ্লস উজ্জ্বল ও চকচকে। আর **স্পট UV** পুরো শিটে নয় — শুধু লোগো বা নির্দিষ্ট অংশে চকচকে প্রলেপ দেয়।\n- **উদাহরণ (শুধু বোঝার জন্য — আপনার নিজস্ব দর বসান):** 18 × 23 ইঞ্চি শিট = 414 বর্গ ইঞ্চি। 1,000 শিটে উদাহরণ দর 0.005 ধরলে: \`18 × 23 × 1,000 × 0.005 = 2,070\`।\n- **প্রেসফর্মায় কোথায় বসাবেন:** ক্যালকুলেটরের নিচে **বাড়তি খরচ → খরচ যোগ → 'সেটিং থেকে নিন…' → লেমিনেশন** বাছুন এবং ৪টি গুণের ঘরে \`চওড়া × উচ্চতা × শিট × দর\` দিন।\n\nআপনি কি ফয়েল, এমবস বা ডাই-কাটিং হিসাবও জানতে চান?`
        : `### How Lamination Is Charged (Per Square Inch)\n\nMatte and Gloss film lamination is priced by full press-sheet area in **square inches**:\n\n- **Formula:** \`Sheet W (in) × Sheet H (in) × Sheet Count × Rate per sq inch\`\n- **Matte vs Gloss vs Spot UV:** Matte gives a smooth, glare-free premium look (boxes, covers, cards); Gloss gives a bright shine. **Spot UV** coats only selected highlights (like a logo) rather than the full sheet.\n- **Example (example only — set your own shop rate):** 18 × 23 in = 414 sq in. For 1,000 sheets at an example rate of 0.005/sq in: \`18 × 23 × 1,000 × 0.005 = 2,070\`.\n- **Where to enter in PressForma:** In any calculator's **Extra Costs** section, tap **Add cost → Pick from Settings → Lamination**, and enter \`W × H × sheets × rate\` in the 4 multiply boxes.\n\nWould you also like to see how Foil, Emboss, or Die-Cutting costs work?`,
    };
  }

  // 4. Foil & Emboss (block making per sq inch + running/stamping charge)
  if (/\b(?:hot\s*)?foil(?:ing)?\b|\b(?:em|de)boss(?:ing)?\b|foil\s*block|emboss\s*block|ফয়েল|এমবস|এম্বস|এম্বুশ|ব্লক\s*(?:তৈরি|খরচ|রেট)/i.test(raw)) {
    return {
      diagram: "none",
      suggestedRoute: "/manual#foil-emboss",
      reply: bn
        ? `### ফয়েল ও এমবস খরচ (ব্লক তৈরি + মারার খরচ)\n\nফয়েল (Gold/Silver Hot Foil) এবং এমবস (Emboss) — দুটি কাজেই সবসময় **আলাদা ২টি খরচ** থাকে:\n\n1. **ব্লক তৈরি খরচ (এককালীন):** যে অংশে ফয়েল বা এমবস হবে সেই ডিজাইনের ধাতব ব্লক বানাতে হয় — হিসাব হয় **ব্লকের চওড়া (ইঞ্চি) × উচ্চতা (ইঞ্চি) × প্রতি বর্গ ইঞ্চি দর** (খুব ছোট ব্লকে মিনিমাম চার্জ থাকতে পারে)। পরের রিপিট অর্ডারে একই ব্লক আবার কাজে লাগে।\n2. **মারার খরচ (রানিং / Stamping):** ব্লক মেশিনে বসিয়ে শিট বা পিসে ছাপ মারার মজুরি — সাধারণত **প্রতি 1,000 ইম্প্রেশনে (কমপক্ষে 1,000)** অথবা প্রতি পিস দরে হিসাব হয়।\n\n- **উদাহরণ (শুধু বোঝার জন্য — নিজের দর বসান):** 3 × 2 ইঞ্চি লোগো = 6 বর্গ ইঞ্চি ব্লক (এককালীন) + 2,000 শিটে মারার খরচ = 2 হাজার × আপনার প্রতি হাজারের রেট।\n- **কোথায় বসাবেন:** ক্যালকুলেটরের **বাড়তি খরচ → খরচ যোগ → 'ফয়েল ও এমবস'** গ্রুপে ব্লক খরচ ও মারার খরচ ২টি আলাদা লাইনে যোগ করুন।\n\nডাই-কাটিং বা পেস্টিংয়ের নিয়মও কি দেখতে চান?`
        : `### Foil Stamping & Embossing Costs (Block Making + Running Charge)\n\nBoth hot foil stamping and raised embossing always have **two separate costs**:\n\n1. **Block Making (one-time):** A metal die block is made for the logo/artwork area — priced as **Block W (in) × Block H (in) × rate per sq inch** (small blocks often carry a minimum charge). Keep the block to reuse on repeat orders.\n2. **Stamping / Running Charge:** Press running labour to stamp each sheet or piece — typically billed **per 1,000 impressions (minimum 1,000)** or per piece.\n\n- **Example (example only — set your own shop rate):** A 3 × 2 in logo = 6 sq in block (one-time) + stamping for 2,000 sheets = 2 blocks × your rate per 1,000.\n- **Where to enter in PressForma:** In **Extra Costs → Add cost → Foil & Emboss**, add one line for the block (\`W × H × rate\` or fixed Total) and one line for the stamping run.\n\nWould you like to check Die-Cutting or Lamination next?`,
    };
  }

  // 5. Die-Cutting (dies making + running charge) — skip if explicitly asking about die-cut gap only
  if (/(?:die[\s-]*cut(?:ting)?|\bdies\b|die\s*making|ডাইস|ডাই[\s-]*কাট|ডাইকাটিং)/i.test(raw) && !/(?:gap|গ্যাপ|gripper|গ্রিপার|bleed|ব্লিড)/i.test(raw)) {
    return {
      diagram: "none",
      suggestedRoute: "/manual#die-cutting",
      reply: bn
        ? `### ডাই-কাটিং খরচ (ডাইস তৈরি + কাটার / মারার খরচ)\n\nবক্স, শপিং ব্যাগ, ফোল্ডার বা কাস্টম শেপের কাজে ডাই-কাটিংয়ের **২টি আলাদা খরচ** যোগ হয়:\n\n1. **ডাইস (Dies) তৈরি খরচ (এককালীন):** কাঠের বোর্ডে কাটিং ও ক্রিজিং (ভাঁজের) স্টিল ব্লেড বসিয়ে ডাইস বানানো হয়। ব্লেডের দৈর্ঘ্য ও জটিলতা অনুযায়ী দাম হয়; একই ডাইস পরের অর্ডারে আবার ব্যবহার করা যায়।\n2. **ডাই-কাটিং মারার খরচ (রানিং):** মেশিনে শিটগুলো কাটা ও ক্রিজ করার মজুরি — সাধারণত **প্রতি 1,000 শিটে (কমপক্ষে 1,000)** বা প্রতি পিস দরে হিসাব হয়।\n\n- **ব্লেড গ্যাপ টিপস:** পাশাপাশি দুটি ডাই-ব্লেডের মাঝে **3–4 mm** (ভারী বোর্ডে **5–6 mm**) গ্যাপ রাখুন যেন কাঠ ভেঙে না যায়।\n- **কোথায় বসাবেন:** ক্যালকুলেটরের **বাড়তি খরচ → খরচ যোগ → 'ডাইস ও কাটিং'** গ্রুপে ডাইস তৈরি (ফিক্সড মোট) ও মারার খরচ যোগ করুন।\n\nপেস্টিং বা বক্সের ওপেন সাইজ নিয়ে জানতে চান?`
        : `### Die-Cutting Costs (Die Making + Running Charge)\n\nDie-cutting for boxes, shopping bags, folders, or custom shapes always has **two separate costs**:\n\n1. **Die ("Dies") Making (one-time):** A wooden board fitted with steel cutting and creasing rules, priced by blade length and complexity. Reuse the same die on repeat orders.\n2. **Die-Cutting Running Charge:** Machine running cost to cut and crease the sheets — usually billed **per 1,000 sheets (minimum 1,000)** or per piece.\n\n- **Blade gap tip:** Keep **3–4 mm** (or **5–6 mm** on heavy board) between adjacent steel rules so the die wood stays strong.\n- **Where to enter in PressForma:** In **Extra Costs → Add cost → Die & Cutting**, enter die making in Total (fixed) and running charge as \`blocks × rate\`.\n\nWould you also like to know how Pasting or Lamination is calculated?`,
    };
  }

  // 6. Pasting (board pasting labour + backing sheets + box flap pasting)
  if ((/\bpasting\b|\bpaste\s*(?:cost|charge|labour|labor|rate|board|box)|পেস্টিং/i.test(raw)) && !/\bpasting\s*\d+(?:\.\d+)?\b/i.test(raw)) {
    return {
      diagram: "none",
      suggestedRoute: "/manual#pasting",
      reply: bn
        ? `### পেস্টিং খরচ কীভাবে হিসাব হয়?\n\nছাপা কাগজের নিচে শক্ত বোর্ড/প্লাই জোড়া দেওয়া (মিষ্টির বক্স, শক্ত কার্টন, হার্ড কভার) বা বক্স/ব্যাগের ফ্ল্যাপ পেস্টিং — দুইভাবে হিসাব করা যায়:\n\n- **বোর্ড পেস্টিং মজুরির সূত্র:** \`ছাপা শিট সংখ্যা × জোড়া (Joins) × প্রতি শিট পেস্টিং রেট\` + নিচের বোর্ডের কাগজের দাম।\n- **একক জব (Single Job)-এ অটো পেস্টিং:** ধাপ ৪-এ **'পেস্টিং আছে?'** চালু করলেই নিচের বোর্ডের শিট কাটিং, কাগজের খরচ ও পেস্টিং মজুরি স্বয়ংক্রিয়ভাবে যোগ হয়ে যায়।\n- **বক্স/ব্যাগ ফ্ল্যাপ পেস্টিং:** প্রতি পিস বা প্রতি হাজার হিসেবে **বাড়তি খরচ → বাইন্ডিং → পেস্টিং** লাইনে বসান।\n\n*(উদাহরণ: 1,000 শিট × 1 জোড়া × আপনার প্রতি শিট দর — শুধু বোঝার জন্য, দোকানের নিজস্ব দর বসান।)*\n\nএকক জবে কোনো বক্স বা ব্যাগের হিসাব শুরু করতে চান?`
        : `### How Pasting Cost Is Calculated\n\nPressForma handles both board-to-sheet pasting (sweet boxes, rigid cartons, thick covers) and box/bag flap gluing:\n\n- **Board Pasting Formula:** \`Printed Sheets × Joins (layers joined) × Pasting Rate per sheet\` + backing board paper cost.\n- **Inside Single Job:** Turn on the **"Pasting?"** toggle to automatically compute backing sheet cutting, board material cost, and pasting labour together.\n- **Box / Bag Flap Pasting:** Add a per-piece or per-1,000 line under **Extra Costs → Binding → Pasting**.\n\n*(Example only: 1,000 sheets × 1 join × your rate per sheet — always enter your own shop rate.)*\n\nWould you like to open Single Job or check Die-Cutting costs next?`,
    };
  }

  // 7. Binding types
  if (/\b(?:binding|saddle[\s-]*stitch|perfect\s*bind|glue\s*bind|spiral\s*bind|wire[\s-]*o|section\s*sewing|hardcover)\b|বাঁধাই|বাধাই|বাইন্ডিং|স্পাইরাল|স্যাডল/i.test(raw)) {
    return {
      diagram: "none",
      suggestedRoute: "/manual#binding",
      reply: bn
        ? `### বাঁধাই (Binding) — ধরন ও কোথায় কোনটি ব্যবহার করবেন\n\n- **১. স্যাডল-স্টিচ / পিন বাইন্ডিং:** ফর্মার মাঝখানে পিন মারা হয়। পাতলা ম্যাগাজিন, ব্রোশিওর, স্কুল খাতা ও 8–64 পৃষ্ঠার বুকলেটে সবচেয়ে সাশ্রয়ী (মোটা হলে ভেতরের মার্জিনে Page Creep খেয়াল রাখুন)।\n- **২. পারফেক্ট / গ্লু বাইন্ডিং:** স্পাইন সমান করে আঠা দিয়ে র‍্যাপ-অ্যারাউন্ড কভার বসানো হয়। মোটা বই, ক্যাটালগ ও বার্ষিক প্রতিবেদনের জন্য সেরা (ভেতরে 2–3 mm স্পাইন গটার রাখুন)।\n- **৩. সেলাই ও হার্ডকভার (Section Sewing):** প্রতিটি ফর্মা সুতা দিয়ে সেলাই করে বোর্ড কভারে বাঁধা — ডায়েরি ও দীর্ঘস্থায়ী বইয়ের জন্য সবচেয়ে মজবুত।\n- **৪. স্পাইরাল / রিং বাইন্ডিং (Wire-O):** পাতা ৩৬০° সমান ঘুরে — ডেস্ক ক্যালেন্ডার, নোটপ্যাড ও মেনুর জন্য আদর্শ।\n- **কোথায় বসাবেন:** ম্যাগাজিন/ডায়েরি/ক্যালেন্ডার বা একক জবের **বাড়তি খরচ → 'বাইন্ডিং'** গ্রুপে প্রতি কপি বা ফিক্সড মোট হিসেবে যোগ করুন।\n\nম্যাগাজিন, ডায়েরি না ক্যালেন্ডারের হিসাব দেখতে চান?`
        : `### Binding Types & When to Use Each\n\n- **1. Saddle-Stitch (Pin/Wire):** Folded signatures stapled along the centre fold — most economical for 8–64 page booklets, brochures, and magazines (watch Page Creep on thicker booklets).\n- **2. Perfect / Glue Binding:** Flat milled spine glued into a wrap-around cover — ideal for thicker books, catalogues, and annual reports (leave 2–3 mm inner spine gutter).\n- **3. Section Sewing / Hardcover:** Signatures sewn with thread before casing into boards — strongest option for diaries, textbooks, and luxury books.\n- **4. Spiral / Wire-O Binding:** Punched holes with metal wire or coil so pages open 360° flat — best for desk calendars, notebooks, and menus.\n- **Where to enter:** Add per-copy or fixed binding charges under **Extra Costs → Binding** in any calculator.\n\nWould you like to check Magazine, Diary, or Calendar costing next?`,
    };
  }

  // 8. Plate per colour & offset printing charge
  if (/(?:plate\s*(?:cost|charge|count|per\s*colou?r|rate|size)|how\s*many\s*plates|printing\s*(?:charge|cost|formula)|প্লেট\s*(?:খরচ|দাম|কয়টা|সংখ্যা|হিসাব)|প্রতি\s*(?:রঙ|কালার).*প্লেট|ছাপার\s*(?:খরচ|হিসাব|রেট))/i.test(raw)) {
    return {
      diagram: "machines_compare",
      suggestedRoute: "/manual#costing",
      reply: bn
        ? `### প্লেট ও অফসেট ছাপার খরচের নিয়ম\n\n- **প্রতি মেশিনের প্লেট আলাদা:** GTO (13×19), Demai (18×23) ও Double Demai (23×36) — প্রতিটির প্লেটের মাপ ও দাম আলাদা।\n- **প্রতি রঙের জন্য ১টি প্লেট:** ১ রঙে ১ প্লেট, ২ রঙে ২ প্লেট, আর ফুল কালার (CMYK = ৪ রঙ) কাজে এক পাশে **৪টি প্লেট** লাগে। দুই পাশে 4+4 রঙ হলে **Sheetwise-এ ৮ প্লেট**, আর **Work-and-Turn / Work-and-Tumble-এ মাত্র ৪ প্লেট** লাগে!\n- **ছাপার চার্জের সূত্র:** \`প্লেট সংখ্যা × প্রতি প্লেটের হাজার ব্লক (কমপক্ষে 1,000) × প্রতি হাজারের রেট\`। (1,000-এর কম শিট হলেও পূর্ণ 1 হাজার ধরা হয়; প্লেটের দাম আলাদা যোগ হয়।)\n- **উদাহরণ (শুধু বোঝার জন্য — নিজের দর বসান):** 4 রঙ, 500 প্রেস শিট → 4 প্লেট × 1 হাজার × আপনার রেট + 4টি প্লেটের দাম।\n\nদুই পাশ ছাপার Sheetwise বনাম Work-and-Turn পার্থক্য বা একটি পূর্ণ লিফলেট উদাহরণ দেখতে চান?`
        : `### How Offset Plates & Printing Charges Work\n\n- **Separate plate per machine:** GTO (13×19), Demai (18×23), and Double Demai (23×36) each use their own plate size and plate price.\n- **One plate per ink colour:** 1 colour = 1 plate, 2 colours = 2 plates, full-colour CMYK = **4 plates** per side. For 4+4 two-sided work, **Sheetwise needs 8 plates**, while **Work-and-Turn / Work-and-Tumble needs only 4 plates**.\n- **Printing charge formula:** \`Plates × 1,000-sheet blocks per plate (min 1,000) × rate per 1,000\`. (Under 1,000 sheets still counts as 1 full block; CTP plate cost is added separately.)\n- **Example (example only — set your own shop rate):** 4 colours on 500 press sheets → 4 plates × 1 block × your rate + 4 CTP plates.\n\nWould you like to see a full worked Leaflet example or compare the 3 two-sided methods?`,
    };
  }

  // 9. Extra costs / where to enter finishing costs
  if (/(?:extra\s*costs?|finishing\s*costs?|where\s*to\s*enter.*cost|cost\s*box|বাড়তি\s*খরচ|ফিনিশিং\s*খরচ|খরচ\s*কোথায়\s*(?:লিখব|বসাব|দিব))/i.test(raw)) {
    return {
      diagram: "none",
      suggestedRoute: "/manual#extra-costs",
      reply: bn
        ? `### ক্যালকুলেটরে বাড়তি / ফিনিশিং খরচ কোথায় বসাবেন?\n\nপ্রেসফর্মার প্রতিটি ক্যালকুলেটরের নিচে **বাড়তি খরচ (Extra Costs)** অংশে **'খরচ যোগ'** বাটনে চাপুন:\n\n- **ড্রপডাউন ('সেটিং থেকে নিন…'):** ৫টি গ্রুপে সব ফিনিশিং সাজানো আছে — **লেমিনেশন** (ম্যাট, গ্লস, স্পট UV), **ফয়েল ও এমবস**, **ডাইস ও কাটিং** (ডাইস, পারফোরেশন, নাম্বারিং), **বাইন্ডিং** (সেলাই, পারফেক্ট, স্পাইরাল, পেস্টিং) ও **অন্যান্য**।\n- **৪টি গুণের ঘর \`[ ] × [ ] × [ ] × [ ] = [মোট]\`:** যে ঘরগুলোতে সংখ্যা লিখবেন শুধু সেগুলোই গুণ হয়ে মোট বের হবে (যেমন ল্যামিনেশনে \`18 × 23 × 1000 × 0.005\`)। আর এককালীন ফিক্সড খরচ (যেমন ডাইস তৈরি) হলে ৪ ঘর খালি রেখে সরাসরি **মোট** ঘরে টাকা লিখুন।\n- **Settings** পাতায় আপনার দোকানের নিয়মিত রেটগুলো আগে থেকেই সেভ করে রাখতে পারবেন।\n\nকোনো নির্দিষ্ট ফিনিশিং (যেমন ল্যামিনেশন, ফয়েল বা ডাইস) সম্পর্কে বিস্তারিত জানতে চান?`
        : `### Where to Enter Extra / Finishing Costs\n\nIn any PressForma calculator, scroll to **Extra Costs** and tap **Add cost**:\n\n- **Preset groups ('Pick from Settings…'):** Organized into 5 groups — **Lamination** (Matte, Gloss, Spot UV), **Foil & Emboss**, **Die & Cutting** (Die, Perforation, Numbering), **Binding** (Stitch, Perfect, Spiral, Pasting), and **Other**.\n- **4 Multiply Boxes \`[ ] × [ ] × [ ] × [ ] = [Total]\`:** Any filled boxes multiply automatically (e.g. \`18 × 23 × 1000 × 0.005\` for lamination). For a one-time fixed charge (like die making), leave the 4 boxes blank and type straight into **Total**.\n- Save your regular shop finishing rates in **Settings** so they are one click away.\n\nWould you like details on Lamination, Foil/Emboss, Die-Cutting, or Pasting?`,
    };
  }

  return null;
}