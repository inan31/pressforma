import { coverSize, fitCount, sizeText, type DrawingPlan } from "./geometry";
import type { SheetLine } from "./compute";

export function sheetDrawing(line: SheetLine, W: number, H: number, margin: number, gap: number, index: number): DrawingPlan {
  const w = line.turned ? line.h : line.w, h = line.turned ? line.w : line.h;
  return { title: `${index + 1}. ${line.name || "শিটের কাজ"}`, W, H,
    cells: Array.from({ length: line.ups }, (_, i) => ({ x: Math.max(0, margin) + i % line.cols * (w + Math.max(0, gap)), y: Math.max(0, margin) + Math.floor(i / line.cols) * (h + Math.max(0, gap)), w, h, label: String(index + 1) })),
    note: `পিস ${sizeText(line.w)}×${sizeText(line.h)} ইঞ্চি · এক শিটে ${line.ups}টা · ${line.sheets} শিট` };
}
export function coverDrawing(W: number, H: number, w: number, h: number, spineMm: number, bleedMm: number): DrawingPlan {
  const s = coverSize(w, h, spineMm, bleedMm), f = fitCount(W, H, s.printW, s.printH);
  const cells: DrawingPlan["cells"] = [];
  for (let i = 0; i < f.ups; i++) {
    const pw = f.turned ? s.printH : s.printW, ph = f.turned ? s.printW : s.printH;
    const x = i % f.cols * pw, y = Math.floor(i / f.cols) * ph;
    const parts = [{ length: w, label: "পেছন" }, ...(s.spineIn ? [{ length: s.spineIn, label: "স্পাইন" }] : []), { length: w, label: "সামনে" }];
    let pos = s.bleedIn;
    // Outer trim rectangle includes bleed; inner cells are finished cover panels.
    cells.push({ x, y, w: pw, h: ph, label: "" });
    for (const p of parts) {
      cells.push({ x: x + (f.turned ? s.bleedIn : pos), y: y + (f.turned ? pos : s.bleedIn), w: f.turned ? h : p.length, h: f.turned ? p.length : h, label: p.label, fold: p.label !== "সামনে", turned: f.turned });
      pos += p.length;
    }
  }
  return { title: "মলাট — পেছন / স্পাইন / সামনে", W, H, cells,
    note: `খোলা ${sizeText(s.openW)}×${sizeText(s.openH)} ইঞ্চি · স্পাইন ${sizeText(spineMm)} mm · কাটার বাড়তিসহ ${sizeText(s.printW)}×${sizeText(s.printH)} ইঞ্চি · শিটে ${f.ups}টা` };
}
/** One drawing per distinct shared-sheet design; cell label = item number. */
export function packedDrawings(forms: import("./compute").PackForm[], lines: SheetLine[], W: number, H: number): DrawingPlan[] {
  return forms.map((f, k) => ({
    title: `ছাপার শিট ${k + 1}${f.count > 1 ? ` × ${f.count}` : ""}${f.sides === 2 ? " · দুই পিঠ" : ""}`, W, H,
    cells: f.cells.map(c => ({ x: c.x, y: c.y, w: c.w, h: c.h, label: String(c.item + 1), turned: c.turned, color: c.item % 2 === 0 })),
    note: Object.entries(f.items).map(([i, n]) => `${lines[+i].name || `কাজ ${+i + 1}`}: ${n}টা`).join(" · ") + ` · ${f.count} শিট`,
  }));
}
