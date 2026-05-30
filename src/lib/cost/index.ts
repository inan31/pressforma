// Cost Calculator — full job cost engine for Bangladeshi presses.
// All amounts in BDT (Tk).

export type FinishingKind =
  | "lamination_gloss"
  | "lamination_matte"
  | "uv_full"
  | "spot_uv"
  | "foiling"
  | "die_cut"
  | "folding"
  | "perfect_bind"
  | "saddle_stitch"
  | "hardcover";

export type FinishingItem = {
  kind: FinishingKind;
  enabled: boolean;
  rate: number; // per unit (sheet or piece, depending on kind)
  setup?: number; // optional flat setup fee
  unit: "sheet" | "piece" | "book"; // semantic
};

export type PaperPricing = {
  mode: "ream" | "kg";
  reamPrice: number; // Tk per 500 sheets
  kgPrice: number; // Tk per kg
  sheetW: number; // mm
  sheetH: number; // mm
  gsm: number;
};

export type CostInput = {
  quantity: number; // final pieces wanted
  upsPerSheet: number;
  wastagePct: number; // %
  paper: PaperPricing;
  colorsFront: number; // 0-4 typically
  colorsBack: number;
  platePrice: number; // Tk per plate
  impressionRatePer1000: number; // Tk per 1000 impressions
  finishing: FinishingItem[];
  marginPct: number; // % profit
  vatPct: number; // %
};

export type CostBreakdown = {
  sheetsNeeded: number;
  sheetsWithWaste: number;
  paperCost: number;
  plateCount: number;
  plateCost: number;
  impressions: number;
  impressionCost: number;
  finishingDetails: { kind: FinishingKind; amount: number }[];
  finishingCost: number;
  subtotal: number;
  marginAmount: number;
  vatAmount: number;
  total: number;
  perPiece: number;
  perThousand: number;
};

export const FINISHING_DEFAULTS: Record<FinishingKind, { label_en: string; label_bn: string; rate: number; setup?: number; unit: FinishingItem["unit"] }> = {
  lamination_gloss: { label_en: "Glossy Lamination", label_bn: "গ্লসি ল্যামিনেশন", rate: 1.5, unit: "sheet" },
  lamination_matte: { label_en: "Matte Lamination", label_bn: "ম্যাট ল্যামিনেশন", rate: 2.0, unit: "sheet" },
  uv_full: { label_en: "Full UV", label_bn: "ফুল UV", rate: 1.0, unit: "sheet" },
  spot_uv: { label_en: "Spot UV", label_bn: "স্পট UV", rate: 2.5, setup: 1500, unit: "sheet" },
  foiling: { label_en: "Foiling", label_bn: "ফয়েলিং", rate: 3.0, setup: 2000, unit: "sheet" },
  die_cut: { label_en: "Die Cut", label_bn: "ডাই কাট", rate: 0.8, setup: 2500, unit: "sheet" },
  folding: { label_en: "Folding", label_bn: "ফোল্ডিং", rate: 0.5, unit: "sheet" },
  perfect_bind: { label_en: "Perfect Bind", label_bn: "পারফেক্ট বাইন্ড", rate: 15, unit: "book" },
  saddle_stitch: { label_en: "Saddle Stitch", label_bn: "স্যাডল স্টিচ", rate: 4, unit: "book" },
  hardcover: { label_en: "Hardcover Bind", label_bn: "হার্ডকভার", rate: 60, unit: "book" },
};

export function calcCost(input: CostInput): CostBreakdown {
  const ups = Math.max(1, input.upsPerSheet);
  const sheetsNeeded = Math.ceil(input.quantity / ups);
  const sheetsWithWaste = Math.ceil(sheetsNeeded * (1 + Math.max(0, input.wastagePct) / 100));

  // Paper cost
  let paperCost = 0;
  if (input.paper.mode === "ream") {
    paperCost = (sheetsWithWaste / 500) * input.paper.reamPrice;
  } else {
    const sheetAreaM2 = (input.paper.sheetW * input.paper.sheetH) / 1_000_000;
    const totalKg = (sheetAreaM2 * sheetsWithWaste * input.paper.gsm) / 1000;
    paperCost = totalKg * input.paper.kgPrice;
  }

  // Plates
  const plateCount = input.colorsFront + input.colorsBack;
  const plateCost = plateCount * input.platePrice;

  // Impressions = sheets × (colorsFront + colorsBack), each side run = sheets × colors
  const impressions = sheetsWithWaste * (input.colorsFront + input.colorsBack);
  const impressionCost = (impressions / 1000) * input.impressionRatePer1000;

  // Finishing
  const finishingDetails = input.finishing
    .filter((f) => f.enabled)
    .map((f) => {
      const baseUnits =
        f.unit === "sheet" ? sheetsWithWaste : f.unit === "piece" ? input.quantity : input.quantity; // 'book' uses qty
      const amount = baseUnits * f.rate + (f.setup ?? 0);
      return { kind: f.kind, amount };
    });
  const finishingCost = finishingDetails.reduce((s, x) => s + x.amount, 0);

  const subtotal = paperCost + plateCost + impressionCost + finishingCost;
  const marginAmount = subtotal * (Math.max(0, input.marginPct) / 100);
  const beforeVat = subtotal + marginAmount;
  const vatAmount = beforeVat * (Math.max(0, input.vatPct) / 100);
  const total = beforeVat + vatAmount;
  const perPiece = input.quantity > 0 ? total / input.quantity : 0;
  const perThousand = perPiece * 1000;

  return {
    sheetsNeeded,
    sheetsWithWaste,
    paperCost,
    plateCount,
    plateCost,
    impressions,
    impressionCost,
    finishingDetails,
    finishingCost,
    subtotal,
    marginAmount,
    vatAmount,
    total,
    perPiece,
    perThousand,
  };
}

// Indian/Bangladeshi grouping: 1,23,45,678
export function formatBDT(n: number): string {
  if (!isFinite(n)) return "Tk 0";
  const sign = n < 0 ? "-" : "";
  const abs = Math.abs(n);
  const fixed = abs.toFixed(2);
  const [intPart, decPart] = fixed.split(".");
  let formatted: string;
  if (intPart.length <= 3) {
    formatted = intPart;
  } else {
    const last3 = intPart.slice(-3);
    const rest = intPart.slice(0, -3);
    const restFmt = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ",");
    formatted = `${restFmt},${last3}`;
  }
  return `${sign}Tk ${formatted}.${decPart}`;
}
