import { modeShort } from "@/lib/press/sides";
import { pdfCur } from "@/lib/currency";
import { costLineAmount } from "@/lib/press/costLine";
// Gang layout → A4 PDF: sheet drawing, job list, cost, per-job share.
import { txPdf, pdfBn } from "@/lib/autoTx";
import jsPDF from "jspdf";
import { drawText, ensureBnFont } from "@/lib/quotation/pdfText";
import { trimOffText, trimPaperNote } from "@/lib/magazine/forma";
import { formatIn, readUnit, UNIT_LABEL_SHORT } from "@/lib/units";
import { SHOP, loadShopHeader } from "@/lib/shopHeader";
import { num, fmt, type GangState, type GangResult } from "./compute";
import type { AutoState, AutoPlan, GroupPlan } from "./autoplan";
import { computeSegment } from "@/lib/press/segment";
import { orderNeed } from "./autoplan";
import { sellingPrice } from "@/lib/press/selling";

const BRAND: [number, number, number] = [107, 36, 247];
const INK: [number, number, number] = [24, 24, 34];
const MUTED: [number, number, number] = [110, 110, 128];
const LINE: [number, number, number] = [210, 210, 222];
const PALETTE: [number, number, number][] = [
  [196, 181, 253], [253, 214, 140], [153, 226, 240], [249, 168, 212],
  [167, 230, 190], [252, 165, 165], [165, 196, 252], [205, 230, 150],
];
const money = (n: number) => `${pdfCur()} ${n.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;

export async function buildGangPDF(s: GangState, r: GangResult): Promise<jsPDF> {
  await ensureBnFont();
  await loadShopHeader();
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const m = 40;
  const cw = pageW - m * 2;
  const T = (t: string, x: number, y: number, o?: Parameters<typeof drawText>[4]) => drawText(doc, txPdf(t), x, y, o);

  doc.setFillColor(...BRAND); doc.rect(0, 0, pageW, 6, "F");
  T(SHOP.name, m, 40, { size: 15, bold: true, color: BRAND });
  T(`${SHOP.line}`, m, 54, { size: 8, color: MUTED });
  T("গ্যাং লেআউট", pageW - m, 40, { size: 13, bold: true, color: INK, align: "right" });
  T(new Date().toLocaleDateString("en-GB"), pageW - m, 54, { size: 8, color: MUTED, align: "right" });
  let y = 80;
  if (s.name || s.customer) { T([s.name, s.customer].filter(Boolean).join("  —  "), m, y, { size: 11, bold: true, color: INK }); y += 18; }
  y += drawGangBody(doc, m, y, cw, s, r);

  // Cost
  y += 10;
  const costRows: [string, number][] = [
    [`কাগজ (দরকার ${r.requiredFullSheets} + অতিরিক্ত ${num(s.spare)} = ${r.fullSheets} × ${s.paperPrice || 0})`, r.cost.paper],
    [`প্লেট (${r.sides?.plates ?? num(s.plates)} × ${s.plateRate || 0})`, r.cost.plate],
    [`ছাপা (${r.sides?.plates ?? 0} প্লেট × ${r.sides?.blocks ?? 0} হাজার × ৳${s.printRate || 0})`, r.cost.printing],
    ...s.lines.map((l) => [l.label || "অন্যান্য", num(l.amount)] as [string, number]),
    ...r.cost.shares.flatMap((sh) => sh.ownLines.map((l) => [`${sh.name}: ${l.label}`, l.amount] as [string, number])),
  ];
  for (const [l, v] of costRows) {
    if (!v) continue;
    T(l, m + 260, y, { size: 9, color: MUTED });
    T(money(v), m + cw, y, { size: 9, color: INK, align: "right" });
    y += 14;
  }
  doc.setFillColor(...BRAND); doc.rect(m + 250, y - 6, cw - 250, 22, "F");
  T("মোট", m + 260, y + 9, { size: 11, bold: true, color: [255, 255, 255] });
  T(money(r.cost.total), m + cw - 8, y + 9, { size: 11, bold: true, color: [255, 255, 255], align: "right" });
  if (Math.abs(r.cost.sell - r.cost.total) > 0.001) {
    y += 28;
    T("বিক্রি দাম (লাভ ও বাড়তি % সহ)", m + 260, y + 9, { size: 9, color: MUTED });
    T(money(r.cost.sell), m + cw - 8, y + 9, { size: 10, bold: true, color: INK, align: "right" });
  }
  return doc;
}

/** Per-job share of a group cost, by area occupied. */
export function groupShares(g: GroupPlan): Map<string, { pct: number; amount: number; perPiece: number }> {
  const area = new Map(g.jobs.map((j) => [j.id, (g.ups[j.id] ?? 0) * j.w * j.h]));
  const tot = [...area.values()].reduce((a, b) => a + b, 0) || 1;
  const out = new Map<string, { pct: number; amount: number; perPiece: number }>();
  for (const j of g.jobs) {
    const pct = ((area.get(j.id) ?? 0) / tot) * 100;
    const amount = (g.total * pct) / 100;
    const get = (g.ups[j.id] ?? 0) * g.runs;
    out.set(j.id, { pct, amount, perPiece: get > 0 ? amount / get : 0 });
  }
  return out;
}

/** Auto plan (multi-group, multi-machine) → A4 PDF. One section per group with its drawing and cost. */
export async function buildAutoGangPDF(s: AutoState, plan: AutoPlan): Promise<jsPDF> {
  await ensureBnFont();
  await loadShopHeader();
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const m = 40;
  const cw = pageW - m * 2;
  const T = (t: string, x: number, y: number, o?: Parameters<typeof drawText>[4]) => drawText(doc, txPdf(t), x, y, o);
  const un = readUnit(); const U = UNIT_LABEL_SHORT[un]; const fu = (n: number) => formatIn(n, un);
  const colorIdx = new Map(s.items.map((it, i) => [it.id, i]));
  const ownCost = (it: AutoState["items"][number]) => (it.extras ?? []).reduce((sum, e) => sum + costLineAmount(e, { pieces: orderNeed(it) }), 0);
  const ownTotal = s.items.reduce((sum, it) => sum + ownCost(it), 0);
  const extraParts = (s.parts ?? []).filter((p) => p.kind === "print" || p.kind === "material" || p.kind === "cost");
  const extraCosts = extraParts.map(computeSegment);
  const extraTotal = extraCosts.reduce((sum, r) => sum + (r.cost?.grandTotal ?? 0), 0);
  // Shared all-job costs (cutting, tax...) — same rule as the screen.
  const totalPiecesAll = s.items.reduce((sum, it) => sum + orderNeed(it), 0);
  const totalSheetsAll = plan.groups.reduce((sum, g) => sum + g.fullSheets, 0);
  const linesTotal = (s.lines ?? []).reduce((sum, l) => sum + costLineAmount(l, { pieces: totalPiecesAll, sheets: totalSheetsAll, w: num(s.sheetW), h: num(s.sheetH) }), 0);

  const header = () => {
    doc.setFillColor(...BRAND); doc.rect(0, 0, pageW, 6, "F");
    T(SHOP.name, m, 40, { size: 15, bold: true, color: BRAND });
    T(`${SHOP.line}`, m, 54, { size: 8, color: MUTED });
    T("গ্যাং লেআউট (অটো সাজানো)", pageW - m, 40, { size: 13, bold: true, color: INK, align: "right" });
    T(new Date().toLocaleDateString("en-GB"), pageW - m, 54, { size: 8, color: MUTED, align: "right" });
  };
  header();
  let y = 80;
  if (s.name || s.customer) { T([s.name, s.customer].filter(Boolean).join("  —  "), m, y, { size: 11, bold: true, color: INK }); y += 18; }
  T(`কাগজ ${fu(num(s.sheetW))}×${fu(num(s.sheetH))} ${U} · দাম ৳${s.paperPrice || 0}/শিট · ${plan.groups.length} দল · মেশিন: ${plan.label}`, m, y, { size: 9, color: MUTED });
  y += 16;

  plan.groups.forEach((g, gi) => {
    const need = 300;
    if (y + need > pageH - 60) { doc.addPage(); header(); y = 80; }
    doc.setFillColor(244, 243, 252); doc.rect(m, y - 12, cw, 20, "F");
    T(`দল ${gi + 1} — ${g.machine.name} (${fu(g.pieceW)}×${fu(g.pieceH)} ${U})`, m + 6, y + 2, { size: 11, bold: true, color: INK });
    const modeTxt = modeShort(g.mode, true);
    T(`${modeTxt} · ${g.sides === 2 ? `সামনে ${g.colors} + পিছনে ${g.back} রং` : `${g.colors} রং`} · প্লেট ${g.plates} · প্রেস শিট ${g.runs.toLocaleString("en-US")} · মেশিনে ${g.passes.toLocaleString("en-US")} বার`, m + cw - 6, y + 2, { size: 8, color: MUTED, align: "right" });
    y += 16;
    T(`ফুল শিট ${fu(num(s.sheetW))}×${fu(num(s.sheetH))} ${U} → ${g.cutsX}×${g.cutsY} = ${g.parts} ভাগ → ${fu(g.pieceW)}×${fu(g.pieceH)} ${U} · দরকার ${g.requiredFullSheets} + অতিরিক্ত ${num(s.spare)} = মোট ${g.fullSheets} ফুল শিট`, m, y + 8, { size: 8, color: INK });
    y += 16;
    if (g.trimmed) { T(`পোলারে ${trimOffText(g.rawW, g.rawH, g.pieceW, g.pieceH)} কেটে মেশিনে যাবে`, m, y + 8, { size: 8, color: INK }); y += 12; }

    // drawing(s) (left) + job table (right)
    const drawW = cw * 0.44;
    const SW = g.pieceW, SH = g.pieceH;
    const sheets = g.backLayout ? [["সামনের পাশ", g.layout], ["পিছনের পাশ (উল্টানোর পর)", g.backLayout]] as const : [["", g.layout]] as const;
    const each = g.backLayout ? 150 : 240;
    const k = Math.min(drawW / SW, each / SH);
    const ox = m;
    const grip = num(s.gripper);
    let oy = y;
    for (const [title, L] of ([] as unknown as typeof sheets)) { // no layout drawing in PDF
      if (title) { T(title, ox, oy + 6, { size: 8, bold: true, color: INK }); oy += 12; }
      doc.setDrawColor(...INK); doc.setLineWidth(1); doc.rect(ox, oy, SW * k, SH * k);
      if (grip > 0) { doc.setFillColor(235, 235, 240); doc.rect(ox, oy, SW * k, grip * k, "F"); }
      doc.setLineWidth(0.5);
      for (const f of L.free) {
        doc.setDrawColor(...LINE); doc.setLineDashPattern([3, 2], 0);
        doc.rect(ox + f.x * k, oy + (grip + f.y) * k, f.w * k, f.h * k);
        doc.setLineDashPattern([], 0);
      }
      for (const p of L.placed) {
        const c = PALETTE[(colorIdx.get(p.itemId) ?? 0) % PALETTE.length];
        const x = ox + p.x * k, yy = oy + (grip + p.y) * k;
        doc.setFillColor(...c); doc.setDrawColor(...INK);
        doc.rect(x, yy, p.w * k, p.h * k, "FD");
        const job = g.jobs.find((j) => j.id === p.itemId);
        if (p.w * k > 30) {
          T((job?.name || "—") + (p.side ? ` (${p.pair ?? ""}${p.side})` : ""), x + (p.w * k) / 2, yy + (p.h * k) / 2 - 2, { size: 6.5, bold: true, color: INK, align: "center" });
          T(`${fmt(p.w)}×${fmt(p.h)}`, x + (p.w * k) / 2, yy + (p.h * k) / 2 + 7, { size: 6, color: MUTED, align: "center" });
        }
      }
      if (g.mode === "wt") {
        doc.setDrawColor(220, 40, 40); doc.setLineDashPattern([4, 3], 0);
        doc.line(ox + (SW * k) / 2, oy, ox + (SW * k) / 2, oy + SH * k);
        doc.setLineDashPattern([], 0);
      }
      oy += SH * k + 8;
    }
    if (g.mode !== "single") {
      T(g.mode === "wt"
        ? `Work-and-Turn: ${g.runs} শিট ছাপুন → বাম-ডানে উল্টে (একই গ্রিপার) একই প্লেটে আবার ছাপুন → মাঝ বরাবর কাটুন`
        : g.mode === "wtumble"
          ? `Work-and-Tumble (2-Gripper): ${g.runs} শিট ছাপুন → উপর-নিচে উল্টে (দুই দিকে গ্রিপার) একই প্লেটে আবার ছাপুন → মাঝ বরাবর কাটুন`
          : `Sheetwise: ${g.runs} শিট সামনের প্লেটে ছাপুন → উল্টে পিছনের আলাদা প্লেটে আবার ছাপুন`, ox, oy + 4, { size: 7, color: INK });
      oy += 12;
    }

    const tx = m + drawW + 14;
    const tw = cw - drawW - 14;
    let ty = y + 4;
    const shares = groupShares(g);
    T("কাজ — ঘর — দরকার — পাবেন — প্রতি পিস", tx, ty, { size: 8, bold: true, color: INK });
    ty += 13;
    for (const j of g.jobs) {
      const sh = shares.get(j.id);
      const get = (g.ups[j.id] ?? 0) * g.runs;
      T(j.name, tx, ty, { size: 8, color: INK });
      T(`${g.ups[j.id]} ঘর · দরকার ${j.need.toLocaleString("en-US")} · পাবেন ${get.toLocaleString("en-US")}`, tx, ty + 10, { size: 7, color: MUTED });
      if (sh) {
        const item = s.items.find((it) => it.id === j.id);
        const own = item ? ownCost(item) : 0;
        const total = sh.amount + own;
        T(`${money(total)} (${money(j.need > 0 ? total / j.need : 0)}/পিস)`, tx + tw, ty + 10, { size: 7, color: INK, align: "right" });
      }
      doc.setDrawColor(...LINE); doc.line(tx, ty + 15, tx + tw, ty + 15);
      ty += 26;
    }
    ty += 4;
    const costLines: [string, number][] = [
      [`কাগজ: দরকার ${g.requiredFullSheets} + অতিরিক্ত ${num(s.spare)} = ${g.fullSheets} শিট${g.parts > 1 ? ` (প্রতি শিট ${g.parts} ভাগ)` : ""}`, g.paper],
      [`প্লেট ${g.plates} টা`, g.plate],
      [`ছাপা: ${g.plates} প্লেট × ${g.plates > 0 ? Math.round(g.impressions / g.plates) : 0} হাজার × ৳${num(g.machine.printRate)}`, g.printing],
    ];
    for (const [l, v] of costLines) { T(l, tx, ty, { size: 8, color: MUTED }); T(money(v), tx + tw, ty, { size: 8, color: INK, align: "right" }); ty += 12; }
    doc.setFillColor(...BRAND); doc.rect(tx, ty - 4, tw, 18, "F");
    T(`দল ${gi + 1} মোট`, tx + 6, ty + 9, { size: 9, bold: true, color: [255, 255, 255] });
    T(money(g.total), tx + tw - 6, ty + 9, { size: 9, bold: true, color: [255, 255, 255], align: "right" });

    y = Math.max(oy, ty + 14) + 20;
  });

  for (const [index, part] of extraParts.entries()) {
    const cost = extraCosts[index]?.cost;
    if (!cost) continue;
    if (y + 48 > pageH - 50) { doc.addPage(); header(); y = 80; }
    T(part.name || (part.kind === "print" ? "একক যেকোনো কাজে ছাপার অংশ" : part.kind === "material" ? "প্রিন্টিং ছাড়া কাগজ/মাল কাটিং এর হিসাব (বক্স, কার্টন, ফোম ইত্যাদির জন্য)" : "বাড়তি খরচ"), m, y, { size: 10, bold: true, color: INK });
    T(money(cost.grandTotal), m + cw, y, { size: 10, bold: true, color: INK, align: "right" });
    y += 16;
    for (const step of cost.steps.filter((st) => st.key !== "total")) {
      if (y + 25 > pageH - 50) { doc.addPage(); header(); y = 80; }
      T(`${step.labelBn}${step.formula ? ` (${step.formula})` : ""}`, m + 10, y, { size: 8, color: MUTED });
      T(step.isMoney ? money(step.value) : String(step.value), m + cw, y, { size: 8, color: INK, align: "right" });
      y += 13;
    }
    y += 8;
  }
  if (y + 40 > pageH - 40) { doc.addPage(); header(); y = 80; }
  doc.setFillColor(...BRAND); doc.rect(m, y - 6, cw, 24, "F");
  T("সব মিলিয়ে মোট", m + 10, y + 10, { size: 12, bold: true, color: [255, 255, 255] });
  T(money(plan.total + ownTotal + linesTotal + extraTotal), m + cw - 10, y + 10, { size: 12, bold: true, color: [255, 255, 255], align: "right" });
  if (ownTotal > 0 || linesTotal > 0 || extraTotal > 0) T(`ছাপা ${money(plan.total)}${ownTotal > 0 ? ` + নিজের খরচ ${money(ownTotal)}` : ""}${linesTotal > 0 ? ` + সবার খরচ ${money(linesTotal)}` : ""}${extraTotal > 0 ? ` + আলাদা অংশ ${money(extraTotal)}` : ""}`, m + 10, y + 26, { size: 8, color: INK });
  const total = plan.total + ownTotal + linesTotal + extraTotal;
  const sold = sellingPrice(total, s.profitPct, s.extraPct);
  if (Math.abs(sold - total) > 0.001) {
    y += 48;
    if (y + 20 > pageH - 40) { doc.addPage(); header(); y = 80; }
    T("বিক্রি দাম (লাভ ও বাড়তি % সহ)", m + 10, y, { size: 9, color: MUTED });
    T(money(sold), m + cw - 10, y, { size: 11, bold: true, color: BRAND, align: "right" });
  }
  return doc;
}

/** Sheet line, sheet drawing and job table for one manual gang; returns height used. Shared by the Gang PDF and the Job PDF. */
export function drawGangBody(doc: jsPDF, m: number, y0: number, cw: number, s: GangState, r: GangResult): number {
  const T = (t: string, x: number, y: number, o?: Parameters<typeof drawText>[4]) => drawText(doc, txPdf(t), x, y, o);
  const bn = pdfBn();
  const un = readUnit(); const U = UNIT_LABEL_SHORT[un]; const fu = (n: number) => formatIn(n, un);
  let y = y0;
  T(`শিট ${fu(num(s.sheetW))}×${fu(num(s.sheetH))} ${U} → ${r.press.cutsX}×${r.press.cutsY} = ${r.press.parts} ভাগ${r.press.trimmed ? ` → পোলারে ${trimOffText(r.press.rawW ?? 0, r.press.rawH ?? 0, r.press.w, r.press.h, bn, un)}` : ""} → মেশিনে ${fu(r.press.w)}×${fu(r.press.h)} ${U}`, m, y, { size: 9, color: MUTED });
  y += 14;
  if (r.press.trimmed) { T(trimPaperNote(bn), m, y, { size: 8, color: MUTED }); y += 10; }
  T(`প্রেস শিট ${r.runs} · মেশিনে মোট চলবে ${r.sides?.passes ?? r.runs} · দরকার ${r.requiredFullSheets} + অতিরিক্ত ${num(s.spare)} = কিনতে হবে ${r.fullSheets} ফুল শিট · প্লেট ${r.sides?.plates ?? 0} · প্রতি প্লেট ${r.sides?.blocks ?? 0} হাজার ছাপা`, m, y, { size: 8.5, color: INK });
  y += 16;
  if (s.fill) { T(`খালি জায়গা ভরানো: একই ${r.runs} শিট; বাড়তি পিস অর্ডারের অংশ নয়`, m, y, { size: 9, bold: true, color: INK }); y += 15; }
  const SW = r.press.w, SH = r.press.h;
  // PDFs never carry layout drawings (owner rule) — layout is screen-only.
  if (false && SW > 0 && SH > 0 && r.layout) {
    const maxH = 300;
    const k = Math.min(cw / SW, maxH / SH);
    const ox = m + (cw - SW * k) / 2, oy = y;
    doc.setDrawColor(...INK); doc.setLineWidth(1); doc.rect(ox, oy, SW * k, SH * k);
    if (num(s.gripper) > 0) { doc.setFillColor(235, 235, 240); doc.rect(ox, oy, SW * k, num(s.gripper) * k, "F"); }
    doc.setLineWidth(0.5);
    for (const f of r.layout.free) {
      doc.setDrawColor(...LINE); doc.setLineDashPattern([3, 2], 0);
      doc.rect(ox + (r.area.x + f.x) * k, oy + (r.area.y + f.y) * k, f.w * k, f.h * k);
      doc.setLineDashPattern([], 0);
      if (f.w * k > 40 && f.h * k > 14) T(`খালি ${fmt(f.w)}×${fmt(f.h)}`, ox + (r.area.x + f.x + f.w / 2) * k, oy + (r.area.y + f.y + f.h / 2) * k, { size: 7, color: MUTED, align: "center" });
    }
    const idx = new Map(r.rows.map((row, i) => [row.item.id, i]));
    const placedCounts = new Map<string, number>();
    for (const p of r.layout.placed) {
      const count = (placedCounts.get(p.itemId) ?? 0) + 1;
      placedCounts.set(p.itemId, count);
      const surplus = count > (r.baseUps?.[p.itemId] ?? Infinity);
      const c = PALETTE[(idx.get(p.itemId) ?? 0) % PALETTE.length];
      const x = ox + (r.area.x + p.x) * k, yy = oy + (r.area.y + p.y) * k;
      doc.setFillColor(...c); doc.setDrawColor(...INK);
      if (surplus) doc.setLineDashPattern([3, 2], 0);
      doc.rect(x, yy, p.w * k, p.h * k, "FD");
      if (surplus) doc.setLineDashPattern([], 0);
      const row = r.rows[idx.get(p.itemId) ?? 0];
      if (p.w * k > 30) {
        T(`${row?.item.name || "—"}${surplus ? " +" : ""}`, x + (p.w * k) / 2, yy + (p.h * k) / 2 - 2, { size: 7, bold: true, color: INK, align: "center" });
        T(`${fmt(p.w)}×${fmt(p.h)}`, x + (p.w * k) / 2, yy + (p.h * k) / 2 + 8, { size: 6, color: MUTED, align: "center" });
      }
    }
    y = oy + SH * k + 22;
  }
  const cols = [m, m + 190, m + 270, m + 330, m + 380, m + 440];
  doc.setFillColor(244, 243, 252); doc.rect(m, y - 11, cw, 16, "F");
  ["কাজ", "সাইজ", "দরকার", "ঘর", "পাবেন", "প্রতি পিস"].forEach((h, i) => T(h, cols[i] + 4, y, { size: 8, bold: true, color: INK }));
  y += 16;
  for (const row of r.rows) {
    if (!row.need && !row.ups) continue;
    const sh = r.cost.shares.find((x) => x.itemId === row.item.id);
    const vals = [row.item.name || "—", `${fmt(row.w)}×${fmt(row.h)}`, String(row.need), String(row.ups), s.fill && row.extra > 0 ? `${row.get} (+${row.extra})` : String(row.get), sh ? money(sh.perPiece) : "-"];
    vals.forEach((v, i) => T(v, cols[i] + 4, y, { size: 8, color: INK }));
    doc.setDrawColor(...LINE); doc.line(m, y + 5, m + cw, y + 5);
    y += 16;
  }
  return y - y0;
}

/** Height estimate for drawGangBody (page-break planning). */
export const gangBodyHeight = (r: GangResult) => 70 + 16 * (r.rows.length + 1);
