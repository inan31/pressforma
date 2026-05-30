// Smart Job Planner — unified engine.
// Wraps Brain (single-job scenarios) + Combo (batch nesting) into one result.

import type { PlanJob } from "./types";
import type { Rates } from "@/lib/brain/rates";
import {
  generateScenarios,
  findCheapest,
  SHEETS,
  type BrainJob,
  type Scenario,
  type Colors,
} from "@/lib/brain/scenarios";
import { calcCombo, JOB_COLORS, type ComboJob } from "@/lib/combo";
import { buildInstruction, type InstructionStep } from "./instruction";
import { costCombo } from "./costCombo";
import { calcFinishingCost, type FinishingCost } from "./finishing";

// ───── types ───────────────────────────────────────────────────────────────

export type Recommendation = {
  scenarioId: string;
  title: string;
  strategy: string;
  totalCost: number;
  perPiece: number;
  fullSheetsNeeded: number;
  plates: number;
  ups: number;
  sheetLabel: string;
  workAndTurn: boolean;
  instruction: InstructionStep[];
  printCost: number;       // cost before finishing
  finishing: FinishingCost; // Phase 5
};

export type AlternativeOption = {
  scenarioId: string;
  title: string;
  totalCost: number;
  diffFromBest: number;
  oneLinerBn: string;
  oneLinerEn: string;
};

export type BatchOpportunity = {
  partnerJobIds: string[];
  partnerNames: string[];
  separateTotal: number;
  comboTotal: number;
  savings: number;
  comboSheets: number;
  warnings: string[];
};

export type PlanResult = {
  job: PlanJob;
  recommended: Recommendation | null;
  alternatives: AlternativeOption[];
  batchOpportunities: BatchOpportunity[];
  warnings: string[];
};

// ───── helpers ─────────────────────────────────────────────────────────────

function toBrainJob(j: PlanJob): BrainJob {
  return {
    id: j.id,
    name: j.name,
    pieceW: j.pieceW,
    pieceH: j.pieceH,
    qty: j.qty,
    bleed: j.bleed,
    paper: j.paper,
    colors: j.colors,
    sides: j.sides,
    rotate: j.rotate,
  };
}

function toComboJob(j: PlanJob, color: string): ComboJob {
  return {
    id: j.id,
    name: j.name,
    pieceW: j.pieceW,
    pieceH: j.pieceH,
    qty: j.qty,
    bleed: j.bleed,
    rotate: j.rotate,
    grain: "free",
    color,
  };
}

function isCompatible(a: PlanJob, b: PlanJob): boolean {
  if (a.id === b.id) return false;
  if (a.paper !== b.paper) return false;
  if (a.sides !== b.sides) return false;
  if (Math.abs(a.bleed - b.bleed) > 1) return false;
  return true;
}

/** Max colors across a set ("4/0" wins over "1/0"). */
function maxColors(jobs: PlanJob[]): Colors {
  const rank: Colors[] = ["1/0", "2/0", "1/1", "2/2", "4/0", "4/4"];
  let best: Colors = jobs[0].colors;
  let bestIdx = rank.indexOf(best);
  for (const j of jobs) {
    const idx = rank.indexOf(j.colors);
    if (idx > bestIdx) {
      best = j.colors;
      bestIdx = idx;
    }
  }
  return best;
}

function oneLiner(s: Scenario, bestTotal: number, lang: "bn" | "en"): string {
  const diff = Math.round(s.cost.total - bestTotal);
  const diffLabel = diff > 0 ? `+৳${diff}` : `${diff}`;
  if (lang === "bn") return `${s.title} — ${diffLabel}`;
  return `${s.title} — ${diffLabel}`;
}

// ───── main ────────────────────────────────────────────────────────────────

export function planJob(job: PlanJob, inbox: PlanJob[], rates: Rates): PlanResult {
  const warnings: string[] = [];
  const brainJob = toBrainJob(job);
  const scenarios = generateScenarios(brainJob, rates);
  const cheapest = findCheapest(scenarios);

  // ── Recommendation
  let recommended: Recommendation | null = null;
  if (cheapest) {
    const finishing = calcFinishingCost({
      finishing: job.finishing,
      qty: job.qty,
      sheetsToRun: cheapest.cost.fullSheetsNeeded,
      rates,
    });
    const printCost = cheapest.cost.total;
    const totalCost = printCost + finishing.total;
    const instruction = buildInstruction(cheapest, job);
    for (const l of finishing.lines) {
      instruction.push({ kind: "finish", bn: l.bn, en: l.en, costDelta: l.cost });
    }
    recommended = {
      scenarioId: cheapest.id,
      title: cheapest.title,
      strategy: cheapest.strategy,
      totalCost,
      perPiece: totalCost / Math.max(1, job.qty),
      fullSheetsNeeded: cheapest.cost.fullSheetsNeeded,
      plates: cheapest.cost.plates,
      ups: cheapest.ups,
      sheetLabel: cheapest.sheet.label,
      workAndTurn: cheapest.workAndTurn,
      instruction,
      printCost,
      finishing,
    };
  } else {
    warnings.push("এই সাইজ কোনো standard sheet-এ fit করছে না।");
  }

  // ── Alternatives (top 3, excluding recommended, only feasible & strictly costlier).
  // Apply finishing per-scenario so diff-from-best stays apples-to-apples.
  const bestTotal = recommended?.totalCost ?? 0;
  const alternatives: AlternativeOption[] = scenarios
    .filter((s) => s.feasible && s.id !== cheapest?.id)
    .map((s) => {
      const fin = calcFinishingCost({
        finishing: job.finishing,
        qty: job.qty,
        sheetsToRun: s.cost.fullSheetsNeeded,
        rates,
      });
      return { s, total: s.cost.total + fin.total };
    })
    .sort((a, b) => a.total - b.total)
    .slice(0, 3)
    .map(({ s, total }) => {
      const diff = Math.round(total - bestTotal);
      const diffLabel = diff > 0 ? `+৳${diff}` : `${diff}`;
      return {
        scenarioId: s.id,
        title: s.title,
        totalCost: total,
        diffFromBest: total - bestTotal,
        oneLinerBn: `${s.title} — ${diffLabel}`,
        oneLinerEn: `${s.title} — ${diffLabel}`,
      };
    });

  // ── Batch opportunities
  const batchOpportunities = findBatchOpportunities(job, inbox, rates, cheapest);

  return { job, recommended, alternatives, batchOpportunities, warnings };
}

// ───── batch search ────────────────────────────────────────────────────────

function findBatchOpportunities(
  job: PlanJob,
  inbox: PlanJob[],
  rates: Rates,
  selfCheapest: Scenario | null
): BatchOpportunity[] {
  if (!selfCheapest) return [];
  const partners = inbox.filter((p) => isCompatible(job, p));
  if (partners.length === 0) return [];

  // Rank partners: same-colors first (best plate sharing), then by closer size
  partners.sort((a, b) => {
    const aSame = a.colors === job.colors ? 0 : 1;
    const bSame = b.colors === job.colors ? 0 : 1;
    if (aSame !== bSame) return aSame - bSame;
    return Math.abs(a.pieceW * a.pieceH - job.pieceW * job.pieceH) -
           Math.abs(b.pieceW * b.pieceH - job.pieceW * job.pieceH);
  });
  const top = partners.slice(0, 6);

  // Build candidate subsets (bounded)
  const sameColorSet = top.filter((p) => p.colors === job.colors);
  const subsets: PlanJob[][] = [];
  if (top[0]) subsets.push([job, top[0]]);
  if (top[1]) subsets.push([job, top[0], top[1]]);
  if (top[2]) subsets.push([job, top[0], top[1], top[2]]);
  if (top[1]) subsets.push([job, top[1]]);
  if (top[2]) subsets.push([job, top[2]]);
  if (sameColorSet.length >= 1) subsets.push([job, ...sameColorSet.slice(0, 3)]);
  if (top.length >= 2) subsets.push([job, ...top.slice(0, 4)]);

  const fullSheet = SHEETS[0]; // 23×36
  const seen = new Set<string>();
  const ops: BatchOpportunity[] = [];

  // Precompute "separate" costs once per job id
  const separateCache = new Map<string, number>();
  const sepCost = (j: PlanJob): number => {
    if (separateCache.has(j.id)) return separateCache.get(j.id)!;
    const c = findCheapest(generateScenarios(toBrainJob(j), rates));
    const v = c?.cost.total ?? 0;
    separateCache.set(j.id, v);
    return v;
  };

  for (const subset of subsets) {
    const ids = subset.map((s) => s.id).sort().join("|");
    if (seen.has(ids)) continue;
    seen.add(ids);

    const combo = calcCombo({
      sheetW: fullSheet.wMm,
      sheetH: fullSheet.hMm,
      gripper: 10,
      kerf: 0,
      jobs: subset.map((s, i) => toComboJob(s, JOB_COLORS[i % JOB_COLORS.length])),
    });

    if (!combo.fitsAll || combo.totalSheets <= 0) continue;

    const sharedColors = maxColors(subset);
    const cc = costCombo({
      combo,
      paper: job.paper,
      sides: job.sides,
      sharedColors,
      rates,
    });

    const separateTotal = subset.reduce((s, j) => s + sepCost(j), 0);
    const savings = separateTotal - cc.total;
    if (savings < 50) continue;

    ops.push({
      partnerJobIds: subset.filter((s) => s.id !== job.id).map((s) => s.id),
      partnerNames: subset.filter((s) => s.id !== job.id).map((s) => s.name),
      separateTotal,
      comboTotal: cc.total,
      savings,
      comboSheets: combo.totalSheets,
      warnings: combo.warnings,
    });
  }

  ops.sort((a, b) => b.savings - a.savings);
  return ops.slice(0, 3);
}
