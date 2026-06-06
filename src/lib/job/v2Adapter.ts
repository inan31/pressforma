// Stage 3 — v2 settings adapter for /job.
// Pure helpers that turn AppSettingsV2 into the shapes /job consumes,
// and compute cost from v2 Machine/Paper/Board/Misc (no legacy `loadRates`).
//
// Returns a JobCostResult-shaped object so the existing CostPanel /
// StickyCostBar / PDF / WhatsApp pipeline keeps working unchanged.

import type { ComboResult } from "@/lib/combo";
import type { AppSettingsV2, Machine, PaperRow, BoardRow } from "@/lib/settings/v2/types";
import type { JobCostResult, PerJobCost, JobFinishingMap } from "@/lib/job/cost";
import {
  calcFinishingCost,
  type FinishingRate,
  type FinishingType,
} from "@/lib/job/finishing";
import type { PerProductMeta } from "@/components/tray/PerProductColorPicker";

// ─── stock options ─────────────────────────────────────────────────────

export type StockKind = "paper" | "board";

export type StockOption = {
  id: string;
  kind: StockKind;
  nameBn: string;
  nameEn: string;
  gsm: number;
  /** Sheet size (inches) used for layout. Papers default to 23×36; user
   *  may override per-session via custom sheet. Boards carry explicit size. */
  wIn: number;
  hIn: number;
  /** ৳ per single sheet at the listed size. */
  pricePerSheet: number;
  /** Human label for dropdown (kind + name + gsm + size). */
  label: string;
};

const DEFAULT_PAPER_W = 23;
const DEFAULT_PAPER_H = 36;
const SHEETS_PER_RIM = 500;

export function paperOptionsFromV2(papers: PaperRow[], bn: boolean): StockOption[] {
  return papers.map((p) => {
    const pricePerSheet = p.pricePerRim / SHEETS_PER_RIM * (DEFAULT_PAPER_W * DEFAULT_PAPER_H) / (23 * 36);
    const name = bn ? p.nameBn : p.nameEn;
    return {
      id: `paper:${p.id}`,
      kind: "paper" as const,
      nameBn: p.nameBn,
      nameEn: p.nameEn,
      gsm: p.gsm,
      wIn: DEFAULT_PAPER_W,
      hIn: DEFAULT_PAPER_H,
      pricePerSheet,
      label: `${name} ${p.gsm}gsm — ${DEFAULT_PAPER_W}×${DEFAULT_PAPER_H}″`,
    };
  });
}

export function boardOptionsFromV2(boards: BoardRow[], bn: boolean): StockOption[] {
  return boards.map((b) => {
    const name = bn ? b.nameBn : b.nameEn;
    return {
      id: `board:${b.id}`,
      kind: "board" as const,
      nameBn: b.nameBn,
      nameEn: b.nameEn,
      gsm: b.gsm,
      wIn: b.wIn,
      hIn: b.hIn,
      pricePerSheet: b.pricePerSheet,
      label: `${name} ${b.gsm}gsm — ${b.wIn}×${b.hIn}″`,
    };
  });
}

export function stockOptionsFromV2(s: AppSettingsV2, bn: boolean): StockOption[] {
  return [...paperOptionsFromV2(s.papers, bn), ...boardOptionsFromV2(s.boards, bn)];
}

/** Override a paper/board stock's sheet size for the current session. */
export function withCustomSheet(s: StockOption, wIn: number, hIn: number, label?: string): StockOption {
  // pricePerSheet scales with area for papers (rim ≈ 23×36 reference).
  const ratio = (wIn * hIn) / (s.wIn * s.hIn);
  const scaledPrice = s.kind === "paper" ? s.pricePerSheet * ratio : s.pricePerSheet;
  return {
    ...s,
    wIn,
    hIn,
    pricePerSheet: scaledPrice,
    label: label || `${s.nameEn} — ${wIn}×${hIn}″ (custom)`,
  };
}

// ─── machine pick ──────────────────────────────────────────────────────

export type MachineCandidate = {
  machine: Machine;
  fits: boolean;
  recommended: boolean;
};

function sheetFits(m: Machine, wIn: number, hIn: number): boolean {
  return (
    (wIn <= m.maxWIn && hIn <= m.maxHIn) ||
    (hIn <= m.maxWIn && wIn <= m.maxHIn)
  );
}

export function pickMachineForSheet(
  machines: readonly Machine[],
  wIn: number,
  hIn: number,
): { picked: Machine | null; candidates: MachineCandidate[] } {
  const fitting = machines.filter((m) => sheetFits(m, wIn, hIn));
  const picked =
    fitting.length === 0
      ? null
      : fitting.slice().sort((a, b) => a.maxWIn * a.maxHIn - b.maxWIn * b.maxHIn)[0];
  const candidates: MachineCandidate[] = machines.map((m) => ({
    machine: m,
    fits: sheetFits(m, wIn, hIn),
    recommended: picked?.id === m.id,
  }));
  return { picked, candidates };
}

// ─── colors → plates ───────────────────────────────────────────────────

export type ColorsString = PerProductMeta["colors"]; // "1/0" | "4/0" | "4/4"
export type SidesString = PerProductMeta["sides"];   // "single" | "both"

export function platesFromColors(colors: ColorsString): { front: number; back: number; total: number } {
  const [a, b] = colors.split("/").map((n) => parseInt(n, 10) || 0);
  return { front: a, back: b, total: a + b };
}

// ─── v2 cost engine ────────────────────────────────────────────────────

export type JobMetaForCost = {
  jobId: string;
  meta?: PerProductMeta;
  finishings?: FinishingType[];
};

export type V2CostInput = {
  result: ComboResult;
  stock: StockOption;
  machine: Machine;
  settings: AppSettingsV2;
  jobsMeta: JobMetaForCost[];        // one entry per result.perJob job
  /** Profit % override (slider) — defaults to misc.defaultProfitPct */
  profitPct: number;
  /** VAT applied silently on top of profit. */
  vatPct?: number;
  /** Other finishings (spot_uv, foil, …) catalog. Lamination handled separately. */
  finishingRates?: FinishingRate[];
};

const LAM_TYPES: FinishingType[] = ["lamination_matte", "lamination_gloss"];

export function costFromV2(input: V2CostInput): JobCostResult {
  const { result, stock, machine, settings, jobsMeta, profitPct } = input;
  const vatPct = input.vatPct ?? settings.misc.defaultVatPct ?? 0;
  const finishingRates = input.finishingRates ?? [];
  const misc = settings.misc;

  // ── sheet counts (with wastage)
  const baseSheets = Math.max(0, result.totalSheets);
  const wastage = misc.makereadyWastage + Math.ceil(baseSheets * misc.runWastagePct);
  const totalSheetsWithWaste = baseSheets + wastage;

  // ── paper
  const totalPaper = totalSheetsWithWaste * stock.pricePerSheet;

  // ── per-job colors / sides
  const jobs = result.perJob;
  const metaById = new Map(jobsMeta.map((m) => [m.jobId, m]));
  const jobColorTotals = jobs.map((j) => {
    const m = metaById.get(j.job.id);
    return platesFromColors(m?.meta?.colors ?? "4/4").total;
  });
  const jobSidesBoth = jobs.map((j) => {
    const m = metaById.get(j.job.id);
    return (m?.meta?.sides ?? "both") === "both";
  });
  // Plates: in combo all jobs share the same press run, so plate count =
  // max plates needed across batched jobs.  Single job → its own plates.
  const platesShared = jobColorTotals.length > 0 ? Math.max(...jobColorTotals) : 4;
  const totalPlate = platesShared * machine.platePrice;

  // Impression: sides counted per job, weighted by ups share.
  const sumUps = jobs.reduce((s, j) => s + j.upsPerSheet, 0) || 1;
  const sidesFactor =
    jobs.reduce((s, j, i) => s + (j.upsPerSheet * (jobSidesBoth[i] ? 2 : 1)) / sumUps, 0) || 1;
  const impressions = totalSheetsWithWaste * sidesFactor;
  const impressionRaw = (impressions / 1000) * machine.per1000Impression;
  const totalImpression = Math.max(impressionRaw, machine.minRunCharge);

  // Cutting (rough): 1 cut per 100 sheets, minimum 1 cut.
  const cuts = Math.max(1, Math.ceil(totalSheetsWithWaste / 100));
  const totalCutting = cuts * misc.cuttingPerCut;

  // ── per-job allocation
  const areaW = jobs.map((j) => j.job.pieceW * j.job.pieceH * j.upsPerSheet);
  const sumArea = areaW.reduce((a, b) => a + b, 0) || 1;

  const perJob: PerJobCost[] = jobs.map((j, i) => {
    const areaPct = areaW[i] / sumArea;
    const upsPct = j.upsPerSheet / sumUps;
    const platePct = 1 / jobs.length;
    const meta = metaById.get(j.job.id);

    const paperShare = totalPaper * areaPct;
    const plateShare = totalPlate * platePct;
    const impressionShare = (totalImpression + totalCutting) * upsPct;

    // Lamination: per-piece sqft × misc rate
    const sqftPerPiece = (j.job.pieceW * j.job.pieceH) / 144;
    const finBreakdown: Partial<Record<FinishingType, number>> = {};
    let finTotal = 0;
    const selected = meta?.finishings ?? [];
    for (const t of selected) {
      if (t === "lamination_matte") {
        const amt = j.job.qty * sqftPerPiece * misc.laminationMattePerSqft;
        finBreakdown[t] = amt; finTotal += amt;
      } else if (t === "lamination_gloss") {
        const amt = j.job.qty * sqftPerPiece * misc.laminationGlossPerSqft;
        finBreakdown[t] = amt; finTotal += amt;
      }
    }
    // Other finishings → reuse finishing.ts catalog
    const otherSelected = selected.filter((t) => !LAM_TYPES.includes(t));
    if (otherSelected.length > 0) {
      const c = calcFinishingCost({
        selected: otherSelected,
        rates: finishingRates,
        qty: j.job.qty,
        sheetShare: totalSheetsWithWaste * upsPct,
      });
      for (const [k, v] of Object.entries(c.breakdown)) {
        finBreakdown[k as FinishingType] = v as number;
      }
      finTotal += c.total;
    }

    const subtotal = paperShare + plateShare + impressionShare + finTotal;
    const withMarkup = subtotal * (1 + (profitPct + vatPct) / 100);
    const perPiece = j.job.qty > 0 ? withMarkup / j.job.qty : 0;

    return {
      jobId: j.job.id,
      name: j.job.name,
      color: j.job.color,
      qty: j.job.qty,
      upsPerSheet: j.upsPerSheet,
      paperShare,
      plateShare,
      impressionShare,
      finishingTotal: finTotal,
      finishingBreakdown: finBreakdown,
      subtotal,
      withMarkup,
      perPiece,
    };
  });

  const totalFinishing = perJob.reduce((s, p) => s + p.finishingTotal, 0) + (misc.carrying || 0);
  const subtotal = totalPaper + totalPlate + totalImpression + totalCutting + totalFinishing;
  const markupPctEffective = profitPct + vatPct;
  const grandTotal = subtotal * (1 + markupPctEffective / 100);
  const markupAmount = grandTotal - subtotal;

  return {
    perJob,
    totals: {
      paper: totalPaper,
      plate: totalPlate,
      impression: totalImpression + totalCutting,
      finishing: totalFinishing,
      subtotal,
      markupAmount,
      grandTotal,
    },
  };
}

// Convenience: build jobsMeta from a list of CJob-like objects (which carry
// meta + optional finishings inline).
export function jobsMetaFromCjobs(
  jobs: { id: string; meta?: PerProductMeta; finishings?: FinishingType[] }[],
): JobMetaForCost[] {
  return jobs.map((j) => ({ jobId: j.id, meta: j.meta, finishings: j.finishings }));
}

export function finishingsMapFromCjobs(
  jobs: { id: string; finishings?: FinishingType[] }[],
): JobFinishingMap {
  const m: JobFinishingMap = {};
  for (const j of jobs) if (j.finishings?.length) m[j.id] = j.finishings;
  return m;
}
