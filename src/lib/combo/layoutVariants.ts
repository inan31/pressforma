// Layout variants — same jobs, same paper, different ordering / rotation strategies.
// Helps a press designer compare several real arrangements with one glance.

import { calcCombo, type ComboJob, type ComboResult } from "./index";
import { compareCost } from "./suggest";
import type { Rates, PaperKey } from "@/lib/brain/rates";

export type LayoutVariant = {
  id: string;
  label: string;
  labelBn: string;
  jobs: ComboJob[]; // ordered jobs that produced this layout
  result: ComboResult;
  cost: number;
  key: string;
  isCurrent: boolean;
};

function sigOf(result: ComboResult): string {
  const ups = result.perJob
    .map((p) => `${p.job.id}:${p.upsPerSheet}:${p.rotated ? 1 : 0}`)
    .sort()
    .join(",");
  return `${result.totalSheets}|${result.utilizationPct.toFixed(1)}|${ups}`;
}

type Strategy = {
  id: string;
  label: string;
  labelBn: string;
  reorder: (jobs: ComboJob[]) => ComboJob[];
  rotateOverride?: boolean;
};

const strategies: Strategy[] = [
  {
    id: "as-is",
    label: "As entered",
    labelBn: "যেমন আছে",
    reorder: (j) => j,
  },
  {
    id: "area-desc",
    label: "Largest area first",
    labelBn: "বড় সাইজ আগে",
    reorder: (j) => [...j].sort((a, b) => b.pieceW * b.pieceH - a.pieceW * a.pieceH),
  },
  {
    id: "area-asc",
    label: "Smallest first",
    labelBn: "ছোট সাইজ আগে",
    reorder: (j) => [...j].sort((a, b) => a.pieceW * a.pieceH - b.pieceW * b.pieceH),
  },
  {
    id: "qty-desc",
    label: "Highest qty first",
    labelBn: "বেশি পরিমাণ আগে",
    reorder: (j) => [...j].sort((a, b) => b.qty - a.qty),
  },
  {
    id: "long-edge-desc",
    label: "Long edge first",
    labelBn: "লম্বা সাইজ আগে",
    reorder: (j) =>
      [...j].sort(
        (a, b) => Math.max(b.pieceW, b.pieceH) - Math.max(a.pieceW, a.pieceH)
      ),
  },
  {
    id: "force-rotate",
    label: "Rotation on",
    labelBn: "ঘুরিয়ে বসানো",
    reorder: (j) => j,
    rotateOverride: true,
  },
  {
    id: "no-rotate",
    label: "No rotation",
    labelBn: "না ঘুরিয়ে",
    reorder: (j) => j,
    rotateOverride: false,
  },
];

export function buildLayoutVariants(args: {
  jobs: ComboJob[];
  sheetW: number;
  sheetH: number;
  sheetId: string;
  sheetLabel: string;
  gripper: number;
  rates: Rates;
  paperKey: PaperKey;
  maxVariants?: number;
}): LayoutVariant[] {
  const { jobs, sheetW, sheetH, sheetId, sheetLabel, gripper, rates, paperKey } = args;
  if (jobs.length === 0) return [];

  const maxVariants = args.maxVariants ?? 4;
  const seen = new Map<string, LayoutVariant>();
  let currentKey: string | null = null;

  for (let i = 0; i < strategies.length; i++) {
    const s = strategies[i];
    const ordered = s.reorder(jobs).map((j) =>
      s.rotateOverride !== undefined ? { ...j, rotate: s.rotateOverride } : j
    );
    let result: ComboResult;
    try {
      result = calcCombo({
        sheetW,
        sheetH,
        gripper,
        jobs: ordered,
        stocks: [{ id: sheetId, w: sheetW, h: sheetH, label: sheetLabel }],
      });
    } catch {
      continue;
    }
    if (result.unfitted.length > 0 || result.totalSheets <= 0) continue;

    const key = sigOf(result);
    if (s.id === "as-is") currentKey = key;
    if (seen.has(key)) continue;

    let cost = 0;
    try {
      const cmp = compareCost({
        jobs: ordered,
        comboResult: result,
        rates,
        paper: paperKey,
        platesPerJob: 4,
        gripper,
      });
      cost = cmp.combo.total;
    } catch {
      cost = 0;
    }

    seen.set(key, {
      id: s.id,
      label: s.label,
      labelBn: s.labelBn,
      jobs: ordered,
      result,
      cost,
      key,
      isCurrent: false,
    });
  }

  const all = Array.from(seen.values());
  if (currentKey) {
    const cur = all.find((v) => v.key === currentKey);
    if (cur) cur.isCurrent = true;
  }

  // Rank: prefer non-current, sheets asc → cost asc → util desc.
  const ranked = all
    .filter((v) => !v.isCurrent)
    .sort((a, b) => {
      if (a.result.totalSheets !== b.result.totalSheets)
        return a.result.totalSheets - b.result.totalSheets;
      if (a.cost !== b.cost) return a.cost - b.cost;
      return b.result.utilizationPct - a.result.utilizationPct;
    })
    .slice(0, maxVariants);

  return ranked;
}
