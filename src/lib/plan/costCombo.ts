// Combo cost helper — reuses Brain rate model on top of a ComboResult.
// Assumes combo is run on the 23×36 big press (largest savings happen there).

import { getPaperPrice, type Rates, type PaperKey } from "@/lib/brain/rates";
import type { ComboResult } from "@/lib/combo";
import type { Colors, Sides } from "@/lib/brain/scenarios";

function colorsCount(c: Colors, sides: Sides) {
  const fb = c.split("/").map((x) => parseInt(x, 10));
  const front = fb[0] || 0;
  const back = sides === "both" ? (fb[1] ?? 0) : 0;
  return { front, back, total: front + back };
}

/**
 * Cost for printing a combo as ONE shared run on 23×36 big press.
 * Shared plates: max colors across batched jobs.
 * All jobs share the same paper + sides (compatibility precondition).
 */
export function costCombo(args: {
  combo: ComboResult;
  paper: PaperKey;
  sides: Sides;
  /** "max colors" across batched jobs, e.g. "4/0" if anyone needs 4-color */
  sharedColors: Colors;
  rates: Rates;
}): { total: number; paperCost: number; plateCost: number; impressionCost: number; cuttingCost: number; plates: number; sheets: number } {
  const { combo, paper, sides, sharedColors, rates } = args;
  const sheetsToRun = combo.totalSheets;
  const wastage = rates.makereadyWastage + Math.ceil(sheetsToRun * rates.runWastagePct);
  const totalSheets = sheetsToRun + wastage;

  const plates = colorsCount(sharedColors, sides).total;
  const plateCost = plates * rates.plate.large; // 23×36 big plates
  const paperCost = totalSheets * getPaperPrice(rates, paper, 23, 36);
  const impressions = sides === "both" ? totalSheets * 2 : totalSheets;
  const impressionCost = (impressions / 1000) * rates.impression.big;
  const cuttingCost = Math.ceil(totalSheets / 100) * rates.cutting;

  return {
    total: paperCost + plateCost + impressionCost + cuttingCost,
    paperCost,
    plateCost,
    impressionCost,
    cuttingCost,
    plates,
    sheets: totalSheets,
  };
}
