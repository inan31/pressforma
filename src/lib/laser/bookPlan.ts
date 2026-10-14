import { fitCount, type PlanCell, type DrawingPlan } from "./geometry";

export type BookPlanInput = {
  pages: number; bookW: number; bookH: number; duplex: boolean;
  mode: "color" | "bw" | "mixed"; colorPages: number; colorPageNumbers?: string;
  arrangement?: "cut" | "fold"; margin?: number; gap?: number;
  inner: { w: number; h: number; one: number; two: number }; bwOne: number; bwTwo: number;
};
export function parsePageNumbers(text: string, pages: number) {
  const clean = text.replace(/[০-৯]/g, d => String("০১২৩৪৫৬৭৮৯".indexOf(d)));
  const set = new Set<number>(); let valid = true;
  for (const token of clean.split(/[,،\s]+/).filter(Boolean)) {
    const match = token.match(/^(\d+)(?:[-–](\d+))?$/);
    if (!match) { valid = false; continue; }
    const start = Number(match[1]), end = Number(match[2] ?? match[1]);
    if (start < 1 || end < start || end > pages) { valid = false; continue; }
    for (let p = start; p <= end; p++) set.add(p);
  }
  return { numbers: set, valid };
}
export type BookSheet = { front: DrawingPlan; back?: DrawingPlan; cost: number; color: boolean; bw: boolean };
export function bookPlan(b: BookPlanInput) {
  const pages = Math.max(0, Math.round(b.pages));
  const fold = b.arrangement === "fold", margin = Math.max(0, b.margin ?? 0), gap = Math.max(0, b.gap ?? 0);
  const fit = fitCount(b.inner.w, b.inner.h, b.bookW * (fold ? 2 : 1), b.bookH, margin, gap);
  const explicit = b.mode === "mixed" && !!b.colorPageNumbers?.trim();
  const parsed = parsePageNumbers(b.colorPageNumbers ?? "", pages);
  const colorCount = b.mode === "color" ? pages : b.mode === "bw" ? 0 : explicit ? parsed.numbers.size : Math.min(pages, Math.max(0, Math.round(b.colorPages)));
  const unknown = b.mode === "mixed" && !explicit;
  const isColor = (p: number) => b.mode === "color" || (b.mode === "mixed" && (explicit ? parsed.numbers.has(p) : p <= colorCount));
  const colorTwo = b.inner.two || b.inner.one * 2, bwTwo = b.bwTwo || b.bwOne * 2;
  const groups: { front: (number | null)[]; back?: (number | null)[] }[] = [];
  let blankPages = 0;
  if (fold) {
    const padded = Math.ceil(pages / (b.duplex ? 4 : 2)) * (b.duplex ? 4 : 2);
    blankPages = padded - pages;
    const pg = (p: number) => p <= pages ? p : null;
    for (let i = 0; i < padded / (b.duplex ? 4 : 2); i++) {
      groups.push(b.duplex ? { front: [pg(padded - 2 * i), pg(1 + 2 * i)], back: [pg(2 + 2 * i), pg(padded - 1 - 2 * i)] } : { front: [pg(i * 2 + 1), pg(i * 2 + 2)] });
    }
  } else {
    // Legacy mixed-count costing keeps colour and BW in separate print batches.
    const batches = unknown ? [Array.from({ length: colorCount }, (_, i) => i + 1), Array.from({ length: pages - colorCount }, (_, i) => colorCount + i + 1)] : [Array.from({ length: pages }, (_, i) => i + 1)];
    for (const batch of batches) {
      for (let i = 0; i < batch.length; i += b.duplex ? 2 : 1) groups.push({ front: [batch[i]], ...(b.duplex ? { back: [batch[i + 1] ?? null] } : {}) });
      // Never put the two legacy colour batches on the same sheet.
      if (unknown && fit.ups && groups.length % fit.ups) while (groups.length % fit.ups) groups.push({ front: [null], ...(b.duplex ? { back: [null] } : {}) });
    }
  }
  const sheets: BookSheet[] = [];
  if (fit.ups > 0) for (let offset = 0; offset < groups.length; offset += fit.ups) {
    const chunk = groups.slice(offset, offset + fit.ups);
    const draw = (side: "front" | "back"): DrawingPlan => {
      const cells: PlanCell[] = [];
      chunk.forEach((group, k) => {
        const list = group[side] ?? [];
        const col = k % fit.cols, row = Math.floor(k / fit.cols);
        const pw = fit.turned ? b.bookH : b.bookW * (fold ? 2 : 1), ph = fit.turned ? b.bookW * (fold ? 2 : 1) : b.bookH;
        // Flip across the sheet width: back cells register with front cells.
        const x = side === "back" ? b.inner.w - margin - col * (pw + gap) - pw : margin + col * (pw + gap);
        const y = margin + row * (ph + gap);
        list.forEach((p, j) => {
          const n = list.length, cx = x + (fit.turned ? 0 : pw * j / n), cy = y + (fit.turned ? ph * j / n : 0);
          cells.push({ x: cx, y: cy, w: fit.turned ? pw : pw / n, h: fit.turned ? ph / n : ph, page: p, color: p != null ? isColor(p) : false, label: p == null ? "ফাঁকা" : unknown ? (isColor(p) ? "কালার" : "সাদা-কালো") : String(p), fold: fold && j === 0, turned: fit.turned });
        });
      });
      return { title: `শিট ${sheets.length + 1} — ${side === "front" ? "সামনে" : "পেছনে"}`, W: b.inner.w, H: b.inner.h, cells, note: fold ? "মাঝের রেখা: ভাঁজ · অংশের বাইরের রেখা: কাটিং" : "পাতার বাইরের রেখা: কাটিং" };
    };
    const front = draw("front"), back = b.duplex ? draw("back") : undefined;
    const sideType = (d?: DrawingPlan) => !d?.cells.some(c => c.page != null) ? "blank" : d.cells.some(c => c.page != null && c.color) ? "color" : "bw";
    const f = sideType(front), r = sideType(back);
    const oneRate = (kind: string) => kind === "color" ? b.inner.one : kind === "bw" ? b.bwOne : 0;
    const cost = f === r && f !== "blank" ? (f === "color" ? colorTwo : bwTwo) : oneRate(f) + oneRate(r);
    sheets.push({ front, back, cost, color: f === "color" || r === "color", bw: f === "bw" || r === "bw" });
  }
  const valid = (!explicit || parsed.valid) && !(fold && unknown);
  return { sheets, fit, colorCount, blankPages, unknown, valid, error: fold && unknown ? "ভাঁজের মিশ্র বইয়ে কালার পৃষ্ঠার নম্বর লিখুন" : !valid ? "কালার পৃষ্ঠার নম্বর ঠিক করুন" : "", costEach: sheets.reduce((a, s) => a + s.cost, 0) };
}