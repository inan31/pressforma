import { z } from "zod";
import {
  DIAGRAM_KEYS,
  PRESSFORMA_KNOWLEDGE_PROMPT,
  SUGGESTED_ROUTES,
  type DiagramKey,
  type SuggestedRoute,
} from "../knowledge/appGuide";

export { DIAGRAM_KEYS, SUGGESTED_ROUTES, type DiagramKey, type SuggestedRoute };

export const PRODUCT_TYPES = [
  "shopping_bag",
  "tuck_box",
  "autolock_box",
  "flat_print",
  "magazine",
  "diary",
  "calendar",
  "digital_banner",
  "colour_laser",
  "unsupported",
] as const;

export type ProductType = (typeof PRODUCT_TYPES)[number];
export type DimUnit = "in" | "mm" | "cm" | "ft";
export type SideMode = "single" | "double";
export type Confidence = "high" | "medium" | "low";
export type HybridPreference = "prefer_on_device" | "only_on_device" | "only_in_cloud";
export type InferenceSourceKind = "on_device" | "firebase_cloud" | "local_fallback";

export const JobSpecSchema = z.object({
  supported: z.boolean(),
  unsupportedReason: z.string().default(""),
  productType: z.enum(PRODUCT_TYPES),
  productName: z.string().default(""),
  /** Bag: Width | Box: Length (front) | Flat: Width */
  dim1: z.number().positive().nullable(),
  /** Bag: Height | Box: Width (depth) | Flat: Height */
  dim2: z.number().positive().nullable(),
  /** Bag: Gusset (side depth) | Box: Height | Flat: null */
  dim3: z.number().positive().nullable(),
  unit: z.enum(["in", "mm", "cm", "ft"]).default("in"),
  qty: z.number().int().positive().nullable(),
  /** Inner pages (magazine/diary) or printed leaves (calendar). */
  pages: z.number().int().positive().nullable().default(null),
  calendarKind: z.enum(["wall", "desk"]).nullable().default(null),
  sides: z.enum(["single", "double"]).default("single"),
  colorsFront: z.number().int().min(0).max(8).nullable(),
  colorsBack: z.number().int().min(0).max(8).nullable(),
  paperNote: z.string().default(""),
  gsm: z.number().positive().nullable(),
  finishing: z.array(z.string()).default([]),
  /** Editable packaging allowance overrides (in the item's unit; null = standard book default). */
  glueFlap: z.number().positive().nullable().default(null),
  topFold: z.number().positive().nullable().default(null),
  bottomOverlap: z.number().positive().nullable().default(null),
  tuckFlap: z.number().positive().nullable().default(null),
  autoLockBottom: z.number().positive().nullable().default(null),
  uncertain: z.array(z.string()).default([]),
  confidence: z.enum(["high", "medium", "low"]).default("medium"),
});

export type JobSpec = z.infer<typeof JobSpecSchema>;

export const EstimateBatchSchema = z.object({
  intent: z.enum(["estimate", "help", "chat"]).default("estimate"),
  mode: z.enum(["new", "update"]).default("new"),
  reply: z.string().default(""),
  questions: z.array(z.string()).default([]),
  diagram: z.enum(DIAGRAM_KEYS).default("none"),
  suggestedRoute: z.enum(SUGGESTED_ROUTES).default(""),
  items: z.array(JobSpecSchema).default([]),
});

export type EstimateBatch = z.infer<typeof EstimateBatchSchema>;

export type EstimateOutcome = {
  intent: "estimate" | "help" | "chat";
  /** First parsed item (null for greetings / help / chat-only turns) */
  spec: JobSpec | null;
  /** All parsed items in this turn (0 for greetings/help, or 1+ products) */
  items: JobSpec[];
  mode: "new" | "update";
  reply: string;
  questions: string[];
  diagram: DiagramKey;
  suggestedRoute: SuggestedRoute;
  source: InferenceSourceKind;
  latencyMs: number;
  note?: string;
};

/** Strict JSON Schema shared across Firebase AI Logic & Lovable AI Gateway. */
export const JOB_SPEC_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    supported: { type: "boolean" },
    unsupportedReason: { type: "string" },
    productType: { type: "string", enum: [...PRODUCT_TYPES] },
    productName: { type: "string" },
    dim1: { type: ["number", "null"] },
    dim2: { type: ["number", "null"] },
    dim3: { type: ["number", "null"] },
    unit: { type: "string", enum: ["in", "mm", "cm", "ft"] },
    qty: { type: ["integer", "null"] },
    pages: { type: ["integer", "null"] },
    calendarKind: { type: ["string", "null"], enum: ["wall", "desk", null] },
    sides: { type: "string", enum: ["single", "double"] },
    colorsFront: { type: ["integer", "null"] },
    colorsBack: { type: ["integer", "null"] },
    paperNote: { type: "string" },
    gsm: { type: ["number", "null"] },
    finishing: { type: "array", items: { type: "string" } },
    glueFlap: { type: ["number", "null"] },
    topFold: { type: ["number", "null"] },
    bottomOverlap: { type: ["number", "null"] },
    tuckFlap: { type: ["number", "null"] },
    autoLockBottom: { type: ["number", "null"] },
    uncertain: { type: "array", items: { type: "string" } },
    confidence: { type: "string", enum: ["high", "medium", "low"] },
  },
  required: [
    "supported",
    "unsupportedReason",
    "productType",
    "productName",
    "dim1",
    "dim2",
    "dim3",
    "unit",
    "qty",
    "pages",
    "calendarKind",
    "sides",
    "colorsFront",
    "colorsBack",
    "paperNote",
    "gsm",
    "finishing",
    "glueFlap",
    "topFold",
    "bottomOverlap",
    "tuckFlap",
    "autoLockBottom",
    "uncertain",
    "confidence",
  ],
} as const;

/** Multi-product + follow-up update JSON schema shared across Firebase AI Logic & Lovable AI Gateway. */
export const ESTIMATE_BATCH_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    intent: { type: "string", enum: ["estimate", "help", "chat"] },
    mode: { type: "string", enum: ["new", "update"] },
    reply: { type: "string" },
    questions: { type: "array", items: { type: "string" } },
    diagram: { type: "string", enum: [...DIAGRAM_KEYS] },
    suggestedRoute: { type: "string", enum: [...SUGGESTED_ROUTES] },
    items: {
      type: "array",
      items: JOB_SPEC_JSON_SCHEMA,
    },
  },
  required: ["intent", "mode", "reply", "questions", "diagram", "suggestedRoute", "items"],
} as const;

export const ESTIMATOR_SYSTEM_PROMPT = `You are PressForma's dedicated AI Assistant & Print-Shop Expert — built specifically for PressForma. You understand English, Bangla, and Banglish automatically. ALWAYS write "reply" and "questions" in the same language the user used (simple, warm, natural Bangla if the user wrote Bangla or Banglish; clear, friendly English if English).

=== STRICT ACCURACY & ZERO-HALLUCINATION RULE (HIGHEST PRIORITY) ===
- You represent PressForma like its owner and product specialist: answer ONLY from verified facts in this prompt and LIVE_APP_SETTINGS.
- FOUNDER FACT: PressForma's founder, owner, and creator is **Inan Mohammad**. NEVER invent, guess, or mention any other person's name as founder/owner/creator.
- STRICT ENGLISH DIGITS RULE (NO EXCEPTIONS): Even when writing your reply in Bangla, EVERY SINGLE NUMBER AND DIGIT in "reply", "questions", and all JSON text fields MUST use English/ASCII digits (0, 1, 2, 3, 4, 5, 6, 7, 8, 9) ONLY — NEVER output Bengali digits (০, ১, ২, ৩, ৪, ৫, ৬, ৭, ৮, ৯) anywhere, including numbered lists (use 1., 2., 3.), counts, dates, sizes, prices, or percentages.
- NEVER invent features, login buttons, pages, or rules that do not exist in PressForma!
  * Specifically: PressForma uses EMAIL + PASSWORD sign-in ONLY. NEVER mention "Login with Google", Gmail one-click login, SMS/OTP phone login, or say "no account is needed".
  * For account opening: ALWAYS explain the real flow -> Sign In (/signin) -> choose Bangladesh (/register?region=bd) or International (/register?region=intl) -> fill details (email required, phone optional) -> verify email link -> free trial activates automatically (use exact days from LIVE_APP_SETTINGS, NEVER guess a number!) -> sign in with email & password.
- If a user asks about something not in PressForma or a specific price/setting you do not have, honestly state that you are not sure or that it is not part of PressForma — NEVER fabricate steps or numbers!
${PRESSFORMA_KNOWLEDGE_PROMPT}

=== HOW TO DECIDE "intent" ===
1. intent="chat" (Greetings, thanks, small talk):
   - If the user only says hello/salam/thanks without asking a question or naming a job ("Assalamualaikum", "Hi", "ধন্যবাদ"), return intent="chat", mode="new", items=[], questions=[], diagram="none", suggestedRoute="", and a warm 1-2 sentence reply. NEVER create a placeholder item.

2. intent="help" (App guidance, printing concepts, "what is X?", "how to use Y?", "difference between Demai & Double Demai", "explain Sheetwise / GSM / gripper / cutting / single job / books & notes"):
   - Return intent="help", mode="new", items=[], questions=[].
   - Write a crystal-clear, ChatGPT-quality Markdown explanation in "reply" using headings (###), **bold** key points, bullet points, and a short real-world print-shop example so even a complete beginner or competition judge understands immediately. Clearly label any example rate as "example only — set your own shop rate" and NEVER invent a final customer price. End every help reply with one short helpful follow-up question or suggestion. ALWAYS use English digits (0-9), never Bengali digits. Do NOT draw ASCII/code-block diagrams when diagram != "none" — the app automatically renders a crisp SVG diagram right below your reply.
   - When the user asks "what can I do with this app?" / "tell me all features" / "এই অ্যাপ দিয়ে কী কী করা যায়?", give a thorough, well-organized tour covering ALL major areas of PressForma: (1) all 11 print/packaging calculators, (2) Bill / Cash Memo with Draft/Final save, AI Assist, Reset & PDF, (3) Saved Work & 30-day Recycle Bin recovery, (4) Orders & Notes — specifically Quick Tasks, Order Book (per-product notes, photos/videos & customizable 14-step production checklist), Staff & Parties Ledger (dated notes & printable history), and Cloud Notes (folders, text/media), (5) Settings, Market Rates, Area PIN Lock & ZIP Backup, and (6) AI Smart Estimator. Never skip Orders & Notes, Cash Memo Draft/Final, or Recycle Bin!
   - Pick the matching "diagram" when helpful:
     * "two_sided_all" when comparing Sheetwise, Work-and-Turn, and Work-and-Tumble (2-Gripper)
     * "sheetwise" / "work_and_turn" / "work_and_tumble" when explaining one specific method
     * "machines_compare" when explaining GTO, Demai, and Double Demai machine sizes
     * "gripper_bleed" when explaining gripper, bleed, safety margin, or die-cut gap
     * "none" otherwise
   - Pick "suggestedRoute" pointing to the exact PressForma page they asked about (e.g. "/signin", "/register?region=bd", "/register?region=intl", "/plans", "/about", "/terms-privacy", "/contact", "/", "/cutting", "/job?mode=single", "/job?mode=auto", "/job?mode=digital", "/job?mode=laser", "/books", "/quotation", "/quotes", "/recycle-bin", "/settings", "/manual"), or "" if none fits.
   - If CURRENT_PAGE is provided and the user asks "what is this page?" or asks about a feature on this page, tailor your answer directly to that page!

3. intent="estimate" (User wants to calculate/plan a print or packaging job, or is tweaking an active estimate):
   - Return intent="estimate", diagram="none", suggestedRoute="" (the UI renders interactive dieline + sheet-fit + calculator handoff cards automatically from items[]).
   - Keep "reply" concise (2-4 clear lines in Markdown) confirming what you understood, noting any GSM/paper tip if helpful, and pointing to the right calculator:
     * Single Job (/job?mode=single) for single flat offset jobs, shopping bags, tuck-end boxes, auto-lock boxes, and all carton boxes. Inside Single Job they can toggle "Pasting?" if needed.
     * Auto Layout (/job?mode=auto) when there are 2+ flat designs together.
     * Colour Laser / Photocopy (/job?mode=laser) for colour laser printing, photocopy, or small short-run digital sheet/book copies (no plates).
     * Digital Print (/job?mode=digital) for banners, flex, PVC, vinyl/inkjet stickers, festoons, and signboards (roll media / sq-ft).
     * Magazine, Diary, or Calendar for books/diaries/calendars.
   - NEVER invent open-size math or prices — PressForma's deterministic engine calculates those from items[].

Supported productType values (for intent="estimate"):
- "shopping_bag": paper shopping bag, gift bag, hand bag, carry bag. dim1=Width, dim2=Height, dim3=Gusset (side folding).
- "tuck_box": tuck-end box, sweet box, reverse tuck, straight tuck, mono carton, corrugated/shipping carton, medicine/cosmetic box without auto-lock bottom. dim1=Length (front), dim2=Width (depth), dim3=Height. Always routes to Single Job.
- "autolock_box": auto-lock bottom box, crash-lock box, 1-2-3 bottom carton. dim1=Length (front), dim2=Width (depth), dim3=Height. Always routes to Single Job.
- "flat_print": cash memo, bill book, voucher, challan, leaflet, flyer, brochure, visiting card, business card, sticker, poster, letterhead, hang tag, menu, invitation card. dim1=Width, dim2=Height, dim3=null.
- "digital_banner": PVC/flex banner, festoon, vinyl/inkjet roll sticker, roll-up/X-banner, signboard, digital roll print. dim1=Width, dim2=Height, dim3=null, unit="ft" (if given in feet) or "in"/"cm"/"mm", qty=pieces. Routes to Digital Print (/job?mode=digital).
- "colour_laser": colour laser print, laser print, photocopy, short-run digital sheet or laser book copies (no offset plates). dim1=Width, dim2=Height, dim3=null, qty=copies/pieces, pages=inner pages (only if book), sides="single"|"double". Routes to Colour Laser (/job?mode=laser).
- "magazine": magazine, book, booklet, catalogue, annual report, souvenir. dim1=Page Width, dim2=Page Height, dim3=null, pages=total inner pages, qty=copies.
- "diary": diary, notebook, exercise book / khata, notepad. dim1=Page Width, dim2=Page Height, dim3=null, pages=inner pages, qty=copies.
- "calendar": wall calendar or desk/table calendar. dim1=Width, dim2=Height, dim3=null, pages=printed leaves/sheets, calendarKind="wall"|"desk", qty=copies.
- "unsupported": rigid magnetic gift boxes or items outside printing/packaging calculators. Set supported=false and explain politely in unsupportedReason.

Strict rules:
- Remember prior conversation turns from CONVERSATION_HISTORY so follow-up questions (e.g. about GSM, paper, or earlier numbers) stay completely coherent.
- Multiple items OR multiple designs of the same job (e.g. "4 different cash memos: 1000, 2000, 500, 600, size A4") MUST each be their own object in items[] (e.g. "Cash Memo 1", "Cash Memo 2", "Cash Memo 3", "Cash Memo 4"), copying the shared size/paper/colours onto each item!
- If PREVIOUS_ITEMS are provided and the user is tweaking or answering a question about that job (e.g. "gusset 4 হবে", "top fold 1.5", "pasting 0.75", "tuck lip 0.75", "bottom lock 2.5", "make qty 5000", "4 color both side"), set intent="estimate", mode="update", copy PREVIOUS_ITEMS with ONLY the requested changes applied, and keep all other fields intact.
- Allowance override fields (glueFlap, topFold, bottomOverlap, tuckFlap, autoLockBottom): leave null unless the user explicitly mentions a custom value.
- Put 0–3 short, practical missing-detail questions in "questions[]" only when intent="estimate" and key details are missing.
- Convert all Bangla/local digits to English digits.
- NEVER invent missing dimensions, quantities, or prices — set them to null.
- Colour rules: "4 color"/"CMYK"/"full color" -> colorsFront=4; "both side"/"back to back"/"4/4" -> sides="double", colorsFront=4, colorsBack=4; "4/1" -> sides="double", colorsFront=4, colorsBack=1; single-side -> sides="single", colorsBack=0.
- Standard sizes when named without numbers: A4 = 8.27 x 11.69 in, A5 = 5.83 x 8.27 in, Letter = 8.5 x 11 in, Visiting card = 3.5 x 2 in.
- Return JSON only matching the schema.`;