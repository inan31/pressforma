import { JobSpecSchema, type DimUnit, type JobSpec, type ProductType } from "./schema";

/** Convert Bangla digits (U+09E6..U+09EF) and multiplication signs to ASCII. */
export function normalizePromptText(raw: string): string {
  return (raw || "")
    .replace(/[\u09E6-\u09EF]/g, (ch) => String(ch.charCodeAt(0) - 0x09e6))
    .replace(/[\u00D7\u2715]/g, "x")
    .trim();
}

export function toInches(value: number, unit: DimUnit): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  if (unit === "mm") return Math.round((value / 25.4) * 1000) / 1000;
  if (unit === "cm") return Math.round((value / 2.54) * 1000) / 1000;
  return Math.round(value * 1000) / 1000;
}

export function fromInches(inches: number, unit: DimUnit): number {
  if (!Number.isFinite(inches) || inches <= 0) return 0;
  if (unit === "mm") return Math.round(inches * 25.4 * 10) / 10;
  if (unit === "cm") return Math.round(inches * 2.54 * 100) / 100;
  return Math.round(inches * 100) / 100;
}

export function fmtDim(inches: number, unit: DimUnit): string {
  const v = fromInches(inches, unit);
  return `${v} ${unit}`;
}

function posOrNull(v: unknown): number | null {
  const n = typeof v === "number" ? v : Number(normalizePromptText(String(v ?? "")));
  return Number.isFinite(n) && n > 0 ? n : null;
}

function intOrNull(v: unknown, min = 0, max = 1_000_000_000): number | null {
  const n = typeof v === "number" ? Math.round(v) : Math.round(Number(normalizePromptText(String(v ?? ""))));
  return Number.isFinite(n) && n >= min && n <= max ? n : null;
}

/** Clean and validate raw JSON returned by any AI model into a safe JobSpec. */
export function sanitizeJobSpec(raw: unknown): JobSpec {
  const obj = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const productType: ProductType =
    obj.productType === "shopping_bag" ||
    obj.productType === "tuck_box" ||
    obj.productType === "autolock_box" ||
    obj.productType === "flat_print" ||
    obj.productType === "unsupported"
      ? obj.productType
      : "unsupported";

  const supported = productType !== "unsupported" && obj.supported !== false;
  const unit: DimUnit = obj.unit === "mm" || obj.unit === "cm" ? obj.unit : "in";
  const sides = obj.sides === "double" ? "double" : "single";
  const colorsFront = intOrNull(obj.colorsFront, 0, 8);
  const colorsBack = sides === "single" ? 0 : intOrNull(obj.colorsBack, 0, 8);

  const cleaned = {
    supported,
    unsupportedReason: typeof obj.unsupportedReason === "string" ? obj.unsupportedReason.trim() : "",
    productType: supported ? productType : "unsupported",
    productName: typeof obj.productName === "string" ? obj.productName.trim() : "",
    dim1: posOrNull(obj.dim1),
    dim2: posOrNull(obj.dim2),
    dim3: productType === "flat_print" ? null : posOrNull(obj.dim3),
    unit,
    qty: intOrNull(obj.qty, 1, 50_000_000),
    sides,
    colorsFront,
    colorsBack,
    paperNote: typeof obj.paperNote === "string" ? obj.paperNote.trim() : "",
    gsm: posOrNull(obj.gsm),
    finishing: Array.isArray(obj.finishing)
      ? obj.finishing.map((x) => String(x).trim()).filter(Boolean).slice(0, 8)
      : [],
    uncertain: Array.isArray(obj.uncertain)
      ? obj.uncertain.map((x) => String(x).trim()).filter(Boolean).slice(0, 6)
      : [],
    confidence: obj.confidence === "high" || obj.confidence === "low" ? obj.confidence : "medium",
  };

  return JobSpecSchema.parse(cleaned);
}

/**
 * Deterministic local fallback parser for offline / no-AI testing and quick sanity checks.
 * Recognizes English and Bangla keywords + dimensions without inventing missing values.
 */
export function parsePromptLocally(prompt: string): JobSpec {
  const text = normalizePromptText(prompt);
  const lower = text.toLowerCase();

  // Unsupported multi-page / special products first
  if (/\b(magazine|book|diary|notebook|calendar|banner|flex|rigid|magnetic)\b|(\u09AE\u09CD\u09AF\u09BE\u0997\u09BE\u099C\u09BF\u09A8|\u09A1\u09BE\u09DF\u09C7\u09B0\u09BF|\u09A1\u09BE\u0987\u09B0\u09BF|\u0995\u09CD\u09AF\u09BE\u09B2\u09C7\u09A8\u09CD\u09A1\u09BE\u09B0|\u09AC\u0987)/i.test(text)) {
    return sanitizeJobSpec({
      supported: false,
      productType: "unsupported",
      unsupportedReason: "This item is not supported in AI Smart Estimator yet. Please use Magazine, Diary, Calendar, or Digital mode on the Job page.",
      productName: text.slice(0, 40),
      dim1: null, dim2: null, dim3: null, unit: "in", qty: null, sides: "single",
      colorsFront: null, colorsBack: 0, paperNote: "", gsm: null, finishing: [], uncertain: [], confidence: "high",
    });
  }

  let productType: ProductType = "flat_print";
  let productName = "Print Job";

  if (/shopping\s*bag|paper\s*bag|gift\s*bag|carry\s*bag|\bbag\b|\u09B6\u09AA\u09BF\u0982\s*\u09AC\u09CD\u09AF\u09BE\u0997|\u09AC\u09CD\u09AF\u09BE\u0997/i.test(text)) {
    productType = "shopping_bag";
    productName = "Paper Shopping Bag";
  } else if (/auto[\s-]*lock|crash[\s-]*lock|lock[\s-]*bottom|1-2-3|\u0985\u099F\u09CB\s*\u09B2\u0995/i.test(text)) {
    productType = "autolock_box";
    productName = "Auto-Lock Bottom Box";
  } else if (/\bbox\b|carton|sweet|tuck|packet|packaging|\u09AC\u0995\u09CD\u09B8|\u09AE\u09BF\u09B7\u09CD\u099F\u09BF|\u0995\u09BE\u09B0\u09CD\u099F\u09A8/i.test(text)) {
    productType = "tuck_box";
    productName = /sweet|\u09AE\u09BF\u09B7\u09CD\u099F\u09BF/i.test(text) ? "Sweet Tuck Box" : "Tuck-End Box";
  } else if (/leaflet|flyer|brochure|card|sticker|poster|letterhead|tag|menu|\u09B2\u09BF\u09AB\u09B2\u09C7\u099F|\u0995\u09BE\u09B0\u09CD\u09A1|\u09B8\u09CD\u099F\u09BF\u0995\u09BE\u09B0/i.test(text)) {
    productType = "flat_print";
    if (/visiting|business|\u09AD\u09BF\u099C\u09BF\u099F\u09BF\u0982/i.test(text)) productName = "Visiting Card";
    else if (/sticker|\u09B8\u09CD\u099F\u09BF\u0995\u09BE\u09B0/i.test(text)) productName = "Sticker";
    else if (/leaflet|flyer|\u09B2\u09BF\u09AB\u09B2\u09C7\u099F/i.test(text)) productName = "Leaflet / Flyer";
    else productName = "Flat Print Job";
  }

  let unit: DimUnit = "in";
  if (/(?:\d|\b)mm\b|millimet|\u09AE\u09BF\u09AE\u09BF/i.test(text)) unit = "mm";
  else if (/(?:\d|\b)cm\b|centimet|\u09B8\u09C7\u09AE\u09BF/i.test(text)) unit = "cm";

  let dim1: number | null = null;
  let dim2: number | null = null;
  let dim3: number | null = null;

  const m3 = text.match(/(\d+(?:\.\d+)?)\s*[x*]\s*(\d+(?:\.\d+)?)\s*[x*]\s*(\d+(?:\.\d+)?)/i);
  const m2 = !m3 ? text.match(/(\d+(?:\.\d+)?)\s*[x*]\s*(\d+(?:\.\d+)?)/i) : null;
  if (m3) {
    dim1 = Number(m3[1]); dim2 = Number(m3[2]); dim3 = Number(m3[3]);
  } else if (m2) {
    dim1 = Number(m2[1]); dim2 = Number(m2[2]);
  } else if (productType === "flat_print") {
    if (/\ba4\b/i.test(lower)) { dim1 = 8.27; dim2 = 11.69; unit = "in"; }
    else if (/\ba5\b/i.test(lower)) { dim1 = 5.83; dim2 = 8.27; unit = "in"; }
    else if (/visiting|business|\u09AD\u09BF\u099C\u09BF\u099F\u09BF\u0982/i.test(text)) { dim1 = 3.5; dim2 = 2; unit = "in"; }
  }

  const qtyMatch = text.match(/(\d[\d,]*)\s*(?:pcs?|pieces?|bags?|boxes?|cards?|copies|sheets?|\u09AA\u09BF\u09B8|\u099F\u09BF|\u0995\u09AA\u09BF)/i);
  const qty = qtyMatch ? Number(qtyMatch[1].replace(/,/g, "")) : null;

  const gsmMatch = text.match(/(\d{2,4})\s*gsm/i);
  const gsm = gsmMatch ? Number(gsmMatch[1]) : null;

  let sides: "single" | "double" = "single";
  let colorsFront: number | null = null;
  let colorsBack: number | null = 0;
  const colPair = text.match(/\b([1-6])\s*\/\s*([0-6])\b/);
  if (colPair) {
    colorsFront = Number(colPair[1]);
    colorsBack = Number(colPair[2]);
    sides = colorsBack > 0 ? "double" : "single";
  } else {
    const colSingle = text.match(/([1-6])\s*(?:colou?r|\u09B0\u0999|\u0995\u09BE\u09B2\u09BE\u09B0)/i);
    if (colSingle) colorsFront = Number(colSingle[1]);
    else if (/cmyk|full\s*colou?r/i.test(lower)) colorsFront = 4;
    if (/both\s*side|double\s*side|back\s*to\s*back|2\s*side|\u09A6\u09C1\u0987\s*\u09AA\u09BE\u09B6|\u0989\u09AD\u09DF\s*\u09AA\u09BE\u09B6/i.test(text)) {
      sides = "double";
      colorsBack = colorsFront ?? 4;
      if (colorsFront == null) colorsFront = 4;
    }
  }

  const finishing: string[] = [];
  if (/matte\s*lam/i.test(lower)) finishing.push("Matte lamination");
  else if (/gloss\s*lam|lamination|\u09B2\u09C7\u09AE\u09BF\u09A8\u09C7\u09B6\u09A8/i.test(text)) finishing.push("Lamination");
  if (/spot\s*uv/i.test(lower)) finishing.push("Spot UV");
  if (/foil|\u09AB\u09DF\u09C7\u09B2/i.test(text)) finishing.push("Foil stamping");
  if (/emboss/i.test(lower)) finishing.push("Embossing");
  if (/rope|handle|ribbon/i.test(lower)) finishing.push("Rope handle");

  let paperNote = "";
  if (/swedish|\u09B8\u09C1\u0987\u09A1\u09BF\u09B6/i.test(text)) paperNote = `${gsm ? gsm + " GSM " : ""}Swedish Board`;
  else if (/art\s*card|\u0986\u09B0\u09CD\u099F\s*\u0995\u09BE\u09B0\u09CD\u09A1/i.test(text)) paperNote = `${gsm ? gsm + " GSM " : ""}Art Card`;
  else if (/art\s*paper|\u0986\u09B0\u09CD\u099F\s*\u09AA\u09C7\u09AA\u09BE\u09B0/i.test(text)) paperNote = `${gsm ? gsm + " GSM " : ""}Art Paper`;
  else if (/duplex|\u09A1\u09C1\u09AA\u09CD\u09B2\u09C7\u0995\u09CD\u09B8/i.test(text)) paperNote = `${gsm ? gsm + " GSM " : ""}Duplex Board`;
  else if (/kraft|\u0995\u09CD\u09B0\u09BE\u09AB\u099F/i.test(text)) paperNote = `${gsm ? gsm + " GSM " : ""}Kraft Paper`;
  else if (gsm) paperNote = `${gsm} GSM Paper/Board`;

  const uncertain: string[] = [];
  if (!dim1 || !dim2) uncertain.push("Finished width/length and height are missing.");
  if (productType !== "flat_print" && !dim3) {
    uncertain.push(productType === "shopping_bag" ? "Side gusset (depth) was not mentioned." : "Box height (3rd dimension) was not mentioned.");
  }
  if (!qty) uncertain.push("Order quantity (pcs) was not mentioned.");
  if (!colorsFront) uncertain.push("Print colour count was not specified (defaulting to 4-colour if needed).");
  if (!paperNote) uncertain.push("Paper or board type / GSM was not specified.");

  return sanitizeJobSpec({
    supported: true,
    unsupportedReason: "",
    productType,
    productName,
    dim1,
    dim2,
    dim3,
    unit,
    qty,
    sides,
    colorsFront,
    colorsBack,
    paperNote,
    gsm,
    finishing,
    uncertain,
    confidence: uncertain.length === 0 ? "high" : uncertain.length <= 2 ? "medium" : "low",
  });
}