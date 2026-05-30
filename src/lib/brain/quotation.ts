// Full quotation builder — turns a chosen Scenario into a Solution360-style
// line-item quotation with finishing toggles, profit %, VAT %.

import type { Scenario } from "./scenarios";
import type { Rates, FinishingRates } from "./rates";

export type FinishingToggle =
  | "laminationGloss"
  | "laminationMatte"
  | "uvFull"
  | "spotUv"
  | "foil"
  | "dieCut";

export type QuotationToggles = {
  enabled: Record<FinishingToggle, boolean>;
  includePackaging: boolean;
  includeCarrying: boolean;
  profitPct: number;
  vatPct: number;
  othersLabel: string;
  othersAmount: number;
};

export type QuotationLine = {
  sl: number;
  label: string;
  qty: string;
  rate: string;
  amount: number;
  toggleKey?: FinishingToggle | "packaging" | "carrying" | "others";
};

export type QuotationResult = {
  lines: QuotationLine[];
  subtotal: number;
  profitAmount: number;
  vatAmount: number;
  total: number;
  perPiece: number;
};

const FINISHING_LABEL_EN: Record<FinishingToggle, string> = {
  laminationGloss: "Lamination (Gloss)",
  laminationMatte: "Lamination (Matte)",
  uvFull: "Full UV",
  spotUv: "Spot UV",
  foil: "Foil",
  dieCut: "Die-Cut",
};
const FINISHING_LABEL_BN: Record<FinishingToggle, string> = {
  laminationGloss: "ল্যামিনেশন (গ্লসি)",
  laminationMatte: "ল্যামিনেশন (ম্যাট)",
  uvFull: "ফুল UV",
  spotUv: "স্পট UV",
  foil: "ফয়েল",
  dieCut: "ডাই-কাট",
};

function finishingAmount(
  key: FinishingToggle,
  sheets: number,
  f: FinishingRates,
): { amount: number; rate: number; setup: number } {
  switch (key) {
    case "laminationGloss":
      return { amount: sheets * f.laminationGloss, rate: f.laminationGloss, setup: 0 };
    case "laminationMatte":
      return { amount: sheets * f.laminationMatte, rate: f.laminationMatte, setup: 0 };
    case "uvFull":
      return { amount: sheets * f.uvFull, rate: f.uvFull, setup: 0 };
    case "spotUv":
      return { amount: sheets * f.spotUv + f.spotUvSetup, rate: f.spotUv, setup: f.spotUvSetup };
    case "foil":
      return { amount: sheets * f.foil + f.foilSetup, rate: f.foil, setup: f.foilSetup };
    case "dieCut":
      return { amount: sheets * f.dieCut + f.dieCutSetup, rate: f.dieCut, setup: f.dieCutSetup };
  }
}

export function defaultToggles(rates: Rates): QuotationToggles {
  return {
    enabled: {
      laminationGloss: false,
      laminationMatte: false,
      uvFull: false,
      spotUv: false,
      foil: false,
      dieCut: false,
    },
    includePackaging: true,
    includeCarrying: true,
    profitPct: rates.margins.defaultProfitPct,
    vatPct: rates.margins.defaultVatPct,
    othersLabel: "",
    othersAmount: 0,
  };
}

export function buildQuotation(
  scenario: Scenario,
  qty: number,
  rates: Rates,
  toggles: QuotationToggles,
  bn = false,
): QuotationResult {
  const lines: QuotationLine[] = [];
  let sl = 1;
  const sheets = scenario.fullSheetsConsumed || scenario.cost.fullSheetsNeeded || 0;

  // 1-3: Paper, Plate, Printing — straight from scenario
  lines.push({
    sl: sl++,
    label: bn ? "কাগজ" : "Paper",
    qty: `${sheets} ${bn ? "শিট" : "sheets"}`,
    rate: "",
    amount: scenario.cost.paperCost,
  });
  lines.push({
    sl: sl++,
    label: bn ? "প্লেট (CTP)" : "Plate (CTP)",
    qty: `${scenario.cost.plates} ${bn ? "প্লেট" : "plates"}`,
    rate: "",
    amount: scenario.cost.plateCost,
  });
  lines.push({
    sl: sl++,
    label: bn ? "প্রিন্টিং (ইম্প্রেশন)" : "Printing (Impressions)",
    qty: `${scenario.cost.totalImpressions}`,
    rate: "",
    amount: scenario.cost.impressionCost,
  });

  // 4-9: Finishing (toggle)
  const finishingKeys: FinishingToggle[] = [
    "laminationGloss",
    "laminationMatte",
    "uvFull",
    "spotUv",
    "foil",
    "dieCut",
  ];
  for (const k of finishingKeys) {
    if (!toggles.enabled[k]) continue;
    const sheetsForFinish = scenario.sheetsToRun;
    const { amount, rate, setup } = finishingAmount(k, sheetsForFinish, rates.finishing);
    lines.push({
      sl: sl++,
      label: bn ? FINISHING_LABEL_BN[k] : FINISHING_LABEL_EN[k],
      qty: `${sheetsForFinish} ${bn ? "শিট" : "sheets"}`,
      rate: setup > 0 ? `৳${rate} + ৳${setup} setup` : `৳${rate}/sheet`,
      amount,
      toggleKey: k,
    });
  }

  // Normal cutting — always shown (already in scenario.cost.cuttingCost if cut from full)
  if (scenario.cost.cuttingCost > 0) {
    lines.push({
      sl: sl++,
      label: bn ? "নরমাল কাটিং" : "Normal Cutting",
      qty: `${sheets} ${bn ? "শিট" : "sheets"}`,
      rate: `৳${rates.cutting}/100`,
      amount: scenario.cost.cuttingCost,
    });
  }

  // 10: Packaging
  if (toggles.includePackaging) {
    const amount = Math.ceil(qty / 100) * rates.finishing.packagingPer100;
    lines.push({
      sl: sl++,
      label: bn ? "প্যাকেজিং" : "Packaging",
      qty: `${qty} pcs`,
      rate: `৳${rates.finishing.packagingPer100}/100`,
      amount,
      toggleKey: "packaging",
    });
  }

  // 11: Carrying
  if (toggles.includeCarrying) {
    lines.push({
      sl: sl++,
      label: bn ? "ক্যারিং কস্ট" : "Carrying Cost",
      qty: bn ? "ফ্ল্যাট" : "flat",
      rate: "",
      amount: rates.finishing.carrying,
      toggleKey: "carrying",
    });
  }

  // 12: Others
  if (toggles.othersAmount > 0 || toggles.othersLabel.trim()) {
    lines.push({
      sl: sl++,
      label: toggles.othersLabel.trim() || (bn ? "অন্যান্য" : "Others"),
      qty: "—",
      rate: "",
      amount: toggles.othersAmount,
      toggleKey: "others",
    });
  }

  const subtotal = lines.reduce((s, l) => s + l.amount, 0);
  const profitAmount = subtotal * (Math.max(0, toggles.profitPct) / 100);
  const beforeVat = subtotal + profitAmount;
  const vatAmount = beforeVat * (Math.max(0, toggles.vatPct) / 100);
  const total = beforeVat + vatAmount;
  const perPiece = qty > 0 ? total / qty : 0;

  return { lines, subtotal, profitAmount, vatAmount, total, perPiece };
}
