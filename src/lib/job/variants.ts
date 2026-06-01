// Stage 4 + 7 — layout variant builder (optional ৳ cost).
// Tries several reorder + rotation strategies, dedupes by layout signature,
// and returns the current layout + up to N best alternatives. When rates +
// paperKey supplied, also computes per-variant grand-total cost.

import { calcCombo, type ComboJob, type ComboResult } from "@/lib/combo";
import { calcJobCost, type JobFinishingMap } from "@/lib/job/cost";
import type { FinishingRate } from "@/lib/job/finishing";
import type { Rates, PaperKey } from "@/lib/brain/rates";

export type JobVariant = {
  id: string;
  label: string;
  labelBn: string;
  jobs: ComboJob[];
  result: ComboResult;
  ups: number;
  sheets: number;
  utilizationPct: number;
  isCurrent: boolean;
  isBest: boolean;            // fewest sheets (layout winner)
  isCheapest: boolean;        // lowest ৳ (cost winner; may differ from isBest)
  cost?: number;              // grand-total ৳ with markup (only when rates/paper provided)
  costPerPiece?: number;
  hint?: { en: string; bn: string };
};

type Strategy = {
  id: string;
  label: string;
  labelBn: string;
  reorder: (jobs: ComboJob[]) => ComboJob[];
  rotateOverride?: boolean;
  /** Only relevant in single-job mode (1 job). */
  singleOnly?: boolean;
  /** Only relevant in multi-job mode (>1 job). */
  multiOnly?: boolean;
};

const STRATEGIES: Strategy[] = [
  { id: "as-is", label: "As-is", labelBn: "যেমন আছে", reorder: (j) => j },
  {
    id: "rotated",
    label: "Rotated",
    labelBn: "ঘুরিয়ে",
    reorder: (j) => j,
    rotateOverride: true,
    singleOnly: true,
  },
  {
    id: "no-rotate",
    label: "No rotation",
    labelBn: "না ঘুরিয়ে",
    reorder: (j) => j,
    rotateOverride: false,
    singleOnly: true,
  },
  {
    id: "two-up",
    label: "Two-up swap",
    labelBn: "দুই-আপ",
    // Force-flip orientation of the single piece (swap W/H) to test alternative two-up.
    reorder: (j) =>
      j.map((piece) => ({ ...piece, pieceW: piece.pieceH, pieceH: piece.pieceW })),
    singleOnly: true,
  },
  {
    id: "area-desc",
    label: "Largest first",
    labelBn: "বড় সাইজ আগে",
    reorder: (j) => [...j].sort((a, b) => b.pieceW * b.pieceH - a.pieceW * a.pieceH),
    multiOnly: true,
  },
  {
    id: "qty-desc",
    label: "Highest qty first",
    labelBn: "বেশি পরিমাণ আগে",
    reorder: (j) => [...j].sort((a, b) => b.qty - a.qty),
    multiOnly: true,
  },
  {
    id: "long-edge-desc",
    label: "Long edge first",
    labelBn: "লম্বা সাইজ আগে",
    reorder: (j) =>
      [...j].sort(
        (a, b) => Math.max(b.pieceW, b.pieceH) - Math.max(a.pieceW, a.pieceH),
      ),
    multiOnly: true,
  },
  {
    id: "mixed-rotate",
    label: "Mixed rotation",
    labelBn: "মিশ্র ঘূর্ণন",
    reorder: (j) => [...j].sort((a, b) => b.pieceW * b.pieceH - a.pieceW * a.pieceH),
    rotateOverride: true,
    multiOnly: true,
  },
];

function sigOf(result: ComboResult): string {
  const ups = result.perJob
    .map((p) => `${p.job.id}:${p.upsPerSheet}:${p.rotated ? 1 : 0}`)
    .sort()
    .join(",");
  return `${result.totalSheets}|${result.utilizationPct.toFixed(1)}|${ups}`;
}

export function buildVariants(args: {
  jobs: ComboJob[];
  sheetW: number;
  sheetH: number;
  sheetId: string;
  sheetLabel?: string;
  gripper: number;
  kerf?: number;
  max?: number;
  // Stage 7 — optional cost computation
  rates?: Rates;
  paperKey?: PaperKey;
  markupPct?: number;
  platesPerJob?: number;
  // Stage 8 — optional finishing in cost computation
  finishings?: JobFinishingMap;
  finishingRates?: FinishingRate[];
}): JobVariant[] {
  const { jobs, sheetW, sheetH, sheetId, gripper } = args;
  if (jobs.length === 0) return [];

  const isSingle = jobs.length === 1;
  const max = args.max ?? 4;
  const sheetLabel = args.sheetLabel ?? sheetId;
  const canCost = !!(args.rates && args.paperKey);

  const seen = new Map<string, JobVariant>();
  let currentKey: string | null = null;
  let asIsSheets = Infinity;
  let asIsUtil = 0;
  let asIsCost = Infinity;

  for (const s of STRATEGIES) {
    if (isSingle && s.multiOnly) continue;
    if (!isSingle && s.singleOnly) continue;

    const ordered = s.reorder(jobs).map((j) =>
      s.rotateOverride !== undefined ? { ...j, rotate: s.rotateOverride } : j,
    );

    let result: ComboResult;
    try {
      result = calcCombo({
        sheetW,
        sheetH,
        gripper,
        kerf: args.kerf ?? 0,
        jobs: ordered,
        stocks: [{ id: sheetId, w: sheetW, h: sheetH, label: sheetLabel }],
      });
    } catch {
      continue;
    }
    if (result.unfitted.length > 0 || result.totalSheets <= 0) continue;

    const key = sigOf(result);

    // Cost (optional)
    let cost: number | undefined;
    let costPerPiece: number | undefined;
    if (canCost) {
      try {
        const c = calcJobCost({
          result,
          paperKey: args.paperKey!,
          rates: args.rates!,
          markupPct: args.markupPct ?? 0,
          platesPerJob: args.platesPerJob,
          finishings: args.finishings,
          finishingRates: args.finishingRates,
        });
        cost = c.totals.grandTotal;
        const totalQty = ordered.reduce((sum, j) => sum + (j.qty || 0), 0);
        costPerPiece = totalQty > 0 ? cost / totalQty : undefined;
      } catch {
        cost = undefined;
      }
    }

    if (s.id === "as-is") {
      currentKey = key;
      asIsSheets = result.totalSheets;
      asIsUtil = result.utilizationPct;
      if (cost !== undefined) asIsCost = cost;
    }
    if (seen.has(key)) continue;

    const ups = result.perJob.reduce((sum, p) => sum + p.upsPerSheet, 0);
    seen.set(key, {
      id: s.id,
      label: s.label,
      labelBn: s.labelBn,
      jobs: ordered,
      result,
      ups,
      sheets: result.totalSheets,
      utilizationPct: result.utilizationPct,
      isCurrent: false,
      isBest: false,
      isCheapest: false,
      cost,
      costPerPiece,
    });
  }

  const all = Array.from(seen.values());
  if (currentKey) {
    const cur = all.find((v) => sigOf(v.result) === currentKey);
    if (cur) cur.isCurrent = true;
  }

  // Hint annotations (vs as-is baseline) — cost-hint takes priority when available.
  for (const v of all) {
    if (v.isCurrent) continue;
    const sheetsSaved = asIsSheets - v.sheets;
    const utilGain = v.utilizationPct - asIsUtil;
    const costSaved =
      v.cost !== undefined && asIsCost !== Infinity ? asIsCost - v.cost : 0;
    const costSavedPct = asIsCost > 0 ? (costSaved / asIsCost) * 100 : 0;

    if (costSaved > 0 && costSavedPct >= 5) {
      const amt = Math.round(costSaved).toLocaleString("en-US");
      v.hint = {
        en: `Saves ৳${amt} (${costSavedPct.toFixed(0)}%)`,
        bn: `৳${amt} কম (${costSavedPct.toFixed(0)}%)`,
      };
    } else if (v.id === "rotated" && sheetsSaved >= 1) {
      v.hint = {
        en: `Rotating saves ${sheetsSaved} sheet${sheetsSaved > 1 ? "s" : ""}`,
        bn: `ঘুরালে ${sheetsSaved} শিট কম`,
      };
    } else if (v.id === "area-desc" && utilGain >= 3) {
      v.hint = {
        en: `Largest-first packs tighter (+${utilGain.toFixed(0)}%)`,
        bn: `বড় আগে দিলে ভালো বসে (+${utilGain.toFixed(0)}%)`,
      };
    } else if (sheetsSaved >= 1) {
      v.hint = {
        en: `Saves ${sheetsSaved} sheet${sheetsSaved > 1 ? "s" : ""}`,
        bn: `${sheetsSaved} শিট কম`,
      };
    } else if (utilGain >= 3) {
      v.hint = {
        en: `+${utilGain.toFixed(0)}% utilization`,
        bn: `+${utilGain.toFixed(0)}% ভালো ব্যবহার`,
      };
    }
  }

  // Rank: current always kept first; alternatives by sheets asc → util desc.
  const current = all.filter((v) => v.isCurrent);
  const alts = all
    .filter((v) => !v.isCurrent)
    .sort((a, b) => {
      if (a.sheets !== b.sheets) return a.sheets - b.sheets;
      return b.utilizationPct - a.utilizationPct;
    })
    .slice(0, Math.max(0, max - current.length));

  const out = [...current, ...alts];

  // Best = lowest sheets, then highest util (among displayed)
  let best: JobVariant | null = null;
  for (const v of out) {
    if (!best) { best = v; continue; }
    if (v.sheets < best.sheets) best = v;
    else if (v.sheets === best.sheets && v.utilizationPct > best.utilizationPct) best = v;
  }
  if (best && out.length > 1) best.isBest = true;

  // Cheapest = lowest cost (when defined). May coincide with best.
  if (canCost && out.length > 1) {
    let cheapest: JobVariant | null = null;
    for (const v of out) {
      if (v.cost === undefined) continue;
      if (!cheapest || v.cost < cheapest.cost!) cheapest = v;
    }
    if (cheapest) cheapest.isCheapest = true;
  }

  return out;
}
