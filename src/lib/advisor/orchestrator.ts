// Smart Press Advisor — orchestrator.
// Enumerates (variant × full-sheet × cut-chain × tier) and ranks by total cost.
//
// All inputs in inches. Internal conversion to mm only for tier-fit checks.

import type { Rates, PaperKey } from "@/lib/brain/rates";
import { getPaperPrice } from "@/lib/brain/rates";
import type { Colors, Sides } from "@/lib/brain/scenarios";
import { pieceFitsTier, platesFromColors, type PressTier } from "@/lib/brain/pressTiers";
import { enumerateHalvings, type CutPlan } from "@/lib/cutting/splitter";
import { getSheetsForPaper } from "./paperFamily";
import { type AdvisorVariant } from "./productPresets";
import { getPresetById } from "@/lib/settings/productPresetsStore";
import type { AdvisorInput, CandidatePlan, AdvisorResult, CandidateStage } from "./types";

const IN_TO_MM = 25.4;

// ───── ups calculation (inches, with bleed + gripper) ─────────────────────

function upsOnSheet(
  sheetWIn: number,
  sheetHIn: number,
  pieceWIn: number,
  pieceHIn: number,
  bleedIn: number,
  gripperIn: number,
  allowRotate: boolean,
): { ups: number; rotated: boolean } {
  const pw = pieceWIn + bleedIn * 2;
  const ph = pieceHIn + bleedIn * 2;
  const usableW = sheetWIn;
  const usableH = sheetHIn - gripperIn;
  if (usableW <= 0 || usableH <= 0) return { ups: 0, rotated: false };

  const a = Math.floor(usableW / pw) * Math.floor(usableH / ph);
  const b = allowRotate
    ? Math.floor(usableW / ph) * Math.floor(usableH / pw)
    : 0;
  if (b > a) return { ups: b, rotated: true };
  return { ups: a, rotated: false };
}

// ───── tier picking ───────────────────────────────────────────────────────

function pickTierFor(
  tiers: PressTier[],
  sheetWIn: number,
  sheetHIn: number,
): PressTier | null {
  // sort by area ascending → smallest-fits-first
  const sorted = [...tiers].sort(
    (a, b) => a.maxWIn * a.maxHIn - b.maxWIn * b.maxHIn,
  );
  for (const t of sorted) {
    const fit = pieceFitsTier(t, {
      pieceWMm: sheetWIn * IN_TO_MM,
      pieceHMm: sheetHIn * IN_TO_MM,
      bleedMm: 0,
      gripperMm: 0,
      rotate: true,
    });
    if (fit.fits) return t;
  }
  return null;
}

// ───── one candidate cost ─────────────────────────────────────────────────

type BuildArgs = {
  rates: Rates;
  paper: PaperKey;
  variant: AdvisorVariant;
  fullSheetWIn: number;
  fullSheetHIn: number;
  fullSheetLabel: string;
  cutPlan: CutPlan | null;     // null = no pre-cut, print on full sheet
  qty: number;
  colors: Colors;
  sides: Sides;
  bleedIn: number;
  rotateAllowed: boolean;
};

function buildCandidate(args: BuildArgs): CandidatePlan | null {
  const {
    rates, paper, variant, fullSheetWIn, fullSheetHIn, fullSheetLabel,
    cutPlan, qty, colors, sides, bleedIn, rotateAllowed,
  } = args;

  const pressW = cutPlan ? cutPlan.pieceW : fullSheetWIn;
  const pressH = cutPlan ? cutPlan.pieceH : fullSheetHIn;
  const cutsFromFull = cutPlan ? cutPlan.pieces : 1;

  // Press sheet must be >= piece size
  if (pressW < variant.wIn + bleedIn * 2 && pressW < variant.hIn + bleedIn * 2) return null;
  if (pressH < variant.wIn + bleedIn * 2 && pressH < variant.hIn + bleedIn * 2) return null;

  // ups on press sheet
  const GRIPPER_IN = 0.4; // ~10mm
  const { ups, rotated } = upsOnSheet(
    pressW, pressH, variant.wIn, variant.hIn, bleedIn, GRIPPER_IN, rotateAllowed,
  );
  if (ups <= 0) return null;

  // Pick tier for this press sheet
  const tier = pickTierFor(rates.customTiers, pressW, pressH);
  if (!tier) return null;

  // Counts
  const sheetsToRun = Math.ceil(qty / ups);
  const wastageSheets = rates.makereadyWastage + Math.ceil(sheetsToRun * rates.runWastagePct);
  const totalRun = sheetsToRun + wastageSheets;
  const fullSheetsBought = Math.ceil(totalRun / cutsFromFull);

  // Costs
  const plates = platesFromColors(colors, sides);
  const sidesMul = sides === "both" ? 2 : 1;

  const paperCost = fullSheetsBought * getPaperPrice(rates, paper, fullSheetWIn, fullSheetHIn);
  const plateCost = plates * tier.platePrice;
  const printRounds = Math.ceil(qty / 1000) * sidesMul;
  const impressionCost = printRounds * tier.printPer1000;
  const cuttingCost = cutPlan
    ? Math.ceil(fullSheetsBought / 100) * rates.cutting
    : 0;

  const total = paperCost + plateCost + impressionCost + cuttingCost;
  const perPiece = qty > 0 ? total / qty : 0;

  // Narrative stages
  const stages: CandidateStage[] = [];
  stages.push({
    kind: "buy",
    bn: `${fullSheetsBought} টি ${fmtIn(fullSheetWIn)}×${fmtIn(fullSheetHIn)}″ কাগজ কিনুন`,
    en: `Buy ${fullSheetsBought} sheets of ${fmtIn(fullSheetWIn)}×${fmtIn(fullSheetHIn)}″`,
  });
  if (cutPlan) {
    stages.push({
      kind: "cut",
      bn: `কাটিং: ${cutsFromFull} টুকরা ${fmtIn(pressW)}×${fmtIn(pressH)}″ (${cutPlan.cols}×${cutPlan.rows})`,
      en: `Cut into ${cutsFromFull} × ${fmtIn(pressW)}×${fmtIn(pressH)}″ (${cutPlan.cols}×${cutPlan.rows})`,
    });
  }
  stages.push({
    kind: "print",
    bn: `${tier.name_bn}-তে প্রিন্ট — ${ups} ups${rotated ? " (rotated)" : ""}, ${plates} plate`,
    en: `Print on ${tier.name_en} — ${ups} ups${rotated ? " (rotated)" : ""}, ${plates} plate(s)`,
  });
  stages.push({
    kind: "finalcut",
    bn: `ফাইনাল কাট: ${variant.wIn}×${variant.hIn}″ পিস (প্রতি শীটে ${ups}টি)`,
    en: `Final trim to ${variant.wIn}×${variant.hIn}″ pieces (${ups} per sheet)`,
  });

  const notes: string[] = [];
  if (cutsFromFull === 1) notes.push("Full sheet, no pre-cut");
  if (rotated) notes.push("Rotated for max yield");
  notes.push(`${ups} pcs/press-sheet · ${cutsFromFull} press-sheets/full-sheet`);

  return {
    id: `${variant.id}__${fullSheetLabel}__${cutsFromFull}__${tier.id}${rotated ? "-rot" : ""}`,
    variantLabel: variant.label,
    pieceWIn: variant.wIn,
    pieceHIn: variant.hIn,
    fullSheetWIn,
    fullSheetHIn,
    fullSheetLabel,
    pressSheetWIn: pressW,
    pressSheetHIn: pressH,
    cutsFromFull,
    tierId: tier.id,
    tierNameBn: tier.name_bn,
    tierNameEn: tier.name_en,
    ups,
    rotated,
    plates,
    sheetsToRun,
    fullSheetsBought,
    wastageSheets,
    paperCost,
    plateCost,
    impressionCost,
    cuttingCost,
    total,
    perPiece,
    stages,
    notes,
    warnings: [],
  };
}

function fmtIn(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/\.?0+$/, "");
}

// ───── main ───────────────────────────────────────────────────────────────

const MIN_PRESS_SHEET_IN = 8; // anything smaller than 8" doesn't make sense to print on

export function advise(input: AdvisorInput, rates: Rates): AdvisorResult {
  const preset = getPresetById(input.productId);
  if (!preset) {
    return {
      input, best: null, alternatives: [], rejected: 0,
      reasoning: "Unknown product preset",
    };
  }

  const bleedIn = input.bleedIn ?? 0.12;

  // Determine which variants to try
  let variants: AdvisorVariant[];
  if (preset.freeSize && input.pieceWIn && input.pieceHIn) {
    variants = [{ id: "custom", label: `${input.pieceWIn}×${input.pieceHIn}″`, wIn: input.pieceWIn, hIn: input.pieceHIn }];
  } else if (input.variantId) {
    const v = preset.variants.find((x) => x.id === input.variantId);
    variants = v ? [v] : preset.variants;
  } else {
    variants = preset.variants;
  }

  const sheets = getSheetsForPaper(rates, input.paper);

  const candidates: CandidatePlan[] = [];
  let rejected = 0;

  for (const variant of variants) {
    for (const s of sheets) {
      const label = s.label ? `${s.wIn}×${s.hIn} (${s.label})` : `${s.wIn}×${s.hIn}`;

      // Candidate 1: full sheet, no pre-cut
      {
        const c = buildCandidate({
          rates, paper: input.paper, variant,
          fullSheetWIn: s.wIn, fullSheetHIn: s.hIn, fullSheetLabel: label,
          cutPlan: null, qty: input.qty, colors: input.colors, sides: input.sides,
          bleedIn, rotateAllowed: true,
        });
        if (c) candidates.push(c); else rejected++;
      }

      // Candidate 2…N: halving cuts
      const halvings = enumerateHalvings(s.wIn, s.hIn, 4);
      for (const h of halvings) {
        if (h.pieceW < MIN_PRESS_SHEET_IN && h.pieceH < MIN_PRESS_SHEET_IN) continue;
        const c = buildCandidate({
          rates, paper: input.paper, variant,
          fullSheetWIn: s.wIn, fullSheetHIn: s.hIn, fullSheetLabel: label,
          cutPlan: h, qty: input.qty, colors: input.colors, sides: input.sides,
          bleedIn, rotateAllowed: true,
        });
        if (c) candidates.push(c); else rejected++;
      }
    }
  }

  if (candidates.length === 0) {
    return {
      input, best: null, alternatives: [], rejected,
      reasoning: "এই কনফিগারেশনে কোনো plan কাজ করছে না — সাইজ অথবা কাগজ check করুন।",
    };
  }

  // Rank: total ASC, then fewer cuts (simpler), then higher ups (less waste)
  candidates.sort((a, b) => {
    if (a.total !== b.total) return a.total - b.total;
    if (a.cutsFromFull !== b.cutsFromFull) return a.cutsFromFull - b.cutsFromFull;
    return b.ups - a.ups;
  });

  // De-duplicate: keep one card per (variant + full-sheet + tier + cut-chain).
  // Including fullSheetLabel ensures 20×30 and 25×37 alternatives stay visible
  // even when 23×36 wins on price.
  const seen = new Set<string>();
  const unique = candidates.filter((c) => {
    const k = `${c.variantLabel}|${c.fullSheetLabel}|${c.tierId}|${c.cutsFromFull}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });

  // Make sure at least one candidate per distinct full-sheet is surfaced.
  const best = unique[0];
  const restRanked = unique.slice(1);
  const seenSheet = new Set<string>([best.fullSheetLabel]);
  const perSheetPicks: typeof unique = [];
  for (const c of restRanked) {
    if (seenSheet.has(c.fullSheetLabel)) continue;
    seenSheet.add(c.fullSheetLabel);
    perSheetPicks.push(c);
    if (perSheetPicks.length >= 3) break;
  }
  // Pad with next-best regardless of sheet if we still have room.
  const alternatives = perSheetPicks.slice();
  for (const c of restRanked) {
    if (alternatives.length >= 4) break;
    if (alternatives.includes(c)) continue;
    alternatives.push(c);
  }

  return {
    input,
    best,
    alternatives,
    rejected,
    reasoning: `${best.tierNameBn}-তে ${best.ups} ups, ${best.fullSheetsBought} ফুল শীট = ৳${Math.round(best.total)}`,
  };
}
