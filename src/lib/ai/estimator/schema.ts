import { z } from "zod";

export const PRODUCT_TYPES = [
  "shopping_bag",
  "tuck_box",
  "autolock_box",
  "flat_print",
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
  sides: z.enum(["single", "double"]).default("single"),
  colorsFront: z.number().int().min(0).max(8).nullable(),
  colorsBack: z.number().int().min(0).max(8).nullable(),
  paperNote: z.string().default(""),
  gsm: z.number().positive().nullable(),
  finishing: z.array(z.string()).default([]),
  uncertain: z.array(z.string()).default([]),
  confidence: z.enum(["high", "medium", "low"]).default("medium"),
});

export type JobSpec = z.infer<typeof JobSpecSchema>;

export const EstimateBatchSchema = z.object({
  mode: z.enum(["new", "update"]).default("new"),
  reply: z.string().default(""),
  items: z.array(JobSpecSchema).min(1),
});

export type EstimateBatch = z.infer<typeof EstimateBatchSchema>;

export type EstimateOutcome = {
  /** First parsed item (kept for single-item callers) */
  spec: JobSpec;
  /** All parsed items in this turn (1 or more products) */
  items: JobSpec[];
  mode: "new" | "update";
  reply: string;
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
    sides: { type: "string", enum: ["single", "double"] },
    colorsFront: { type: ["integer", "null"] },
    colorsBack: { type: ["integer", "null"] },
    paperNote: { type: "string" },
    gsm: { type: ["number", "null"] },
    finishing: { type: "array", items: { type: "string" } },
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
    "sides",
    "colorsFront",
    "colorsBack",
    "paperNote",
    "gsm",
    "finishing",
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
    items: {
      type: "array",
      minItems: 1,
      items: JOB_SPEC_JSON_SCHEMA,
    },
  },
  required: ["mode", "reply", "items"],
} as const;

export const ESTIMATOR_SYSTEM_PROMPT = `You parse natural-language print shop job requests (in English, Bangla, or mixed Banglish) into structured JSON items for PressForma's deterministic packaging & press calculator.

Supported productType values:
- "shopping_bag": paper shopping bag, gift bag, hand bag, carry bag. dim1=Width, dim2=Height, dim3=Gusset (side fold/folding).
- "tuck_box": tuck-end box, sweet box, reverse tuck, straight tuck, mono carton, medicine/cosmetic carton without auto-lock bottom. dim1=Length (front), dim2=Width (depth), dim3=Height.
- "autolock_box": auto-lock bottom box, crash-lock box, 1-2-3 bottom carton. dim1=Length (front), dim2=Width (depth), dim3=Height.
- "flat_print": leaflet, flyer, brochure, visiting card, business card, sticker, poster, letterhead, hang tag, menu, invitation card. dim1=Width, dim2=Height, dim3=null.
- "unsupported": anything else (books/magazines with spine/pages, diaries, calendars, rigid magnetic boxes, flex banners, corrugated shipping cases without standard tuck/autolock). Set supported=false and explain politely in unsupportedReason.

Strict rules:
- A single message can list ONE or MULTIPLE products (e.g. a shopping bag AND a sweet box AND a leaflet). Put each product as its own object in items[].
- If PREVIOUS_ITEMS are provided and the user is correcting or tweaking a field (e.g. "gusset 4 হবে", "make qty 5000", "height 15", "change to cm"), set mode="update", copy the previous item(s) with ONLY the requested changes applied, and keep all other fields intact.
- Otherwise set mode="new" with the newly requested item(s).
- Keep reply to at most one brief friendly sentence (no open-size math or prices).
- Convert all Bangla/local digits to English digits.
- NEVER invent or guess open flat sheet sizes, prices, or missing dimensions. If a dimension, qty, paper, or colour count is missing, set it to null and add a short helpful question in uncertain[].
- If the user says "4 color", "CMYK", "full color" -> colorsFront=4. If "both side" / "back to back" / "4/4" -> sides="double", colorsFront=4, colorsBack=4. If "4/1" -> sides="double", colorsFront=4, colorsBack=1. If only one side mentioned -> sides="single", colorsBack=0.
- For standard paper sizes in flat_print when no numbers given: A4 = 8.27 x 11.69 in, A5 = 5.83 x 8.27 in, Letter = 8.5 x 11 in, Visiting card = 3.5 x 2 in.
- Return JSON only matching the schema.`;