// Pasting / laminating several layers (board ply, carton liner+medium+liner, backing board).
// Pure helpers — never alter the press engines; results are added as separate cost lines.
export type Layer = { id: string; name: string; packPrice: string; packQty: string; sheetPrice: string; count: string };
export type Backing = { on: boolean; name: string; sheetPrice: string; count: string; pasteRate: string };

const n = (s: string | undefined) => { const v = parseFloat(s ?? ""); return Number.isFinite(v) ? v : 0; };

/** Price of one sheet of a layer: direct price wins, else pack price ÷ pack qty. */
export const layerSheetPrice = (l: Layer) =>
  (l.sheetPrice ?? "").trim() !== "" ? n(l.sheetPrice) : n(l.packQty) > 0 ? n(l.packPrice) / n(l.packQty) : 0;
export const layerCount = (l: Layer) => ((l.count ?? "").trim() === "" ? 1 : Math.max(0, n(l.count)));
export const layersPerSheet = (ls: Layer[]) => ls.reduce((a, l) => a + layerSheetPrice(l) * layerCount(l), 0);
export const round2 = (v: number) => Math.round(v * 100) / 100;

/** Extra lines for a printed part with a board pasted underneath. */
export function backingRows(b: Backing | undefined, sheets: number) {
  if (!b?.on || sheets <= 0) return [] as { id: string; label: string; amount: number }[];
  const cnt = (b.count ?? "").trim() === "" ? 1 : Math.max(0, n(b.count));
  const rows: { id: string; label: string; amount: number }[] = [];
  const board = round2(sheets * cnt * n(b.sheetPrice));
  if (board > 0) rows.push({ id: "backing", label: `নিচের বোর্ড${b.name ? ` (${b.name})` : ""} — ${sheets} শিট × ${cnt} × ৳${n(b.sheetPrice)}`, amount: board });
  const paste = round2(sheets * n(b.pasteRate));
  if (paste > 0) rows.push({ id: "paste", label: `পেস্টিং — ${sheets} শিট × ৳${n(b.pasteRate)}`, amount: paste });
  return rows;
}

// ── Single-job "পেস্টিং আছে?" — extra layers pasted to the printed sheet ──
export type PasteLayer = {
  id: string; same: boolean; printed: boolean; name: string;
  sheetW: string; sheetH: string; sheetPrice: string; packPrice: string; packQty: string; colors: string;
  /** Printed layer artwork: "same" reuses the main plates (printing only); "different" needs its own plates. Absent = legacy (different). */
  design?: "same" | "different";
};
export type PasteExtra = { id: string; label: string; amount: string };
export type Paste = { on: boolean; layers: PasteLayer[]; rate: string; extras: PasteExtra[] };

export const newPasteLayer = (): PasteLayer => ({
  id: Math.random().toString(36).slice(2, 9), same: true, printed: false, name: "",
  sheetW: "", sheetH: "", sheetPrice: "", packPrice: "", packQty: "", colors: "",
});
/** Direct sheet price wins, else pack price ÷ pack qty. */
export const pasteLayerPrice = (l: PasteLayer) =>
  (l.sheetPrice ?? "").trim() !== "" ? n(l.sheetPrice) : n(l.packQty) > 0 ? n(l.packPrice) / n(l.packQty) : 0;

/** Old "নিচে বোর্ড" tick → one different, unprinted layer (sheet count stays the printed one). */
export function pasteFromBacking(b: Backing | undefined): Paste | undefined {
  if (!b?.on) return undefined;
  const cnt = (b.count ?? "").trim() === "" ? 1 : Math.max(1, Math.round(n(b.count)));
  return {
    on: true, rate: b.pasteRate ?? "", extras: [],
    layers: Array.from({ length: cnt }, () => ({ ...newPasteLayer(), same: false, name: b.name, sheetPrice: b.sheetPrice })),
  };
}
