// Deterministic sheet & press machine fit recommendations using PressForma's real press engine.
import { splitOptions, type SplitOption } from "@/lib/press/engine";
import { loadMachines, type Machine } from "@/lib/magazine/machines";
import { loadPapers, paperSheetPrice, type PaperPreset } from "@/lib/settings/presets";
import { loadPressExtras } from "@/lib/settings/pressExtras";
import type { DielineResult } from "./dielines";

export type SheetFitRow = {
  id: string;
  sheetName: string;
  sheetW: number;
  sheetH: number;
  sheetPrice: string;
  fromShop: boolean;
  machine: Machine;
  option: SplitOption;
  pressPiecesNeeded: number;
  fullSheetsNeeded: number;
};

const FALLBACK_SHEETS: PaperPreset[] = [
  { id: "ref-23x36", name: "Standard 23×36 in", w: 23, h: 36, price: "" },
  { id: "ref-20x30", name: "Standard 20×30 in", w: 20, h: 30, price: "" },
  { id: "ref-22x28", name: "Standard 22×28 in", w: 22, h: 28, price: "" },
  { id: "ref-25x36", name: "Standard 25×36 in", w: 25, h: 36, price: "" },
  { id: "ref-18x23", name: "Standard 18×23 in", w: 18, h: 23, price: "" },
  { id: "ref-28x44", name: "Large Board 28×44 in", w: 28, h: 44, price: "" },
];

function numOr(s: string | undefined, fallback: number): number {
  const v = parseFloat(String(s ?? ""));
  return Number.isFinite(v) && v >= 0 ? v : fallback;
}

/** Rank shop papers × enabled shop machines using PressForma's exact splitOptions engine. */
export function recommendSheets(dieline: DielineResult, qty: number | null): SheetFitRow[] {
  const shopPapers = loadPapers().filter((p) => p.w > 0 && p.h > 0);
  const papers = shopPapers.length > 0 ? shopPapers : FALLBACK_SHEETS;
  const fromShop = shopPapers.length > 0;

  const allMachines = loadMachines();
  const machines = allMachines.filter((m) => m.enabled && m.w > 0 && m.h > 0);
  const activeMachines = machines.length > 0 ? machines : allMachines.slice(0, 3);

  const extras = loadPressExtras();
  const gripper = numOr(extras.gripper, 0.5);
  const margin = numOr(extras.margin, 0.125);
  const gap = numOr(extras.gap, 0.125);
  const spare = numOr(extras.spare, 0);

  const totalPieces = Math.max(1, (qty ?? 1000) * dieline.partsPerProduct);
  const bestBySheet = new Map<string, SheetFitRow>();

  for (const paper of papers) {
    for (const machine of activeMachines) {
      const opts = splitOptions({
        sheetW: paper.w,
        sheetH: paper.h,
        machineW: machine.w,
        machineH: machine.h,
        minPieceW: machine.minW,
        minPieceH: machine.minH,
        prodW: dieline.flatW,
        prodH: dieline.flatH,
        gripper,
        margin,
        gap,
      }).filter((o) => o.fitsMachine && o.upsPerSheet > 0);

      if (!opts.length) continue;
      // Pick highest ups per full sheet, then lowest waste %
      opts.sort((a, b) => b.upsPerSheet - a.upsPerSheet || a.wastePct - b.wastePct);
      const best = opts[0];
      const fullSheetsNeeded = Math.ceil(totalPieces / best.upsPerSheet) + spare;
      const pressPiecesNeeded = fullSheetsNeeded * best.parts;

      const row: SheetFitRow = {
        id: `${paper.id}-${machine.id}`,
        sheetName: paper.name || `${paper.w}×${paper.h} in`,
        sheetW: paper.w,
        sheetH: paper.h,
        sheetPrice: fromShop ? paperSheetPrice(paper) : "",
        fromShop,
        machine,
        option: best,
        pressPiecesNeeded,
        fullSheetsNeeded,
      };

      const prev = bestBySheet.get(paper.id);
      if (!prev || row.option.wastePct < prev.option.wastePct || (row.option.wastePct === prev.option.wastePct && row.option.upsPerSheet > prev.option.upsPerSheet)) {
        bestBySheet.set(paper.id, row);
      }
    }
  }

  return [...bestBySheet.values()]
    .sort((a, b) => a.option.wastePct - b.option.wastePct || b.option.upsPerSheet - a.option.upsPerSheet)
    .slice(0, 6);
}