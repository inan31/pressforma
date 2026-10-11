// Box / pasting job: several layers of the same open size pasted together.
// Each layer is an ordinary Job segment (print or material) priced by computeSegment —
// press engines are never changed. Pasting + making are added as separate lines.
import type { CostResult } from "@/lib/press/engine";
import type { SegmentResult, SegmentState } from "@/lib/press/segment";

export type BoxLayer = { id: string; name: string; printed: boolean; seg: SegmentState; makeCost: string };
export type BoxState = {
  qty: string; w: string; h: string;
  layers: BoxLayer[];
  pasteRate: string;   // per joint per piece
  joints: string;      // blank = layers − 1
  makingRate: string;  // per piece (die-cut, fold, glue)
  makingLump: string;  // one-time amount
  activeLayer?: string;
};

const n = (s: string | undefined) => {
  const v = parseFloat(String(s ?? "").replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))));
  return Number.isFinite(v) ? v : 0;
};
const r2 = (v: number) => Math.round(v * 100) / 100;

export const emptyBox = (): BoxState => ({ qty: "", w: "", h: "", layers: [], pasteRate: "", joints: "", makingRate: "", makingLump: "" });

export const boxJoints = (b: BoxState) => (b.joints.trim() !== "" ? Math.max(0, n(b.joints)) : Math.max(0, b.layers.length - 1));

/** Layer segment with the box's shared qty / size forced in. */
export const layerSeg = (b: BoxState, l: BoxLayer): SegmentState => ({
  ...l.seg, kind: l.printed ? "print" : "material", qty: b.qty, prodW: b.w, prodH: b.h, name: l.name,
});

export type BoxLayerRow = { id: string; name: string; printed: boolean; sheets: number; paper: number; print: number; make: number; total: number };

export function computeBox(
  b: BoxState,
  computeSegment: (s: SegmentState) => SegmentResult,
): { rows: BoxLayerRow[]; paste: number; making: number; result: SegmentResult } {
  const q = n(b.qty);
  const rows: BoxLayerRow[] = [];
  let paper = 0, plate = 0, printing = 0, other = 0, sheets = 0;
  const steps: CostResult["steps"] = [];
  b.layers.forEach((l, i) => {
    const r = computeSegment(layerSeg(b, l));
    const c = r.cost;
    const make = r2(n(l.makeCost) * q);
    const lp = c?.paper ?? 0, pl = c?.plate ?? 0, pr = c?.printing ?? 0;
    const ot = (c ? c.chargesTotal + c.cutting + c.extrasTotal : 0) + make;
    const total = r2(lp + pl + pr + ot);
    rows.push({ id: l.id, name: l.name || `স্তর ${i + 1}`, printed: l.printed, sheets: c?.totalSheets ?? 0, paper: r2(lp), print: r2(pl + pr), make: r2(ot), total });
    paper += lp; plate += pl; printing += pr; other += ot; sheets += c?.totalSheets ?? 0;
    const nm = l.name || `স্তর ${i + 1}`;
    steps.push({ key: `L${i}`, labelBn: `${nm} — ${c?.totalSheets ?? 0} শিট${l.printed ? " (ছাপা সহ)" : ""}`, labelEn: `${nm} — ${c?.totalSheets ?? 0} sheets${l.printed ? " (printed)" : ""}`, formula: "", value: total, isMoney: true });
  });
  const joints = boxJoints(b);
  const paste = r2(q * joints * n(b.pasteRate));
  const making = r2(q * n(b.makingRate) + n(b.makingLump));
  const extraTotals = [
    ...(paste > 0 ? [{ id: "paste", label: `পেস্টিং — ${q} পিস × ${joints} জোড়া × ৳${n(b.pasteRate)}`, amount: paste }] : []),
    ...(making > 0 ? [{ id: "making", label: "মেকিং (ডাই-কাটিং/ভাঁজ/আঠা)", amount: making }] : []),
  ];
  if (paste > 0) steps.push({ key: "paste", labelBn: "পেস্টিং", labelEn: "Pasting", formula: `${q} × ${joints} × ${n(b.pasteRate)}`, value: paste, isMoney: true });
  if (making > 0) steps.push({ key: "making", labelBn: "মেকিং", labelEn: "Making", formula: "", value: making, isMoney: true });
  const extrasTotal = r2(other + paste + making);
  const grand = r2(paper + plate + printing + extrasTotal);
  const cost: CostResult | null = b.layers.length ? {
    totalSheets: sheets, cutPieces: 0, paper: r2(paper), plate: r2(plate), printing: r2(printing),
    chargeTotals: [], chargesTotal: 0, cutting: 0,
    extraTotals: [...(other > 0 ? [{ id: "layer-other", label: "স্তরের অন্যান্য খরচ", amount: r2(other) }] : []), ...extraTotals],
    extrasTotal, grandTotal: grand, perPiece: q > 0 ? Math.round((grand / q) * 1000) / 1000 : 0, steps,
  } : null;
  const result: SegmentResult = {
    options: [], ranked: [], picked: null, resolved: [], topPlans: [], cutPieces: 0, totalSheets: sheets, cost, sides: null, compare: null,
    effPlateCount: 0, effImpressions: 0, effBlocks: 0, autoBlocks: 0, effectiveUpsPerPiece: 0, wtImpossible: false,
  };
  return { rows, paste, making, result };
}
