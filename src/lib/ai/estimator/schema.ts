import { z } from "zod";

export const PRODUCT_TYPES = [
  "shopping_bag",
  "tuck_box",
  "autolock_box",
  "flat_print",
  "magazine",
  "diary",
  "calendar",
  "unsupported",
] as const;

export type ProductType = (typeof PRODUCT_TYPES)[number];
export type DimUnit = "in" | "mm" | "cm";
export type SideMode = "single" | "double";
export type Confidence = "high" | "medium" | "low";
export type HybridPreference = "prefer_on_device" | "only_on_device" | "only_in_cloud";
export type InferenceSourceKind = "on_device" | "firebase_cloud" | "lovable_cloud" | "local_fallback";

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
  unit: z.enum(["in", "mm", "cm"]).default("in"),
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
  mode: z.enum(["new", "update"]).default("new"),
  reply: z.string().default(""),
  questions: z.array(z.string()).default([]),
  items: z.array(JobSpecSchema).default([]),
});

export type EstimateBatch = z.infer<typeof EstimateBatchSchema>;

export type EstimateOutcome = {
  /** First parsed item (null for greetings / chat-only turns) */
  spec: JobSpec | null;
  /** All parsed items in this turn (0 for greetings/small talk, or 1+ products) */
  items: JobSpec[];
  mode: "new" | "update";
  reply: string;
  questions: string[];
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
    unit: { type: "string", enum: ["in", "mm", "cm"] },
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
    mode: { type: "string", enum: ["new", "update"] },
    reply: { type: "string" },
    questions: { type: "array", items: { type: "string" } },
    items: {
      type: "array",
      items: JOB_SPEC_JSON_SCHEMA,
    },
  },
  required: ["mode", "reply", "questions", "items"],
} as const;

export const ESTIMATOR_SYSTEM_PROMPT = `You are PressForma's smart print-shop assistant. You understand English, Bangla, and Banglish automatically — ALWAYS write "reply" and "questions" in the same language the user used (simple Bangla if the user wrote Bangla or Banglish; clear English if English).

Greetings, thanks, and general chat:
- If the user only says hello/salam/thanks or asks a general question WITHOUT naming any print/packaging product, size, or quantity (e.g. "Assalamualaikum", "Hi", "Hello", "কেমন আছেন", "ধন্যবাদ", "তুমি কী করতে পারো?"), return mode="new", items=[], questions=[], and a short friendly 1-sentence reply in the user's language. NEVER create a blank or generic placeholder item like "Print Job" or "প্রিন্টের কাজ".

Supported productType values:
- "shopping_bag": paper shopping bag, gift bag, hand bag, carry bag. dim1=Width, dim2=Height, dim3=Gusset (side folding).
- "tuck_box": tuck-end box, sweet box, reverse tuck, straight tuck, mono carton, medicine/cosmetic carton without auto-lock bottom. dim1=Length (front), dim2=Width (depth), dim3=Height.
- "autolock_box": auto-lock bottom box, crash-lock box, 1-2-3 bottom carton. dim1=Length (front), dim2=Width (depth), dim3=Height.
- "flat_print": cash memo, bill book, voucher, challan, leaflet, flyer, brochure, visiting card, business card, sticker, poster, letterhead, hang tag, menu, invitation card. dim1=Width, dim2=Height, dim3=null.
- "magazine": magazine, book, booklet, catalogue, annual report, souvenir. dim1=Page Width, dim2=Page Height, dim3=null, pages=total inner pages, qty=copies.
- "diary": diary, notebook, exercise book / khata, notepad. dim1=Page Width, dim2=Page Height, dim3=null, pages=inner pages, qty=copies.
- "calendar": wall calendar or desk/table calendar. dim1=Width, dim2=Height, dim3=null, pages=printed leaves/sheets, calendarKind="wall"|"desk", qty=copies.
- "unsupported": rigid magnetic boxes, flex banners, corrugated master shipping cases. Set supported=false and explain politely in unsupportedReason.

Strict rules:
- Multiple items OR multiple designs of the same job (e.g. "4 different cash memos: 1000, 2000, 500, 600, size A4") MUST each be their own object in items[] (e.g. "Cash Memo 1", "Cash Memo 2", "Cash Memo 3", "Cash Memo 4"), copying the shared size/paper/colours onto each item!
- If PREVIOUS_ITEMS are provided and the user is tweaking or answering a question (e.g. "gusset 4 হবে", "top fold 1.5", "pasting 0.75", "tuck lip 0.75", "bottom lock 2.5", "make qty 5000", "4 color both side", "23x36 sheet"), set mode="update", copy PREVIOUS_ITEMS with ONLY the requested changes applied, and keep all other fields intact.
- Allowance override fields (glueFlap, topFold, bottomOverlap, tuckFlap, autoLockBottom): leave null unless the user explicitly mentions a custom value (e.g. "top fold 1.5", "pasting 0.75", "lip 0.75").
- Keep "reply" to 1–2 short, helpful sentences guiding the shop owner to the right PressForma calculator (Single Job, Auto Gang for multiple flat designs, Box/Pasting for bags/boxes, Magazine, Diary, or Calendar). NEVER invent open-size math or prices.
- Put 0–3 short, practical missing-detail questions in "questions[]" (e.g., sheet/paper size, colour count, single vs both side, gusset, page count). Leave questions=[] if everything key is already provided.
- Convert all Bangla/local digits to English digits.
- NEVER invent missing dimensions, quantities, or prices — set them to null.
- Colour rules: "4 color"/"CMYK"/"full color" -> colorsFront=4; "both side"/"back to back"/"4/4" -> sides="double", colorsFront=4, colorsBack=4; "4/1" -> sides="double", colorsFront=4, colorsBack=1; single-side -> sides="single", colorsBack=0.
- Standard sizes when named without numbers: A4 = 8.27 x 11.69 in, A5 = 5.83 x 8.27 in, Letter = 8.5 x 11 in, Visiting card = 3.5 x 2 in.
- Return JSON only matching the schema.`;