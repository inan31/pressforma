// Press Tray — "Won't fit" alternatives engine.
// Given current jobs + papers, produce real, actionable options the user can take
// instead of seeing a dead-end error. All pure functions, no AI.

import { calcCombo, type ComboJob } from "./index";
import { compareCost } from "./suggest";
import { getPaperPrice, type Rates, type PaperKey } from "@/lib/brain/rates";
import type { Paper } from "@/lib/tray/storage";

export type AltBiggerPaper = {
  kind: "bigger-paper";
  paperId: string;
  paperLabel: string;
  sheets: number;
  cost: number;
};

export type AltSplit = {
  kind: "split";
  fittingNames: string[];
  separateNames: string[];
  comboSheets: number;
  separateSheets: number;
  totalSheets: number;
  totalCost: number;
};

export type AltShrink = {
  kind: "shrink";
  jobId: string;
  jobName: string;
  oldW: number;
  oldH: number;
  newW: number;
  newH: number;
};

export type Alternative = AltBiggerPaper | AltSplit | AltShrink;

function upsAlone(sheetW: number, sheetH: number, gripper: number, j: ComboJob) {
  const w = j.pieceW + j.bleed * 2;
  const h = j.pieceH + j.bleed * 2;
  const usableH = Math.max(0, sheetH - gripper);
  const a = Math.floor(sheetW / w) * Math.floor(usableH / h);
  const b = j.rotate ? Math.floor(sheetW / h) * Math.floor(usableH / w) : 0;
  return Math.max(a, b);
}

export function buildAlternatives(args: {
  jobs: ComboJob[];
  currentPaperId: string;
  papers: Paper[];
  gripper: number;
  rates: Rates;
  paperKey: PaperKey;
}): Alternative[] {
  const { jobs, currentPaperId, papers, gripper, rates, paperKey } = args;
  const out: Alternative[] = [];
  if (jobs.length === 0) return out;

  // ---- 1. Try every OTHER paper; collect ones that fit everything ----
  for (const p of papers) {
    if (p.id === currentPaperId) continue;
    const res = calcCombo({
      sheetW: p.w,
      sheetH: p.h,
      gripper,
      jobs,
      stocks: [{ id: p.id, w: p.w, h: p.h, label: p.label }],
    });
    if (res.unfitted.length === 0 && res.totalSheets > 0) {
      const cmp = compareCost({
        jobs,
        comboResult: res,
        rates,
        paper: paperKey,
        platesPerJob: 4,
        gripper,
      });
      out.push({
        kind: "bigger-paper",
        paperId: p.id,
        paperLabel: p.label,
        sheets: res.totalSheets,
        cost: cmp.combo.total,
      });
    }
  }
  // sort cheapest first, keep top 2
  out.sort((a, b) => {
    if (a.kind !== "bigger-paper" || b.kind !== "bigger-paper") return 0;
    return a.cost - b.cost;
  });
  const bigger = out.filter((a) => a.kind === "bigger-paper").slice(0, 2);
  out.length = 0;
  out.push(...bigger);

  // ---- 2. Split: combo of fitting jobs + separate sheets for the rest ----
  const cur = papers.find((p) => p.id === currentPaperId);
  if (cur) {
    // Find which jobs fit alone on current paper, which don't.
    const fitting: ComboJob[] = [];
    const separate: ComboJob[] = [];
    for (const j of jobs) {
      if (upsAlone(cur.w, cur.h, gripper, j) > 0) fitting.push(j);
      else separate.push(j);
    }
    if (separate.length > 0 && fitting.length > 0) {
      const comboRes = calcCombo({
        sheetW: cur.w,
        sheetH: cur.h,
        gripper,
        jobs: fitting,
        stocks: [{ id: cur.id, w: cur.w, h: cur.h, label: cur.label }],
      });
      const comboSheets = comboRes.unfitted.length === 0 ? comboRes.totalSheets : 0;

      // For separates: need to find SOME paper they fit on
      let sepSheets = 0;
      let sepFound = true;
      const sepNames: string[] = [];
      for (const j of separate) {
        let found = 0;
        for (const p of papers) {
          const ups = upsAlone(p.w, p.h, gripper, j);
          if (ups > 0) {
            found = Math.ceil(j.qty / ups);
            break;
          }
        }
        if (found === 0) {
          sepFound = false;
          break;
        }
        sepSheets += found;
        sepNames.push(j.name);
      }
      if (sepFound && comboSheets > 0) {
        const totalSheets = comboSheets + sepSheets;
        const paperPrice = getPaperPrice(rates, paperKey, 23, 36);
        const platePrice = rates.plate.large;
        const impressionPer1000 = rates.impression.big;
        const platesTotal = 4 * (1 + separate.length); // combo + one per separate
        const cost =
          platesTotal * platePrice +
          totalSheets * paperPrice +
          (totalSheets / 1000) * impressionPer1000;
        out.push({
          kind: "split",
          fittingNames: fitting.map((j) => j.name),
          separateNames: sepNames,
          comboSheets,
          separateSheets: sepSheets,
          totalSheets,
          totalCost: cost,
        });
      }
    }
  }

  // ---- 3. Shrink suggestion: find max size that fits in current usable ----
  if (cur) {
    for (const j of jobs) {
      if (upsAlone(cur.w, cur.h, gripper, j) > 0) continue; // it fits already
      const usableW = cur.w;
      const usableH = Math.max(0, cur.h - gripper);
      // shrink piece (with bleed) so it fits at 1 ups
      const bleed2 = j.bleed * 2;
      const maxW = usableW - bleed2;
      const maxH = usableH - bleed2;
      // pick orientation that wastes the least
      const tryW = Math.min(j.pieceW, maxW);
      const tryH = Math.min(j.pieceH, maxH);
      if (tryW >= 1 && tryH >= 1 && (tryW < j.pieceW || tryH < j.pieceH)) {
        out.push({
          kind: "shrink",
          jobId: j.id,
          jobName: j.name,
          oldW: j.pieceW,
          oldH: j.pieceH,
          newW: Math.floor(tryW * 4) / 4, // round to 0.25"
          newH: Math.floor(tryH * 4) / 4,
        });
        break; // one suggestion is enough
      }
    }
  }

  return out;
}
