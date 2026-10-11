// Job cost sheet → A4 PDF (Bangla-safe). Supports multiple segments + grand total.
import { txPdf } from "@/lib/autoTx";
import jsPDF from "jspdf";
import { drawText, splitText, ensureBnFont } from "@/lib/quotation/pdfText";
import { BRAND_NAME, BRAND_PHONE, BRAND_ADDRESS } from "@/lib/quotation";
import { cutPlanSentence, type CostResult } from "./engine";
import { modeLabel, type PrintMode, type SidesResult } from "./sides";
import type { FoldKind, TriFoldStyle } from "./segment";
import { sellingPrice } from "./selling";
import { readUnit } from "@/lib/units";
import { formatIn, UNIT_LABEL_SHORT } from "@/lib/units";
import { foldLayout } from "./fold";

export type JobPdfSegment = {
  name: string;
  qty: number;
  prodW: number;
  prodH: number;
  sheetW: number;
  sheetH: number;
  sheetPrice: number;
  machineW: number;
  machineH: number;
  pieceW: number;
  pieceH: number;
  parts: number;
  cutsX: number;
  cutsY: number;
  upsPerPiece: number;
  upsPerSheet: number;
  cost: CostResult;
  profitPct?: string;
  extraPct?: string;
  mode?: PrintMode;
  colorsFront?: number;
  colorsBack?: number;
  sides?: SidesResult | null;
  effectivePlateCount?: number;
  effectiveImpressions?: number;
  kind?: "print" | "material" | "cost" | "gang" | "diary" | "box"; // gang parts draw via `draw`
  foldKind?: FoldKind;
  triFoldStyle?: TriFoldStyle;
  foldInset?: number;
  /** "Best 3 ways" comparison rows (informational; cheapest first, best flag = picked plan's method). */
  topPlans?: { pieceW: number; pieceH: number; parts: number; method: PrintMode; sheets: number; plates: number; total: number; best: boolean }[];
  /** optional custom drawing (e.g. magazine forma) — replaces the cut plan blocks; returns height used */
  draw?: (doc: jsPDF, x: number, y: number, w: number) => number;
  /** estimated height of `draw` for page breaks */
  drawH?: number;
};

export type JobPdfInput = {
  bn: boolean;
  jobName: string;
  copies?: number;
  segments: JobPdfSegment[];
  profitPct?: string;
  extraPct?: string;
};

const BRAND: [number, number, number] = [107, 36, 247];
const INK: [number, number, number] = [24, 24, 34];
const MUTED: [number, number, number] = [110, 110, 128];
const SOFT: [number, number, number] = [244, 243, 252];
const LINE: [number, number, number] = [226, 226, 236];
const WHITE: [number, number, number] = [255, 255, 255];

const money = (n: number) =>
  `Tk ${n.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;

export async function buildJobPDF(i: JobPdfInput): Promise<jsPDF> {
  await ensureBnFont();
  const bn = i.bn;
  const doc = new jsPDF({ unit: "pt", format: "a4", orientation: "portrait" });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 40;
  const contentW = pageW - margin * 2;
  const T = (t: string, x: number, y: number, o?: Parameters<typeof drawText>[4]) =>
    drawText(doc, txPdf(t), x, y, o);

  // Header
  doc.setFillColor(...BRAND);
  doc.rect(0, 0, pageW, 6, "F");
  T(BRAND_NAME, margin, 40, { size: 15, bold: true, color: BRAND });
  T(`${BRAND_ADDRESS}  |  ${BRAND_PHONE}`, margin, 54, { size: 8, color: MUTED });

  doc.setFillColor(...SOFT);
  doc.roundedRect(pageW - margin - 190, 24, 190, 52, 8, 8, "F");
  T(bn ? "কস্ট শিট" : "COST SHEET", pageW - margin - 14, 44, {
    size: 13, bold: true, color: BRAND, align: "right",
  });
  T(new Date().toLocaleDateString("en-GB"), pageW - margin - 14, 62, {
    size: 9, bold: true, color: INK, align: "right",
  });

  let y = 92;

  T(i.jobName || (bn ? "প্রিন্টিং জব" : "Printing job"), margin, y, {
    size: 12, bold: true, color: INK,
  });
  y += 18;

  const ensure = (need: number) => {
    if (y + need > pageH - 60) {
      doc.addPage();
      y = 56;
    }
  };

  i.segments.forEach((sg, sIdx) => {
    const _u = readUnit();
    const U = UNIT_LABEL_SHORT[_u];
    const f = (n: number) => formatIn(n, _u);
    if (sIdx > 0) {
      doc.addPage();
      y = 56;
    }

    // Segment title
    doc.setFillColor(...BRAND);
    doc.roundedRect(margin, y, contentW, 22, 6, 6, "F");
    T(
      `${sIdx + 1}. ${sg.name}`,
      margin + 12, y + 15,
      { size: 10, bold: true, color: WHITE },
    );
    y += 32;

    if (sg.draw) {
      ensure(sg.drawH ?? 200);
      y += sg.draw(doc, margin, y, contentW) + 10;
    } else if ((sg.kind ?? "print") === "print") {
    // Segment details
    const rows: [string, string][] = [
      [bn ? "কোয়ান্টিটি" : "Quantity", `${sg.qty}`],
      [bn ? "প্রোডাক্ট সাইজ" : "Product size", `${f(sg.prodW)} x ${f(sg.prodH)} ${U}`],
      [bn ? "শিট" : "Sheet", `${f(sg.sheetW)} x ${f(sg.sheetH)} ${U}  @ ${money(sg.sheetPrice)}`],
      [bn ? "প্রিন্ট এরিয়া" : "Print area", `${f(sg.machineW)} x ${f(sg.machineH)} ${U}`],
      [bn ? "টুকরা" : "Cut piece", `${sg.parts} x (${f(sg.pieceW)} x ${f(sg.pieceH)} ${U})`],
      [bn ? "ছাপার পদ্ধতি" : "Print method", modeLabel(sg.mode ?? "single", bn)],
      [bn ? "রং ও প্লেট" : "Colors and plates", `${sg.colorsFront ?? 0}${sg.mode === "single" ? "" : ` + ${sg.colorsBack ?? sg.colorsFront ?? 0}`} colors → ${sg.effectivePlateCount ?? sg.sides?.plates ?? 0} plates`],
      [bn ? "ছাপা (প্রতি রং প্রতি 1000)" : "Printing (per colour per 1000)", (() => { const pl = sg.effectivePlateCount ?? sg.sides?.plates ?? 0; const im = sg.effectiveImpressions ?? sg.sides?.impressions ?? 0; const k = pl > 0 ? Math.round(im / pl) : 0; return bn ? `${pl} প্লেট × ${k} হাজার = ${im} বার রেট` : `${pl} plates × ${k} thousand = ${im} × rate`; })()],
    ];
    const boxH = 26 + rows.length * 14 + 8;
    ensure(boxH);
    doc.setDrawColor(...LINE);
    doc.setFillColor(252, 252, 255);
    doc.roundedRect(margin, y, contentW, boxH, 8, 8, "FD");
    T(bn ? "কাজের তথ্য" : "JOB DETAILS", margin + 16, y + 18, {
      size: 8, bold: true, color: BRAND,
    });
    let ry = y + 36;
    rows.forEach(([k, v]) => {
      T(k, margin + 16, ry, { size: 8.5, color: MUTED });
      T(v, margin + 130, ry, { size: 9, color: INK });
      ry += 14;
    });
    y += boxH + 16;

    // Plan strip
    const stats: [string, string][] = [
      [bn ? "প্রতি কাটা শিটে প্রোডাক্ট" : "Products per cut sheet", `${sg.upsPerPiece}`],
      [bn ? "মেশিনে ছাপার শিট" : "Press sheets", `${sg.cost.cutPieces}`],
      [bn ? "বাজারের ফুল শিট লাগবে" : "Full sheets needed", `${sg.cost.totalSheets}`],
      [bn ? "মেশিনে মোট চালানো" : "Total press passes", `${sg.sides?.passes ?? sg.cost.cutPieces}`],
      [bn ? "মোট প্লেট" : "Total plates", `${sg.effectivePlateCount ?? sg.sides?.plates ?? 0}`],
      [bn ? "প্রতি প্লেট ছাপা" : "Per plate", (() => { const pl = sg.effectivePlateCount ?? sg.sides?.plates ?? 0; const im = sg.effectiveImpressions ?? sg.sides?.impressions ?? 0; return `${pl > 0 ? Math.round(im / pl) : 0} ${bn ? "হাজার" : "thousand"}`; })()],
    ];
    const cols = 3;
    const rowsN = Math.ceil(stats.length / cols);
    const cw = contentW / cols;
    const statsH = rowsN * 42;
    ensure(statsH);
    doc.setFillColor(...SOFT);
    doc.roundedRect(margin, y, contentW, statsH, 8, 8, "F");
    stats.forEach(([k, v], idx) => {
      const row = Math.floor(idx / cols);
      const col = idx % cols;
      const cx = margin + cw * col + cw / 2;
      const sy = y + row * 42;
      T(k, cx, sy + 16, { size: 7.5, color: MUTED, align: "center" });
      T(v, cx, sy + 33, { size: 12, bold: true, color: INK, align: "center" });
    });
    y += statsH + 14;

    // Cutting instruction
    const cutLine = cutPlanSentence(
      sg.sheetW, sg.sheetH,
      {
        cutsX: sg.cutsX, cutsY: sg.cutsY, parts: sg.parts,
        pieceW: sg.pieceW, pieceH: sg.pieceH,
        upsPerPiece: sg.upsPerPiece, upsPerSheet: sg.upsPerSheet,
      },
      bn, true,
    );
    const cutLines = splitText(doc, cutLine, contentW - 32, { size: 9, bold: true });
    const cutH = 20 + cutLines.length * 12;
    ensure(cutH);
    doc.setDrawColor(...BRAND);
    doc.setFillColor(250, 249, 255);
    doc.roundedRect(margin, y, contentW, cutH, 8, 8, "FD");
    T(bn ? "কাটার নির্দেশ" : "CUTTING INSTRUCTION", margin + 16, y + 14, {
      size: 7.5, bold: true, color: BRAND,
    });
    cutLines.forEach((ln, k) =>
      T(ln, margin + 16, y + 28 + k * 12, { size: 9, bold: true, color: INK }),
    );
    y += cutH + 18;

    // Other good ways on this machine (top-3 comparison) — informational only.
    const tp = (sg.topPlans ?? []).filter((t) => !t.best).slice(0, 2);
    if (tp.length) {
      const altLines = tp.map((t) =>
        `${bn ? "অন্য উপায়" : "Also possible"}: ${t.method === "single" ? (bn ? "1 পাশ" : "one side") : t.method === "b2b" ? (bn ? "জুরি" : "jury") : (bn ? "ব্যাক টু ব্যাক" : "back-to-back")} — ${t.pieceW}×${t.pieceH}" → ${t.parts} ${bn ? "ভাগ" : "parts"} · ${t.sheets.toLocaleString("en-US")} ${bn ? "ফুল শিট" : "sheets"} · ${t.plates} ${bn ? "প্লেট" : "plates"} · ${money(t.total)}`);
      ensure(14 + altLines.length * 12 + 10);
      altLines.forEach((l, k) => T(l, margin + 16, y + 12 + k * 12, { size: 8, color: MUTED }));
      y += 14 + altLines.length * 12 + 10;
    }

    if (sg.foldKind && sg.foldKind !== "flat") {
      const tri = sg.foldKind === "trifold";
      const eight = sg.foldKind === "fourfold8";
      const roll = (tri || eight) && (sg.triFoldStyle ?? "roll") === "roll";
      const inset = Math.max(0, Math.min(sg.foldInset ?? 0.12, sg.prodW / ((eight ? 4 : 3) + 1)));
      const layout = foldLayout(sg.foldKind, sg.prodW, sg.triFoldStyle, inset);
      const widths = layout.widths;
      const outside = eight ? layout.outside : tri
        ? (bn ? ["ভেতরে ঢোকে", "পেছনের কভার", "সামনের কভার"] : ["Fold-in", "Back cover", "Front cover"])
        : (bn ? ["পৃষ্ঠা 4 · পেছনের কভার", "পৃষ্ঠা 1 · সামনের কভার"] : ["Page 4 · Back cover", "Page 1 · Front cover"]);
      const inside = eight ? layout.inside : tri
        ? (bn ? ["ভেতর 1", "ভেতর 2", "ভেতর 3"] : ["Inside 1", "Inside 2", "Inside 3"])
        : (bn ? ["পৃষ্ঠা 2 · ভেতর-বাম", "পৃষ্ঠা 3 · ভেতর-ডান"] : ["Page 2 · Inside left", "Page 3 · Inside right"]);
      ensure(126);
      T(eight ? (bn ? `4 প্যানেল · 8 পৃষ্ঠা · ${roll ? "রোল/প্যারালাল" : "জিগজ্যাগ"}` : `4 panels · 8 pages · ${roll ? "Roll/parallel" : "Z-fold"}`) : tri ? (bn ? `ট্রাই-ফোল্ড · ${roll ? "রোল-ফোল্ড" : "Z-fold"}` : `Tri-fold · ${roll ? "Roll fold" : "Z-fold"}`) : (bn ? "বাই-ফোল্ড · 4 পৃষ্ঠা" : "Bi-fold · 4 pages"), margin, y, { size: 8, bold: true, color: BRAND });
      const gy = y + 10;
      const total = widths.reduce((a, n) => a + n, 0) || 1;
      const drawFace = (labels: string[], faceY: number, faceName: string) => {
        T(faceName, margin, faceY - 3, { size: 6.5, color: MUTED });
        let gx = margin;
        widths.forEach((pw, idx) => {
          const gw = contentW * pw / total;
          doc.setDrawColor(...BRAND); doc.setFillColor(...SOFT); doc.rect(gx, faceY, gw, 32, "FD");
          T(labels[idx] ?? "", gx + gw / 2, faceY + 13, { size: 6.5, bold: true, color: INK, align: "center" });
          T(`${formatIn(pw, readUnit())} ${U}`, gx + gw / 2, faceY + 25, { size: 6, color: MUTED, align: "center" });
          gx += gw;
        });
      };
      drawFace(outside, gy + 7, bn ? "বাইরের পাশ" : "Outside");
      drawFace(inside, gy + 54, bn ? "ভেতরের পাশ" : "Inside");
      T(bn ? "একই গ্রিপার দিক" : "Same gripper edge", margin + contentW / 2, gy + 94, { size: 7, color: MUTED, align: "center" });
      y += 126;
    }
    }

    // Steps table
    const amtRight = pageW - margin - 12;
    const drawHead = () => {
      doc.setFillColor(...BRAND);
      doc.roundedRect(margin, y, contentW, 24, 6, 6, "F");
      doc.rect(margin, y + 12, contentW, 12, "F");
      T("#", margin + 12, y + 16, { size: 8, bold: true, color: WHITE });
      T(bn ? "বিবরণ" : "DESCRIPTION", margin + 30, y + 16, { size: 8, bold: true, color: WHITE });
      T(bn ? "হিসাব" : "FORMULA", margin + 230, y + 16, { size: 8, bold: true, color: WHITE });
      T(bn ? "টাকা" : "AMOUNT", amtRight, y + 16, { size: 8, bold: true, color: WHITE, align: "right" });
      y += 24;
    };
    ensure(60);
    drawHead();

    sg.cost.steps.forEach((s, idx) => {
      const label = bn ? s.labelBn : s.labelEn;
      const nameLines = splitText(doc, label, 190, { size: 9 });
      const formLines = splitText(doc, s.formula, 190, { size: 8.5 });
      const rowH = Math.max(22, Math.max(nameLines.length, formLines.length) * 12 + 10);
      if (y + rowH > pageH - 120) {
        doc.addPage();
        y = 56;
        drawHead();
      }
      if (idx % 2 === 1) {
        doc.setFillColor(249, 249, 253);
        doc.rect(margin, y, contentW, rowH, "F");
      }
      T(`${idx + 1}`, margin + 12, y + 14, { size: 8.5, color: MUTED });
      nameLines.forEach((ln, k) => T(ln, margin + 30, y + 14 + k * 12, { size: 9, color: INK }));
      formLines.forEach((ln, k) =>
        T(ln, margin + 230, y + 14 + k * 12, { size: 8.5, color: MUTED }),
      );
      T(s.isMoney ? money(s.value) : `${s.value}`, amtRight, y + 14, {
        size: 9, bold: true, color: INK, align: "right",
      });
      doc.setDrawColor(238, 238, 246);
      doc.line(margin + 6, y + rowH, pageW - margin - 6, y + rowH);
      y += rowH;
    });

    y += 14;

    // Segment subtotal
    const totW = 264;
    const totX = pageW - margin - totW;
    ensure(56);
    doc.setFillColor(...SOFT);
    doc.roundedRect(totX, y, totW, 50, 8, 8, "F");
    T(bn ? "সেগমেন্টের মোট" : "Segment total", totX + 16, y + 20, { size: 9, color: MUTED });
    T(money(sg.cost.grandTotal), totX + totW - 16, y + 20, {
      size: 11, bold: true, color: INK, align: "right",
    });
    T(bn ? "প্রতি পিস" : "Per piece", totX + 16, y + 38, { size: 9, color: MUTED });
    T(money(sg.cost.perPiece), totX + totW - 16, y + 38, {
      size: 10, bold: true, color: INK, align: "right",
    });
    y += 50 + 18;
  });

  // ── Grand total across segments
  const grand = i.segments.reduce((a, s) => a + s.cost.grandTotal, 0);
  const sheets = i.segments.reduce((a, s) => a + s.cost.totalSheets, 0);
  const rowH = 18;
  const needed = 70 + i.segments.length * rowH + 60;
  if (y + needed > pageH - 60) {
    doc.addPage();
    y = 56;
  }

  doc.setFillColor(...BRAND);
  doc.roundedRect(margin, y, contentW, 22, 6, 6, "F");
  T(bn ? "সব সেগমেন্ট মিলিয়ে টোটাল" : "ALL SEGMENTS — TOTAL", margin + 12, y + 15, {
    size: 9.5, bold: true, color: WHITE,
  });
  y += 32;

  const colSheet = margin + contentW * 0.5;
  const colTotal = pageW - margin - 12;
  T(bn ? "সেগমেন্ট" : "Segment", margin + 12, y, { size: 8, color: MUTED });
  T(bn ? "ফুল শিট" : "Full sheets", colSheet, y, { size: 8, color: MUTED, align: "right" });
  T(bn ? "মোট" : "Total", colTotal, y, { size: 8, color: MUTED, align: "right" });
  y += 6;
  doc.setDrawColor(...LINE);
  doc.line(margin + 6, y, pageW - margin - 6, y);
  y += 14;

  i.segments.forEach((sg) => {
    T(sg.name, margin + 12, y, { size: 9, color: INK });
    T(`${sg.cost.totalSheets}`, colSheet, y, { size: 9, color: INK, align: "right" });
    T(money(sg.cost.grandTotal), colTotal, y, { size: 9, bold: true, color: INK, align: "right" });
    y += rowH;
  });

  y += 4;
  doc.setFillColor(...SOFT);
  doc.roundedRect(margin, y, contentW, 52, 8, 8, "F");
  doc.setFillColor(...BRAND);
  doc.roundedRect(margin + 6, y + 8, contentW - 12, 34, 7, 7, "F");
  T(bn ? "সর্বমোট" : "GRAND TOTAL", margin + 20, y + 30, { size: 10, bold: true, color: WHITE });
  T(
    `${bn ? "ফুল শিট" : "Full sheets"}: ${sheets}`,
    margin + contentW / 2, y + 30,
    { size: 9, bold: true, color: WHITE, align: "center" },
  );
  T(money(grand), pageW - margin - 20, y + 30, {
    size: 13, bold: true, color: WHITE, align: "right",
  });
  y += 52;

  if (i.copies && i.copies > 0) {
    y += 16;
    T(`${bn ? "প্রতি কপি" : "Per copy"} (${i.copies})`, margin + 12, y, { size: 9, color: MUTED });
    T(money(grand / i.copies), pageW - margin - 12, y, {
      size: 11, bold: true, color: INK, align: "right",
    });
  }
  const sold = i.profitPct !== undefined || i.extraPct !== undefined
    ? sellingPrice(grand, i.profitPct, i.extraPct)
    : i.segments.reduce((sum, sg) => sum + sellingPrice(sg.cost.grandTotal, sg.profitPct, sg.extraPct), 0);
  if (Math.abs(sold - grand) > 0.001) {
    y += 20;
    ensure(30);
    T(bn ? "বিক্রি দাম (লাভ ও বাড়তি % সহ)" : "Selling price (profit and extra %)", margin + 12, y, { size: 9, color: MUTED });
    T(money(sold), pageW - margin - 12, y, { size: 11, bold: true, color: BRAND, align: "right" });
  }

  // Footer
  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    doc.setFillColor(...BRAND);
    doc.rect(0, pageH - 20, pageW, 20, "F");
    T(`${BRAND_NAME} | ${BRAND_PHONE}`, margin, pageH - 7, { size: 7.5, color: WHITE });
    T(`Page ${p} / ${pages}`, pageW - margin, pageH - 7, {
      size: 7.5, color: WHITE, align: "right",
    });
  }

  return doc;
}
