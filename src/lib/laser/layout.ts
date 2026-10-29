import { coverSize, fitCount, inchFmt, type DrawingPlan, type Fmt } from "./geometry";
import type { SheetLine } from "./compute";

export function sheetDrawing(line: SheetLine, W: number, H: number, margin: number, gap: number, index: number, fmt: Fmt = inchFmt): DrawingPlan {
  const w = line.turned ? line.h : line.w, h = line.turned ? line.w : line.h;
  return { title: `${index + 1}. ${line.name || "শিটের কাজ"}`, W, H,
    cells: Array.from({ length: line.ups }, (_, i) => ({ x: Math.max(0, margin) + i % line.cols * (w + Math.max(0, gap)), y: Math.max(0, margin) + Math.floor(i / line.cols) * (h + Math.max(0, gap)), w, h, label: String(index + 1) })),
    note: `পিস ${fmt(line.w)} × ${fmt(line.h)} · এক শিটে ${line.ups}টা · ${line.sheets} শিট ছাপা হবে · কাগজের ${usedPct(line.ups * line.w * line.h, W, H)}% কাজে লাগছে` };
}
export function coverDrawing(W: number, H: number, w: number, h: number, spineMm: number, bleedMm: number, fmt: Fmt = inchFmt): DrawingPlan {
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
    note: `খোলা মলাট ${fmt(s.openW)} × ${fmt(s.openH)} · স্পাইন ${fmt(s.spineIn)} · কাটার বাড়তিসহ ${fmt(s.printW)} × ${fmt(s.printH)} · এক শিটে ${f.ups}টা মলাট` };
}
const usedPct = (area: number, W: number, H: number) => (W > 0 && H > 0 ? Math.round(Math.min(100, area / (W * H) * 100)) : 0);

/** Shared sheets: one drawing per distinct design (front; two-sided designs also get the mirrored back).
 *  Each item has its own colour (tone = item index) and a legend; notes list only facts of this design. */
export function packedDrawings(forms: import("./compute").PackForm[], lines: SheetLine[], W: number, H: number, fmt: Fmt = inchFmt): DrawingPlan[] {
  const name = (i: number) => lines[i]?.name?.trim() || `কাজ ${i + 1}`;
  const out: DrawingPlan[] = [];
  forms.forEach((f, k) => {
    const used = f.cells.reduce((a, c) => a + c.w * c.h, 0);
    const pct = usedPct(used, W, H);
    const legend = Object.keys(f.items).map((i) => ({ label: `${+i + 1}. ${name(+i)} (${fmt(lines[+i].w)} × ${fmt(lines[+i].h)}) — ${f.items[+i]}টা`, tone: +i }));
    const head = `ছাপার শিট ${k + 1}`;
    const facts = `শিট সংখ্যা: ${f.count} · কাগজের ${pct}% কাজে লাগছে, ${100 - pct}% খালি`;
    out.push({ title: f.sides === 2 ? `${head} — সামনের পিঠ · এই শিট ${f.count}টা ছাপতে হবে — সামনে ${f.count} বার + পেছনে ${f.count} বার (মোট ${f.count * 2} বার ছাপা)` : `${head} · এই শিট ${f.count}টা ছাপতে হবে — শুধু সামনে ${f.count} বার`, W, H, legend,
      cells: f.cells.map(c => ({ x: c.x, y: c.y, w: c.w, h: c.h, label: String(c.item + 1), turned: c.turned, tone: c.item })),
      note: facts });
    if (f.sides === 2) {
      out.push({ title: `${head} — পেছনের পিঠ (শিট উল্টে, বাম-ডান বদলানো) · একই ${f.count}টা শিটের পেছনে ${f.count} বার ছাপা`, W, H, legend,
        cells: f.cells.map(c => ({ x: W - c.x - c.w, y: c.y, w: c.w, h: c.h, label: lines[c.item]?.sides === 2 ? String(c.item + 1) : "", turned: c.turned, tone: c.item, empty: lines[c.item]?.sides !== 2 })),
        note: f.cells.some(c => lines[c.item]?.sides !== 2) ? "সাদা ঘর: এক পিঠের কাজ — পেছনে কিছু ছাপা হবে না" : "প্রতিটা কাজের পেছন ঠিক তার সামনের ঘরের উল্টো দিকে" });
    }
  });
  return out;
}
