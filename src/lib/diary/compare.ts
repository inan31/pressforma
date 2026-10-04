// Diary / notebook machine comparison. Only CALLS existing engines:
// inner same-print leaves → Job print engine (computeSegment, work & turn);
// unique pages → Magazine forma costing (costLine). Nothing here changes either engine.
import { computeSegment, newSegment, type SegmentState } from "@/lib/press/segment";
import { costLine, roundPages, splitPages, type FormaLine, type MagInput } from "@/lib/magazine/forma";
import type { Machine } from "@/lib/magazine/machines";

export type DiaryInput = {
  pageW: number; pageH: number; copies: number;
  innerLeaves: number; uniquePages: number;
  innerFront: number; innerBack: number; uniFront: number; uniBack: number;
  sheetW: number; sheetH: number; sheetPrice: number;
};

export type InnerResult = { machine: Machine; seg: SegmentState; total: number; sheets: number; plates: number; perSheet: number } | null;
export type UniqueResult = { machine: Machine; lines: FormaLine[]; total: number; sheets: number; plates: number } | null;
export type MachineCard = { key: string; label: string; inner: InnerResult; unique: UniqueResult; total: number; ok: boolean; mixed?: boolean };

const r2 = (v: number) => Math.round(v * 100) / 100;
const n = (s: string) => { const v = parseFloat(s); return Number.isFinite(v) ? v : 0; };

/** Unique pages rounded up to whole forma pages (4-page steps), split 16/8/4. */
export const uniqueSplit = (pages: number) => (pages > 0 ? splitPages(pages, 16) : []);
export const uniqueRounded = (pages: number) => roundPages(pages);

export function innerSegment(i: DiaryInput, m: Machine, name: string): SegmentState {
  const s = newSegment(name);
  s.prodW = String(i.pageW); s.prodH = String(i.pageH);
  s.qty = String(i.innerLeaves * i.copies);
  s.printMode = "wt";
  s.colorsFront = String(i.innerFront || 1); s.colorsBack = String(i.innerBack || i.innerFront || 1);
  s.sheetW = String(i.sheetW); s.sheetH = String(i.sheetH); s.sheetPrice = String(i.sheetPrice);
  s.machineW = String(m.w); s.machineH = String(m.h);
  s.plateRate = m.plateRate; s.printRate = m.printRate;
  return s;
}

function innerOn(i: DiaryInput, m: Machine): InnerResult {
  if (i.innerLeaves <= 0) return null;
  const seg = innerSegment(i, m, "inner");
  const r = computeSegment(seg);
  if (!r.picked || !r.cost || r.wtImpossible) return null;
  return { machine: m, seg, total: r2(r.cost.grandTotal), sheets: r.totalSheets, plates: r.effPlateCount, perSheet: r.effectiveUpsPerPiece * r.picked.parts };
}

function uniqueOn(i: DiaryInput, m: Machine): UniqueResult {
  if (i.uniquePages <= 0) return null;
  const mi: MagInput = {
    pages: i.uniquePages, pageW: i.pageW, pageH: i.pageH, copies: i.copies,
    sheetW: i.sheetW, sheetH: i.sheetH, sheetPrice: i.sheetPrice,
    machineW: m.w, machineH: m.h, front: i.uniFront || 1, back: i.uniBack || i.uniFront || 1,
    plateRate: n(m.plateRate), printRate: n(m.printRate), minImpr: 1000,
  };
  const lines: FormaLine[] = [];
  for (const p of uniqueSplit(i.uniquePages)) {
    const l = costLine(mi, p.size, p.count);
    if (!l) return null;
    lines.push({ ...l, machineId: m.id, machineName: m.name });
  }
  if (!lines.length) return null;
  const sum = (f: (l: FormaLine) => number) => lines.reduce((a, l) => a + f(l), 0);
  return { machine: m, lines, total: r2(sum((l) => l.total)), sheets: sum((l) => l.fullSheets), plates: sum((l) => l.plates) };
}

export function compareDiary(i: DiaryInput, machines: Machine[]): MachineCard[] {
  const ms = machines.filter((m) => m.enabled && m.w > 0 && m.h > 0);
  const needU = i.uniquePages > 0, needI = i.innerLeaves > 0;
  const cards: MachineCard[] = ms.map((m) => {
    const inner = innerOn(i, m), unique = uniqueOn(i, m);
    const ok = (!needI || !!inner) && (!needU || !!unique);
    return { key: m.id, label: m.name, inner, unique, ok, total: r2((inner?.total ?? 0) + (unique?.total ?? 0)) };
  });
  // Mixed: each part on its own cheapest machine — shown only when cheaper than best single machine.
  if (needI && needU) {
    const bi = cards.filter((c) => c.inner).sort((a, b) => a.inner!.total - b.inner!.total)[0];
    const bu = cards.filter((c) => c.unique).sort((a, b) => a.unique!.total - b.unique!.total)[0];
    const bestSingle = cards.filter((c) => c.ok).sort((a, b) => a.total - b.total)[0];
    if (bi && bu && bi.key !== bu.key) {
      const total = r2(bi.inner!.total + bu.unique!.total);
      if (!bestSingle || total < bestSingle.total - 0.5)
        cards.push({ key: `mix-${bi.key}-${bu.key}`, label: `${bi.label} + ${bu.label}`, inner: bi.inner, unique: bu.unique, ok: true, total, mixed: true });
    }
  }
  return cards.sort((a, b) => Number(b.ok) - Number(a.ok) || a.total - b.total);
}
