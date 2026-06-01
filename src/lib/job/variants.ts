// Stage 4 + 7 — layout variant builder (optional ৳ cost).
// Tries several reorder + rotation strategies, dedupes by layout signature,
// and returns the current layout + up to N best alternatives. When rates +
// paperKey supplied, also computes per-variant grand-total cost.

import { calcCombo, type ComboJob, type ComboResult } from "@/lib/combo";
import { calcJobCost } from "@/lib/job/cost";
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
}): JobVariant[] {
  const { jobs, sheetW, sheetH, sheetId, gripper } = args;
  if (jobs.length === 0) return [];

  const isSingle = jobs.length === 1;
  const max = args.max ?? 4;
  const sheetLabel = args.sheetLabel ?? sheetId;

  const seen = new Map<string, JobVariant>();
  let currentKey: string | null = null;
  let asIsSheets = Infinity;
  let asIsUtil = 0;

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
    if (s.id === "as-is") {
      currentKey = key;
      asIsSheets = result.totalSheets;
      asIsUtil = result.utilizationPct;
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
    });
  }

  let all = Array.from(seen.values());
  if (currentKey) {
    const cur = all.find((v) => sigOf(v.result) === currentKey);
    if (cur) cur.isCurrent = true;
  }

  // Hint annotations (vs as-is baseline)
  for (const v of all) {
    if (v.isCurrent) continue;
    const sheetsSaved = asIsSheets - v.sheets;
    const utilGain = v.utilizationPct - asIsUtil;
    if (v.id === "rotated" && sheetsSaved >= 1) {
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

  return out;
}
