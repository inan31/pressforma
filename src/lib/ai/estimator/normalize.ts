import {
  DIAGRAM_KEYS,
  EstimateBatchSchema,
  JobSpecSchema,
  SUGGESTED_ROUTES,
  type DiagramKey,
  type DimUnit,
  type EstimateBatch,
  type JobSpec,
  type ProductType,
  type SuggestedRoute,
} from "./schema";
import { matchLocalHelpAnswer, toEnglishDigits } from "../knowledge/appGuide";
import type { LiveAppContext } from "../knowledge/liveAppContext";

export { toEnglishDigits };

/** Convert Bangla digits (U+09E6..U+09EF) and multiplication signs to ASCII. */
export function normalizePromptText(raw: string): string {
  return toEnglishDigits(raw || "")
    .replace(/[\u00D7\u2715]/g, "x")
    .trim();
}

/** Auto-detect whether the user wrote in Bangla/Banglish or English. */
export function detectPromptLang(raw: string): "bn" | "en" {
  if (/[\u0980-\u09FF]/.test(raw)) return "bn";
  if (/\b(lagbe|ekta|arekta|arektar|vinno|hobe|koto|kagaj|pata|shite|ronger|bhai|vai|korbo|dibo|chai|taka|amake|amar|tumi|desing|baks|bakso|upore|niche|thot|assalam\w*|asslam\w*|salam|walaikum|kemon|achen|aso|dhonnobad|shukriya|bhalo|valo|kivabe|kibhabe|kemne|khulbo|khulbe|mane|diye|diya|dorkar|korte|parbo|kothay|bolen|bolo|bujhao|bujhai|hisab|khata|dokan|maile)\b/i.test(raw)) {
    return "bn";
  }
  return "en";
}
export function toInches(value: number, unit: DimUnit): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  if (unit === "mm") return Math.round((value / 25.4) * 1000) / 1000;
  if (unit === "cm") return Math.round((value / 2.54) * 1000) / 1000;
  if (unit === "ft") return Math.round(value * 12 * 1000) / 1000;
  return Math.round(value * 1000) / 1000;
}

export function fromInches(inches: number, unit: DimUnit): number {
  if (!Number.isFinite(inches) || inches <= 0) return 0;
  if (unit === "mm") return Math.round(inches * 25.4 * 10) / 10;
  if (unit === "cm") return Math.round(inches * 2.54 * 100) / 100;
  if (unit === "ft") return Math.round((inches / 12) * 100) / 100;
  return Math.round(inches * 100) / 100;
}

export function fmtDim(inches: number, unit: DimUnit): string {
  const v = fromInches(inches, unit);
  return `${v} ${unit}`;
}

function posOrNull(v: unknown): number | null {
  if (v === null || v === undefined) return null;
  const s = typeof v === "number" ? v : normalizePromptText(String(v));
  if (s === "") return null;
  const n = typeof s === "number" ? s : Number(s);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function intOrNull(v: unknown, min = 0, max = 1_000_000_000): number | null {
  if (v === null || v === undefined) return null;
  const s = typeof v === "number" ? v : normalizePromptText(String(v));
  if (s === "") return null;
  const n = Math.round(typeof s === "number" ? s : Number(s));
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
    obj.productType === "magazine" ||
    obj.productType === "diary" ||
    obj.productType === "calendar" ||
    obj.productType === "digital_banner" ||
    obj.productType === "colour_laser" ||
    obj.productType === "unsupported"
      ? obj.productType
      : "unsupported";

  const supported = productType !== "unsupported" && obj.supported !== false;
  const unit: DimUnit = obj.unit === "mm" || obj.unit === "cm" || obj.unit === "ft" ? obj.unit : "in";
  const sides = obj.sides === "double" ? "double" : "single";
  const colorsFront = intOrNull(obj.colorsFront, 0, 8);
  const colorsBack = sides === "single" ? 0 : intOrNull(obj.colorsBack, 0, 8);
  const isPkg = productType === "shopping_bag" || productType === "tuck_box" || productType === "autolock_box";
  const calendarKind = obj.calendarKind === "wall" || obj.calendarKind === "desk" ? obj.calendarKind : null;

  const cleaned = {
    supported,
    unsupportedReason: typeof obj.unsupportedReason === "string" ? toEnglishDigits(obj.unsupportedReason.trim()) : "",
    productType: supported ? productType : "unsupported",
    productName: typeof obj.productName === "string" ? toEnglishDigits(obj.productName.trim()) : "",
    dim1: posOrNull(obj.dim1),
    dim2: posOrNull(obj.dim2),
    dim3: isPkg ? posOrNull(obj.dim3) : null,
    unit,
    qty: intOrNull(obj.qty, 1, 50_000_000),
    pages: intOrNull(obj.pages, 1, 5000),
    calendarKind,
    sides,
    colorsFront,
    colorsBack,
    paperNote: typeof obj.paperNote === "string" ? toEnglishDigits(obj.paperNote.trim()) : "",
    gsm: posOrNull(obj.gsm),
    finishing: Array.isArray(obj.finishing)
      ? obj.finishing.map((x) => toEnglishDigits(String(x).trim())).filter(Boolean).slice(0, 8)
      : [],
    glueFlap: isPkg ? posOrNull(obj.glueFlap) : null,
    topFold: productType === "shopping_bag" ? posOrNull(obj.topFold) : null,
    bottomOverlap: productType === "shopping_bag" ? posOrNull(obj.bottomOverlap) : null,
    tuckFlap: productType === "tuck_box" || productType === "autolock_box" ? posOrNull(obj.tuckFlap) : null,
    autoLockBottom: productType === "autolock_box" ? posOrNull(obj.autoLockBottom) : null,
    uncertain: Array.isArray(obj.uncertain)
      ? obj.uncertain.map((x) => toEnglishDigits(String(x).trim())).filter(Boolean).slice(0, 6)
      : [],
    confidence: obj.confidence === "high" || obj.confidence === "low" ? obj.confidence : "medium",
  };

  return JobSpecSchema.parse(cleaned);
}

function extractAllowances(text: string) {
  const pick = (re: RegExp) => {
    const m = text.match(re);
    return m ? posOrNull(m[1]) : null;
  };
  return {
    topFold: pick(/(?:\btop\s*fold\b|uporer\s*vh?aj|\u0989\u09AA\u09B0\u09C7\u09B0\s*\u09AD\u09BE\u0981\u099C|\u099F\u09AA\s*\u09AB\u09CB\u09B2\u09CD\u09A1)\s*(?:=|:|-|is|\u09B9\u09AC\u09C7|hobe)?\s*(\d+(?:\.\d+)?)/i),
    glueFlap: pick(/(?:\b(?:glue\s*flap|glue\s*tab|pasting(?:\s*area|\s*flap)?)\b|\u09AA\u09C7\u09B8\u09CD\u099F\u09BF\u0982|\u0997\u09CD\u09B2\u09C1)\s*(?:=|:|-|is|\u09B9\u09AC\u09C7|hobe)?\s*(\d+(?:\.\d+)?)/i),
    bottomOverlap: pick(/(?:\bbottom\s*overlap\b|\u09A8\u09BF\u099A\u09C7\u09B0\s*\u09AC\u09BE\u09DC\u09A4\u09BF)\s*(?:=|:|-|is|\u09B9\u09AC\u09C7|hobe)?\s*(\d+(?:\.\d+)?)/i),
    tuckFlap: pick(/(?:\b(?:tuck\s*flap|tuck\s*lip|top\s*lip|lip|tongue)\b|thot|\u09A0\u09CB\u0981\u099F|\u099F\u09BE\u0995\s*\u09AB\u09CD\u09B2\u09CD\u09AF\u09BE\u09AA)\s*(?:=|:|-|is|\u09B9\u09AC\u09C7|hobe)?\s*(\d+(?:\.\d+)?)/i),
    autoLockBottom: pick(/(?:\b(?:bottom\s*lock|auto[\s-]*lock\s*bottom|base\s*lock)\b|\u09A8\u09BF\u099A\u09C7\u09B0\s*\u09B2\u0995)\s*(?:=|:|-|is|\u09B9\u09AC\u09C7|hobe)?\s*(\d+(?:\.\d+)?)/i),
  };
}

/**
 * Deterministic local fallback parser for offline / no-AI testing and quick sanity checks.
 * Recognizes English and Bangla keywords + dimensions without inventing missing values.
 */
export function parsePromptLocally(prompt: string): JobSpec {
  const text = normalizePromptText(prompt);
  const lower = text.toLowerCase();

  // Truly unsupported specialty products
  if (/\b(rigid|magnetic)\b/i.test(text)) {
    return sanitizeJobSpec({
      supported: false,
      productType: "unsupported",
      unsupportedReason: "This specialty rigid/magnetic item needs custom setup — open the calculators directly.",
      productName: text.slice(0, 40),
      dim1: null, dim2: null, dim3: null, unit: "in", qty: null, sides: "single",
      colorsFront: null, colorsBack: 0, paperNote: "", gsm: null, finishing: [], uncertain: [], confidence: "high",
    });
  }

  let productType: ProductType = "flat_print";
  let productName = "Print Job";
  let calendarKind: "wall" | "desk" | null = null;

  if (/\b(banner|flex|pvc|vinyl|festoon|signboard|roll[\s-]*up|x[\s-]*banner)\b|\u09AC\u09CD\u09AF\u09BE\u09A8\u09BE\u09B0|\u09AB\u09CD\u09B2\u09C7\u0995\u09CD\u09B8|\u09AA\u09BF\u09AD\u09BF\u09B8\u09BF|\u09AD\u09BF\u09A8\u09BE\u0987\u09B2|\u09AB\u09C7\u09B8\u09CD\u099F\u09C1\u09A8/i.test(text)) {
    productType = "digital_banner";
    if (/festoon|\u09AB\u09C7\u09B8\u09CD\u099F\u09C1\u09A8/i.test(text)) productName = "Festoon / Banner";
    else if (/vinyl|sticker|\u09AD\u09BF\u09A8\u09BE\u0987\u09B2|\u09B8\u09CD\u099F\u09BF\u0995\u09BE\u09B0/i.test(text)) productName = "Digital Vinyl / Sticker";
    else if (/pvc|\u09AA\u09BF\u09AD\u09BF\u09B8\u09BF/i.test(text)) productName = "PVC Banner";
    else if (/flex|\u09AB\u09CD\u09B2\u09C7\u0995\u09CD\u09B8/i.test(text)) productName = "Flex Banner";
    else productName = "Digital Banner";
  } else if (/colou?r\s*laser|\blaser\b|photo\s*copy|\u09B2\u09C7\u099C\u09BE\u09B0|\u09AB\u099F\u09CB\u0995\u09AA\u09BF/i.test(text)) {
    productType = "colour_laser";
    productName = /photo\s*copy|\u09AB\u099F\u09CB\u0995\u09AA\u09BF/i.test(text) ? "Photocopy / Laser Print" : "Colour Laser Print";
  } else if (/\bcalendar\b|\u0995\u09CD\u09AF\u09BE\u09B2\u09C7\u09A8\u09CD\u09A1\u09BE\u09B0/i.test(text)) {
    productType = "calendar";
    calendarKind = /\b(desk|table)\b|\u09A1\u09C7\u09B8\u09CD\u0995|\u099F\u09C7\u09AC\u09BF\u09B2/i.test(text) ? "desk" : "wall";
    productName = calendarKind === "desk" ? "Desk Calendar" : "Wall Calendar";
  } else if (/\b(diary|notebook|khata|notepad)\b|\u09A1\u09BE\u09DF\u09C7\u09B0\u09BF|\u09A1\u09BE\u0987\u09B0\u09BF|\u09A8\u09CB\u099F\u09AC\u09C1\u0995|\u0996\u09BE\u09A4\u09BE/i.test(text)) {
    productType = "diary";
    productName = /notebook|khata|\u09A8\u09CB\u099F\u09AC\u09C1\u0995|\u0996\u09BE\u09A4\u09BE/i.test(text) ? "Notebook" : "Diary";
  } else if (/\b(magazine|booklet|catalogue|catalog|souvenir|book)\b|\u09AE\u09CD\u09AF\u09BE\u0997\u09BE\u099C\u09BF\u09A8|\u09AC\u0987/i.test(text)) {
    productType = "magazine";
    productName = /magazine|\u09AE\u09CD\u09AF\u09BE\u0997\u09BE\u099C\u09BF\u09A8/i.test(text) ? "Magazine" : "Book / Catalogue";
  } else if (/shopping\s*bag|paper\s*bag|gift\s*bag|carry\s*bag|\bbag\b|\u09B6\u09AA\u09BF\u0982\s*\u09AC\u09CD\u09AF\u09BE\u0997|\u09AC\u09CD\u09AF\u09BE\u0997/i.test(text)) {
    productType = "shopping_bag";
    productName = "Paper Shopping Bag";
  } else if (/auto[\s-]*lock|crash[\s-]*lock|lock[\s-]*bottom|1-2-3|\u0985\u099F\u09CB\s*\u09B2\u0995/i.test(text)) {
    productType = "autolock_box";
    productName = "Auto-Lock Bottom Box";
  } else if (/\bbox\b|carton|sweet|tuck|packet|packaging|\u09AC\u0995\u09CD\u09B8|\u09AE\u09BF\u09B7\u09CD\u099F\u09BF|\u0995\u09BE\u09B0\u09CD\u099F\u09A8/i.test(text)) {
    productType = "tuck_box";
    productName = /sweet|\u09AE\u09BF\u09B7\u09CD\u099F\u09BF/i.test(text) ? "Sweet Tuck Box" : "Tuck-End Box";
  } else if (/cash\s*memo|bill\s*book|voucher|challan|receipt|leaflet|flyer|brochure|card|sticker|poster|letterhead|tag|menu|\u0995\u09CD\u09AF\u09BE\u09B6\s*\u09AE\u09C7\u09AE\u09CB|\u09AC\u09BF\u09B2\s*\u09AC\u09C1\u0995|\u09B2\u09BF\u09AB\u09B2\u09C7\u099F|\u0995\u09BE\u09B0\u09CD\u09A1|\u09B8\u09CD\u099F\u09BF\u0995\u09BE\u09B0/i.test(text)) {
    productType = "flat_print";
    if (/cash\s*memo|\u0995\u09CD\u09AF\u09BE\u09B6\s*\u09AE\u09C7\u09AE\u09CB/i.test(text)) productName = "Cash Memo";
    else if (/bill\s*book|voucher|challan|\u09AC\u09BF\u09B2\s*\u09AC\u09C1\u0995/i.test(text)) productName = "Bill / Voucher";
    else if (/visiting|business|\u09AD\u09BF\u099C\u09BF\u099F\u09BF\u0982/i.test(text)) productName = "Visiting Card";
    else if (/sticker|\u09B8\u09CD\u099F\u09BF\u0995\u09BE\u09B0/i.test(text)) productName = "Sticker";
    else if (/leaflet|flyer|\u09B2\u09BF\u09AB\u09B2\u09C7\u099F/i.test(text)) productName = "Leaflet / Flyer";
    else productName = "Flat Print Job";
  }

  let unit: DimUnit = "in";
  if (/(?:\d|\b)mm\b|millimet|\u09AE\u09BF\u09AE\u09BF/i.test(text)) unit = "mm";
  else if (/(?:\d|\b)cm\b|centimet|\u09B8\u09C7\u09AE\u09BF/i.test(text)) unit = "cm";
  else if (/(?:\d|\b)(?:ft|feet|foot)\b|\u09AB\u09C1\u099F/i.test(text)) unit = "ft";

  let dim1: number | null = null;
  let dim2: number | null = null;
  let dim3: number | null = null;
  const isPkg = productType === "shopping_bag" || productType === "tuck_box" || productType === "autolock_box";

  const m3 = text.match(/(\d+(?:\.\d+)?)\s*[x*]\s*(\d+(?:\.\d+)?)\s*[x*]\s*(\d+(?:\.\d+)?)/i);
  const m2 = !m3 ? text.match(/(\d+(?:\.\d+)?)\s*[x*]\s*(\d+(?:\.\d+)?)/i) : null;
  if (m3) {
    dim1 = Number(m3[1]); dim2 = Number(m3[2]); dim3 = Number(m3[3]);
  } else if (m2) {
    dim1 = Number(m2[1]); dim2 = Number(m2[2]);
    if (isPkg) {
      const gMatch = text.match(/(?:\b(?:gusset|folding|fold|side|depth|height)\b|\u0997\u09BE\u09B8\u09C7\u099F|\u09AB\u09CB\u09B2\u09CD\u09A1\u09BF\u0982|\u09B8\u09BE\u0987\u09A1|\u0989\u099A\u09CD\u099A\u09A4\u09BE)\s*(?:=|:|-|is)?\s*(\d+(?:\.\d+)?)/i);
      if (gMatch) dim3 = Number(gMatch[1]);
    }
  } else if (!isPkg) {
    if (/\ba4\b/i.test(lower)) { dim1 = 8.27; dim2 = 11.69; unit = "in"; }
    else if (/\ba5\b/i.test(lower)) { dim1 = 5.83; dim2 = 8.27; unit = "in"; }
    else if (/\bletter\b/i.test(lower)) { dim1 = 8.5; dim2 = 11; unit = "in"; }
    else if (/visiting|business|\u09AD\u09BF\u099C\u09BF\u099F\u09BF\u0982/i.test(text)) { dim1 = 3.5; dim2 = 2; unit = "in"; }
  }

  const pageMatch = text.match(/(\d+)\s*(?:pages?|leaves?|leaf|pata|\u09AA\u09C3\u09B7\u09CD\u09A0\u09BE|\u09AA\u09BE\u09A4\u09BE)/i)
    ?? (productType === "calendar" ? text.match(/(\d+)\s*(?:sheets?)/i) : null);
  const pages = pageMatch ? Number(pageMatch[1]) : null;

  const qtyMatch =
    text.match(/(?:qty|quantity)\s*(?:=|:|-)?\s*(\d[\d,]*)/i)
    ?? text.match(/(\d[\d,]*)\s*(?:pcs?|pieces?|bags?|boxes?|cards?|cop(?:y|ies)|books?|banners?|\u09AA\u09BF\u09B8|\u099F\u09BF|\u0995\u09AA\u09BF)/i)
    ?? (productType !== "calendar" ? text.match(/(\d[\d,]*)\s*sheets?/i) : null);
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

  const allow = extractAllowances(text);
  const uncertain: string[] = [];
  if (!dim1 || !dim2) uncertain.push("Finished width/length and height are missing.");
  if (isPkg && !dim3) {
    uncertain.push(productType === "shopping_bag" ? "Side gusset (depth) was not mentioned." : "Box height (3rd dimension) was not mentioned.");
  }
  if ((productType === "magazine" || productType === "diary" || productType === "calendar") && !pages) {
    uncertain.push(productType === "calendar" ? "Calendar leaf/sheet count was not mentioned." : "Total inner pages were not mentioned.");
  }
  if (!qty) uncertain.push("Order quantity (pcs) was not mentioned.");
  if (productType !== "digital_banner" && productType !== "colour_laser") {
    if (!colorsFront) uncertain.push("Print colour count was not specified (defaulting to 4-colour if needed).");
    if (!paperNote) uncertain.push("Paper or board type / GSM was not specified.");
  }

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
    pages,
    calendarKind,
    sides,
    colorsFront,
    colorsBack,
    paperNote,
    gsm,
    finishing,
    ...allow,
    uncertain,
    confidence: uncertain.length === 0 ? "high" : uncertain.length <= 2 ? "medium" : "low",
  });
}

const PRODUCT_KEYWORD_RE =
  /cash\s*memo|bill\s*book|voucher|challan|shopping\s*bag|paper\s*bag|gift\s*bag|carry\s*bag|\bbag\b|auto[\s-]*lock|crash[\s-]*lock|lock[\s-]*bottom|1-2-3|\bbox\b|carton|sweet|tuck[\s-]*(?:box|carton|end)|leaflet|flyer|brochure|visiting\s*card|business\s*card|sticker|poster|letterhead|hang\s*tag|menu|magazine|booklet|catalogue|diary|notebook|khata|calendar|banner|flex|pvc|vinyl|festoon|signboard|colou?r\s*laser|\blaser\b|photo\s*copy|rigid|magnetic|\u0995\u09CD\u09AF\u09BE\u09B6\s*\u09AE\u09C7\u09AE\u09CB|\u09B6\u09AA\u09BF\u0982|\u09AC\u09CD\u09AF\u09BE\u0997|\u0985\u099F\u09CB\s*\u09B2\u0995|\u09AC\u0995\u09CD\u09B8|\u09AE\u09BF\u09B7\u09CD\u099F\u09BF|\u09B2\u09BF\u09AB\u09B2\u09C7\u099F|\u0995\u09BE\u09B0\u09CD\u09A1|\u09B8\u09CD\u099F\u09BF\u0995\u09BE\u09B0|\u09AE\u09CD\u09AF\u09BE\u0997\u09BE\u099C\u09BF\u09A8|\u09A1\u09BE\u09DF\u09C7\u09B0\u09BF|\u0995\u09CD\u09AF\u09BE\u09B2\u09C7\u09A8\u09CD\u09A1\u09BE\u09B0|\u09AC\u09CD\u09AF\u09BE\u09A8\u09BE\u09B0|\u09AB\u09CD\u09B2\u09C7\u0995\u09CD\u09B8|\u09AA\u09BF\u09AD\u09BF\u09B8\u09BF|\u09AD\u09BF\u09A8\u09BE\u0987\u09B2|\u09AB\u09C7\u09B8\u09CD\u099F\u09C1\u09A8|\u09B2\u09C7\u099C\u09BE\u09B0|\u09AB\u099F\u09CB\u0995\u09AA\u09BF/i;

const SPECIFIC_FLAT_PRODUCT_RE =
  /cash\s*memo|bill|voucher|challan|receipt|leaflet|flyer|brochure|card|sticker|poster|letterhead|pad|tag|menu|invitation|envelope|folder|label|\u0995\u09CD\u09AF\u09BE\u09B6\s*\u09AE\u09C7\u09AE\u09CB|\u09AC\u09BF\u09B2|\u09B2\u09BF\u09AB\u09B2\u09C7\u099F|\u0995\u09BE\u09B0\u09CD\u09A1|\u09B8\u09CD\u099F\u09BF\u0995\u09BE\u09B0|\u09AA\u09CB\u09B8\u09CD\u099F\u09BE\u09B0|\u0996\u09BE\u09AE|\u09B2\u09C7\u09AC\u09C7\u09B2/i;

/** Detect empty placeholder items that AI models sometimes emit on greetings or small talk. */
export function isEmptyPlaceholderItem(spec: JobSpec): boolean {
  if (!spec.supported || spec.productType !== "flat_print") return false;
  const hasAnyDetail =
    spec.dim1 != null ||
    spec.dim2 != null ||
    spec.dim3 != null ||
    spec.qty != null ||
    spec.pages != null ||
    spec.gsm != null ||
    (spec.colorsFront != null && spec.colorsFront > 0) ||
    spec.paperNote.length > 0 ||
    spec.finishing.length > 0;
  if (hasAnyDetail) return false;
  return !SPECIFIC_FLAT_PRODUCT_RE.test(spec.productName.trim());
}

const JOB_SIGNAL_RE =
  /\d+(?:\.\d+)?\s*[x*]\s*\d+(?:\.\d+)?|\b(?:a4|a5|letter|gsm|qty|quantity|pcs?|pieces?|copies|pages?|leaves?|leaf|gusset|folding|fold|width|height|length|pasting|glue|lip|tongue|lock|colou?r|cmyk|both\s*side|single\s*side|one\s*side|double\s*side|art\s*paper|art\s*card|duplex|swedish|kraft|offset|sheet|desk|wall)\b|\b[1-6]\s*\/\s*[0-6]\b|\u0997\u09BE\u09B8\u09C7\u099F|\u09AB\u09CB\u09B2\u09CD\u09A1\u09BF\u0982|\u09AA\u09C7\u09B8\u09CD\u099F\u09BF\u0982|\u09A0\u09CB\u0981\u099F|\u09AA\u09BF\u09B8|\u0995\u09AA\u09BF|\u09AA\u09C3\u09B7\u09CD\u09A0\u09BE|\u09AA\u09BE\u09A4\u09BE|\u09B0\u0999|\u0995\u09BE\u09B2\u09BE\u09B0|\u09A6\u09C1\u0987\s*\u09AA\u09BE\u09B6|\u098F\u0995\s*\u09AA\u09BE\u09B6/i;

function buildChatOnlyReply(text: string, lang: "bn" | "en"): string {
  const isSalam = /\b(?:ass?a?lam|salam|slm)\w*|\u0986\u09B8\u09B8\u09BE\u09B2\u09BE\u09AE|\u09B8\u09BE\u09B2\u09BE\u09AE/i.test(text);
  if (isSalam) {
    return lang === "bn"
      ? "ওয়ালাইকুম আসসালাম ভাই! আজকে কোন প্রিন্ট বা প্যাকেজিং কাজের হিসাব করতে চান?"
      : "Wa Alaikum Assalam! Which print or packaging job would you like to plan today?";
  }
  const isThanks = /\b(?:thanks?|thank\s*you|thx|dhonnobad|shukriya)\b|\u09A7\u09A8\u09CD\u09AF\u09AC\u09BE\u09A6/i.test(text);
  if (isThanks) {
    return lang === "bn"
      ? "স্বাগতম ভাই! আরেকটা কোনো কাজের মাপ বা হিসাব লাগলে বলুন।"
      : "You're welcome! Let me know whenever you want to plan another print job.";
  }
  return lang === "bn"
    ? "জি ভাই, বলুন — ব্যাগ, বক্স, ক্যাশ মেমো, লিফলেট, ব্যানার, কালার লেজার, ম্যাগাজিন, ডায়েরি বা ক্যালেন্ডারের মাপ আর সংখ্যা লিখলে এখনই হিসাব দেখিয়ে দিচ্ছি।"
    : "Hi! Tell me the product, size, and quantity (shopping bag, box, flyer, banner, colour laser, magazine, diary, or calendar) and I'll calculate it for you.";
}

function rebuildUncertain(spec: JobSpec): JobSpec {
  if (!spec.supported) return spec;
  const isPkg = spec.productType === "shopping_bag" || spec.productType === "tuck_box" || spec.productType === "autolock_box";
  const uncertain: string[] = [];
  if (!spec.dim1 || !spec.dim2) uncertain.push("Finished width/length and height are missing.");
  if (isPkg && !spec.dim3) {
    uncertain.push(spec.productType === "shopping_bag" ? "Side gusset (depth) was not mentioned." : "Box height (3rd dimension) was not mentioned.");
  }
  if ((spec.productType === "magazine" || spec.productType === "diary" || spec.productType === "calendar") && !spec.pages) {
    uncertain.push(spec.productType === "calendar" ? "Calendar leaf/sheet count was not mentioned." : "Total inner pages were not mentioned.");
  }
  if (!spec.qty) uncertain.push("Order quantity (pcs) was not mentioned.");
  return {
    ...spec,
    uncertain,
    confidence: uncertain.length === 0 ? "high" : uncertain.length <= 1 ? "medium" : "low",
  };
}

/** Extract multiple quantities for multi-design flat orders (e.g. "4 ta vinno design, ekta 1000 arektar 2000, 500, 600"). */
function extractMultiDesignQuantities(text: string): number[] | null {
  const hasMultiHint =
    /(\d+)\s*(?:ta|ti|\u099F\u09BE|\u099F\u09BF)?\s*(?:vinno|aladha|alag|different|separate|\u09AD\u09BF\u09A8\u09CD\u09A8|\u0986\u09B2\u09BE\u09A6\u09BE)\s*(?:desig?n|desing|item|job|type|\u09A1\u09BF\u099C\u09BE\u0987\u09A8)/i.test(text)
    || /(?:ekta|akta|\u098F\u0995\u099F\u09BE).*(?:arekta|arektar|\u0986\u09B0\u09C7\u0995\u099F\u09BE)/i.test(text)
    || /\bquantities?\b/i.test(text);
  if (!hasMultiHint) return null;

  const stripped = text
    .replace(/\bA[0-9]\b/gi, " ")
    .replace(/\d+(?:\.\d+)?\s*[x*]\s*\d+(?:\.\d+)?(?:\s*[x*]\s*\d+(?:\.\d+)?)?/gi, " ")
    .replace(/\d{2,4}\s*gsm/gi, " ")
    .replace(/\d+\s*(?:ta|ti|\u099F\u09BE|\u099F\u09BF)?\s*(?:vinno|aladha|different|separate|\u09AD\u09BF\u09A8\u09CD\u09A8|\u0986\u09B2\u09BE\u09A6\u09BE)\s*(?:desig?n|desing|item|job|type|\u09A1\u09BF\u099C\u09BE\u0987\u09A8)/gi, " ")
    .replace(/[1-6]\s*(?:\/\s*[0-6]|colou?r|\u09B0\u0999|\u0995\u09BE\u09B2\u09BE\u09B0)/gi, " ");

  const nums = [...stripped.matchAll(/\b(\d[\d,]{1,})\b/g)]
    .map((m) => Number(m[1].replace(/,/g, "")))
    .filter((n) => Number.isFinite(n) && n >= 10);

  return nums.length >= 2 ? nums.slice(0, 8) : null;
}

/** Build concise missing-detail questions in the user's detected language. */
export function buildQuestionsForItems(items: JobSpec[], lang: "bn" | "en"): string[] {
  const valid = items.filter((it) => it.supported);
  if (!valid.length) return [];
  const first = valid[0];
  const qs: string[] = [];
  const bn = lang === "bn";

  if (valid.some((it) => !it.dim1 || !it.dim2)) {
    qs.push(bn ? "কাজটার চূড়ান্ত মাপ কত ইঞ্চি/মিমি?" : "What is the finished size (in inches or mm)?");
  }
  if (valid.some((it) => (it.productType === "shopping_bag" || it.productType === "tuck_box" || it.productType === "autolock_box") && !it.dim3)) {
    qs.push(
      first.productType === "shopping_bag"
        ? (bn ? "পাশের গাসেট / ফোল্ডিং কত ইঞ্চি?" : "What is the side gusset (folding) depth?")
        : (bn ? "বক্সের উচ্চতা (Height) কত?" : "What is the box height?"),
    );
  }
  if (valid.some((it) => (it.productType === "magazine" || it.productType === "diary") && !it.pages)) {
    qs.push(bn ? "ভিতরে মোট কত পৃষ্ঠা হবে?" : "How many inner pages in total?");
  }
  if (valid.some((it) => it.productType === "calendar" && !it.pages)) {
    qs.push(bn ? "ক্যালেন্ডারে কয় পাতা (leaf/sheet) হবে?" : "How many leaves/sheets in the calendar?");
  }
  if (valid.some((it) => !it.qty)) {
    qs.push(bn ? "মোট কত পিস / কপি ছাপতে হবে?" : "How many pieces / copies are needed?");
  }
  const isDigitalOrLaserOnly = valid.every((it) => it.productType === "digital_banner" || it.productType === "colour_laser");
  if (!isDigitalOrLaserOnly && valid.every((it) => !it.colorsFront)) {
    qs.push(bn ? "কত কালারে ছাপবেন, আর এক পিঠ নাকি দুই পিঠ?" : "How many colours, and single-side or both-side?");
  }
  if (!isDigitalOrLaserOnly && valid.every((it) => !it.paperNote && !it.gsm)) {
    qs.push(bn ? "কোন কাগজ বা শিট সাইজ (যেমন 23×36) ব্যবহার করবেন?" : "Which paper/GSM or sheet size (e.g. 23×36) will you use?");
  }
  return qs.slice(0, 3);
}
/** Split a multi-product request into individual product clauses. */
function splitMultiProductText(text: string): string[] {
  const byLines = text
    .split(/\r?\n|;|(?:\s*\b\d+[.)]\s+)/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (byLines.length > 1) {
    const withProducts = byLines.filter((c) => PRODUCT_KEYWORD_RE.test(c));
    if (withProducts.length >= 2) return byLines;
  }
  // Try splitting on " and " / " + " / Bangla conjunctions when each side names a product
  const byConj = text
    .split(/\s+(?:and|\+|&|\u098F\u09AC\u0982|\u0986\u09B0)\s+/i)
    .map((s) => s.trim())
    .filter(Boolean);
  if (byConj.length > 1 && byConj.filter((c) => PRODUCT_KEYWORD_RE.test(c)).length >= 2) {
    return byConj;
  }
  return [text];
}

/** Apply a conversational correction (e.g. "gusset 4 হবে", "qty 5000", "height 15") onto an existing spec. */
export function mergeFollowUpLocally(prev: JobSpec, rawCorrection: string): JobSpec {
  const text = normalizePromptText(rawCorrection);
  const next: JobSpec = { ...prev };
  const isPkg = next.productType === "shopping_bag" || next.productType === "tuck_box" || next.productType === "autolock_box";

  if (/(?:\d|\b)mm\b|millimet|\u09AE\u09BF\u09AE\u09BF/i.test(text)) next.unit = "mm";
  else if (/(?:\d|\b)cm\b|centimet|\u09B8\u09C7\u09AE\u09BF/i.test(text)) next.unit = "cm";
  else if (/(?:\d|\b)(?:ft|feet|foot)\b|\u09AB\u09C1\u099F/i.test(text)) next.unit = "ft";
  else if (/\binch(?:es)?\b|\bin\b|\u0987\u099E\u09CD\u099A\u09BF/i.test(text)) next.unit = "in";

  const m3 = text.match(/(\d+(?:\.\d+)?)\s*[x*]\s*(\d+(?:\.\d+)?)\s*[x*]\s*(\d+(?:\.\d+)?)/i);
  const m2 = !m3 ? text.match(/(\d+(?:\.\d+)?)\s*[x*]\s*(\d+(?:\.\d+)?)/i) : null;
  if (m3) {
    next.dim1 = Number(m3[1]);
    next.dim2 = Number(m3[2]);
    next.dim3 = isPkg ? Number(m3[3]) : null;
  } else if (m2) {
    next.dim1 = Number(m2[1]);
    next.dim2 = Number(m2[2]);
  }

  const gMatch = text.match(/(?:\b(?:gusset|folding|fold|side|depth)\b|\u0997\u09BE\u09B8\u09C7\u099F|\u09AB\u09CB\u09B2\u09CD\u09A1\u09BF\u0982|\u09B8\u09BE\u0987\u09A1)\s*(?:=|:|-|is|\u09B9\u09AC\u09C7|hobe)?\s*(\d+(?:\.\d+)?)/i);
  if (gMatch && isPkg && !/top\s*fold|\u0989\u09AA\u09B0\u09C7\u09B0\s*\u09AD\u09BE\u0981\u099C/i.test(text)) {
    if (next.productType === "shopping_bag") next.dim3 = Number(gMatch[1]);
    else next.dim2 = Number(gMatch[1]);
  }
  const wMatch = text.match(/(?:\b(?:width|length)\b|\u09AA\u09CD\u09B0\u09B8\u09CD\u09A5|\u09B2\u09AE\u09CD\u09AC\u09BE)\s*(?:=|:|-|is|hobe|\u09B9\u09AC\u09C7)?\s*(\d+(?:\.\d+)?)/i);
  if (wMatch) {
    if (!isPkg || next.productType === "shopping_bag") next.dim1 = Number(wMatch[1]);
    else if (/length/i.test(wMatch[0])) next.dim1 = Number(wMatch[1]);
    else next.dim2 = Number(wMatch[1]);
  }
  const hMatch = text.match(/(?:\bheight\b|\u0989\u099A\u09CD\u099A\u09A4\u09BE)\s*(?:=|:|-|is|hobe|\u09B9\u09AC\u09C7)?\s*(\d+(?:\.\d+)?)/i);
  if (hMatch) {
    if (!isPkg || next.productType === "shopping_bag") next.dim2 = Number(hMatch[1]);
    else next.dim3 = Number(hMatch[1]);
  }

  const allow = extractAllowances(text);
  if (allow.topFold != null && next.productType === "shopping_bag") next.topFold = allow.topFold;
  if (allow.glueFlap != null && isPkg) next.glueFlap = allow.glueFlap;
  if (allow.bottomOverlap != null && next.productType === "shopping_bag") next.bottomOverlap = allow.bottomOverlap;
  if (allow.tuckFlap != null && (next.productType === "tuck_box" || next.productType === "autolock_box")) next.tuckFlap = allow.tuckFlap;
  if (allow.autoLockBottom != null && next.productType === "autolock_box") next.autoLockBottom = allow.autoLockBottom;

  const pageMatch = text.match(/(\d+)\s*(?:pages?|leaves?|leaf|pata|\u09AA\u09C3\u09B7\u09CD\u09A0\u09BE|\u09AA\u09BE\u09A4\u09BE)/i);
  if (pageMatch && (next.productType === "magazine" || next.productType === "diary" || next.productType === "calendar")) {
    next.pages = Number(pageMatch[1]);
  }
  if (next.productType === "calendar") {
    if (/\b(desk|table)\b|\u09A1\u09C7\u09B8\u09CD\u0995|\u099F\u09C7\u09AC\u09BF\u09B2/i.test(text)) next.calendarKind = "desk";
    else if (/\bwall\b|\u09A6\u09C7\u09DF\u09BE\u09B2|\u0993\u09DF\u09BE\u09B2/i.test(text)) next.calendarKind = "wall";
  }

  const qtyExplicit = text.match(/(?:qty|quantity|pieces?|pcs|bags?|boxes?|cards?|copies|\u09AA\u09BF\u09B8|\u099F\u09BF)\s*(?:=|:|-)?\s*(\d[\d,]*)/i)
    ?? text.match(/(\d[\d,]*)\s*(?:pcs?|pieces?|bags?|boxes?|cards?|cop(?:y|ies)|sheets?|banners?|\u09AA\u09BF\u09B8|\u099F\u09BF|\u0995\u09AA\u09BF)/i);
  if (qtyExplicit) {
    const q = Number(qtyExplicit[1].replace(/,/g, ""));
    if (Number.isFinite(q) && q > 0) next.qty = Math.round(q);
  }

  const gsmMatch = text.match(/(\d{2,4})\s*gsm/i);
  if (gsmMatch) {
    next.gsm = Number(gsmMatch[1]);
    if (!next.paperNote) next.paperNote = `${next.gsm} GSM Paper/Board`;
  }

  const colPair = text.match(/\b([1-6])\s*\/\s*([0-6])\b/);
  if (colPair) {
    next.colorsFront = Number(colPair[1]);
    next.colorsBack = Number(colPair[2]);
    next.sides = next.colorsBack > 0 ? "double" : "single";
  } else {
    const colSingle = text.match(/([1-6])\s*(?:colou?r|\u09B0\u0999|\u0995\u09BE\u09B2\u09BE\u09B0)/i);
    if (colSingle) next.colorsFront = Number(colSingle[1]);
    if (/both\s*side|double\s*side|back\s*to\s*back|\u09A6\u09C1\u0987\s*\u09AA\u09BE\u09B6/i.test(text)) {
      next.sides = "double";
      next.colorsBack = next.colorsBack || next.colorsFront || 4;
    } else if (/single\s*side|one\s*side|\u098F\u0995\s*\u09AA\u09BE\u09B6/i.test(text)) {
      next.sides = "single";
      next.colorsBack = 0;
    }
  }

  return sanitizeJobSpec(rebuildUncertain(next));
}

/** Offline deterministic parser supporting multi-product requests and follow-up corrections. */
export function parsePromptBatchLocally(
  prompt: string,
  previousItems?: JobSpec[],
  pageContext?: string,
  liveCtx?: LiveAppContext,
): EstimateBatch {
  const text = normalizePromptText(prompt);
  const lang = detectPromptLang(prompt);
  const hasPrevious = Array.isArray(previousItems) && previousItems.length > 0;
  const namesProduct = PRODUCT_KEYWORD_RE.test(text);
  const hasJobSignal = JOB_SIGNAL_RE.test(text);
  const hasDimsOrQty =
    /\d+(?:\.\d+)?\s*[x*]\s*\d+(?:\.\d+)?|\b\d[\d,]*\s*(?:pcs?|pieces?|bags?|boxes?|cards?|cop(?:y|ies)|books?|pages?|leaves?|sheets?|banners?|\u09AA\u09BF\u09B8|\u0995\u09AA\u09BF|\u09AA\u09C3\u09B7\u09CD\u09A0\u09BE)\b/i.test(text);
  const isPreviousNumericTweak =
    hasPrevious && /\d/.test(text) && !/[?？]|\b(?:how|what|why|explain|guide|difference)\b|কীভাবে|কিভাবে|কী|কত|বোঝা/i.test(text);

  // Check app / printing knowledge questions when the user is not entering dimensions/quantity
  if (!hasDimsOrQty && !isPreviousNumericTweak) {
    const helpHit = matchLocalHelpAnswer(prompt, lang, pageContext, liveCtx);
    if (helpHit) {
      return {
        intent: "help",
        mode: "new",
        reply: toEnglishDigits(helpHit.reply),
        questions: [],
        diagram: helpHit.diagram,
        suggestedRoute: helpHit.suggestedRoute,
        items: [],
      };
    }
  }

  // Pure greeting / thanks / small talk without any product, size, quantity, or tweak
  if (!namesProduct && !hasJobSignal) {
    return {
      intent: "chat",
      mode: "new",
      reply: toEnglishDigits(buildChatOnlyReply(text, lang)),
      questions: [],
      diagram: "none",
      suggestedRoute: "",
      items: [],
    };
  }

  // If user is tweaking a field without naming a new product, merge onto previous items
  if (hasPrevious && !namesProduct) {
    const isSharedAttr = /\b(colou?r|cmyk|gsm|both\s*side|single\s*side|one\s*side|offset|art\s*paper|art\s*card|sheet)\b|\u09B0\u0999|\u0995\u09BE\u09B2\u09BE\u09B0|\u09A6\u09C1\u0987\s*\u09AA\u09BE\u09B6|\u098F\u0995\s*\u09AA\u09BE\u09B6/i.test(text);
    const updated = previousItems.map((it, i) => {
      if (!it.supported) return it;
      if (isSharedAttr || i === previousItems.length - 1) return mergeFollowUpLocally(it, text);
      return it;
    });
    return {
      intent: "estimate",
      mode: "update",
      reply: "",
      questions: buildQuestionsForItems(updated, lang),
      diagram: "none",
      suggestedRoute: "",
      items: updated,
    };
  }

  // Multi-design flat order (e.g. "4 ta cash memo vinno design: 1000, 2000, 500, 600, size A4")
  const multiQtys = extractMultiDesignQuantities(text);
  if (multiQtys && multiQtys.length >= 2) {
    const base = parsePromptLocally(text);
    if (base.supported && base.productType === "flat_print") {
      const baseName = base.productName || "Design";
      const items = multiQtys.map((q, idx) =>
        sanitizeJobSpec(rebuildUncertain({ ...base, productName: `${baseName} ${idx + 1}`, qty: q })),
      );
      return {
        intent: "estimate",
        mode: "new",
        reply: "",
        questions: buildQuestionsForItems(items, lang),
        diagram: "none",
        suggestedRoute: "",
        items,
      };
    }
  }

  const clauses = splitMultiProductText(text);
  const items = clauses.map((c) => parsePromptLocally(c));
  return {
    intent: "estimate",
    mode: "new",
    reply: "",
    questions: buildQuestionsForItems(items, lang),
    diagram: "none",
    suggestedRoute: "",
    items,
  };
}

/** Clean and validate batch JSON from any AI model (also tolerates a single legacy JobSpec object). */
export function sanitizeEstimateBatch(raw: unknown): EstimateBatch {
  const obj = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const questions = Array.isArray(obj.questions)
    ? obj.questions.map((x) => toEnglishDigits(String(x).trim())).filter(Boolean).slice(0, 4)
    : [];
  const diagram: DiagramKey =
    typeof obj.diagram === "string" && (DIAGRAM_KEYS as readonly string[]).includes(obj.diagram)
      ? (obj.diagram as DiagramKey)
      : "none";
  const suggestedRoute: SuggestedRoute =
    typeof obj.suggestedRoute === "string" && (SUGGESTED_ROUTES as readonly string[]).includes(obj.suggestedRoute)
      ? (obj.suggestedRoute as SuggestedRoute)
      : "";
  const reply = typeof obj.reply === "string" ? toEnglishDigits(obj.reply.trim().slice(0, 4000)) : "";
  if (Array.isArray(obj.items)) {
    const items = obj.items
      .slice(0, 8)
      .map((item) => sanitizeJobSpec(item))
      .filter((item) => !isEmptyPlaceholderItem(item));
    const rawIntent = obj.intent === "help" || obj.intent === "chat" || obj.intent === "estimate"
      ? obj.intent
      : items.length > 0 ? "estimate" : "chat";
    return EstimateBatchSchema.parse({
      intent: rawIntent,
      mode: obj.mode === "update" ? "update" : "new",
      reply,
      questions,
      diagram,
      suggestedRoute,
      items,
    });
  }
  if (typeof obj.productType === "string") {
    const single = sanitizeJobSpec(raw);
    const items = isEmptyPlaceholderItem(single) ? [] : [single];
    return EstimateBatchSchema.parse({
      intent: items.length > 0 ? "estimate" : "chat",
      mode: "new",
      reply,
      questions,
      diagram,
      suggestedRoute,
      items,
    });
  }
  return EstimateBatchSchema.parse({
    intent: obj.intent === "help" ? "help" : "chat",
    mode: "new",
    reply,
    questions,
    diagram,
    suggestedRoute,
    items: [],
  });
}

/** Return true only when an item has enough dimensions/details to render a real result card. */
export function isRenderableItemCard(spec: JobSpec): boolean {
  if (!spec.supported) return Boolean(spec.unsupportedReason?.trim());
  if (
    spec.productType === "magazine" ||
    spec.productType === "diary" ||
    spec.productType === "calendar" ||
    spec.productType === "digital_banner" ||
    spec.productType === "colour_laser"
  ) {
    return Boolean((spec.dim1 && spec.dim2) || spec.pages || spec.qty);
  }
  if (spec.productType === "flat_print") {
    return Boolean(spec.dim1 && spec.dim1 > 0 && spec.dim2 && spec.dim2 > 0);
  }
  // Packaging (shopping_bag, tuck_box, autolock_box) needs all 3 dimensions for an open size & dieline
  return Boolean(spec.dim1 && spec.dim1 > 0 && spec.dim2 && spec.dim2 > 0 && spec.dim3 && spec.dim3 > 0);
}

/** Filter out follow-up questions that the assistant reply already included verbatim. */
export function visibleFollowUpQuestions(reply: string, questions: string[]): string[] {
  if (!questions.length) return [];
  const norm = (s: string) => s.toLowerCase().replace(/[\s\p{P}]+/gu, " ").trim();
  const normReply = norm(reply);
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of questions) {
    const q = raw.trim();
    if (!q) continue;
    const nq = norm(q);
    if (!nq || seen.has(nq)) continue;
    if (normReply && nq.length >= 8 && normReply.includes(nq)) continue;
    seen.add(nq);
    out.push(q);
  }
  return out;
}