import { pdfCur } from "@/lib/currency";
// Bangla-safe text drawing for jsPDF.
// jsPDF has no complex-script shaping, so Bengali strings are rasterised with
// the browser (which shapes them correctly) and placed as a transparent PNG.
// Latin-only strings keep using native vector text for crispness.

import type jsPDF from "jspdf";
import { txPdf } from "@/lib/autoTx";

// Scripts the built-in PDF font cannot draw: Bangla, Devanagari (Hindi), Arabic/Urdu.
const BN_RE = /[\u0980-\u09FF\u0900-\u097F\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/;
const RTL_RE = /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/;
// Also letters the built-in PDF font lacks (outside Latin-1, e.g. œ, Vietnamese/Turkish marks) after the usual swaps.
export const hasBn = (s: string) => BN_RE.test(s) || /[^\x00-\xFF]/.test(latinSafe(s));

const BN_FAMILY = '"Hind Siliguri", "Noto Sans Bengali", "Noto Sans Devanagari", "Noto Naskh Arabic", sans-serif';
// Urdu reads best in Nastaliq; chosen only when Urdu is the app language.
const familyFor = () => { try { return localStorage.getItem("pf.lang") === "ur" ? '"Noto Nastaliq Urdu", ' + BN_FAMILY : BN_FAMILY; } catch { return BN_FAMILY; } };
const SCALE = 4; // rasterisation oversampling

let fontsReady: Promise<void> | null = null;
export function ensureBnFont(): Promise<void> {
  if (!fontsReady) {
    fontsReady = (async () => {
      try {
        const f = (document as any).fonts;
        if (!f) return;
        await Promise.all([
          f.load('400 20px "Hind Siliguri"'),
          f.load('700 20px "Hind Siliguri"'),
          f.load('400 20px "Noto Sans Devanagari"', "क"),
          f.load('400 20px "Noto Naskh Arabic"', "ع"),
          f.load('400 20px "Noto Nastaliq Urdu"', "ع"),
        ]);
        await f.ready;
      } catch {
        /* ignore */
      }
    })();
  }
  return fontsReady;
}

let measureCtx: CanvasRenderingContext2D | null = null;
function ctxFor(size: number, bold: boolean) {
  if (!measureCtx) {
    const c = document.createElement("canvas");
    measureCtx = c.getContext("2d");
  }
  if (!measureCtx) return null;
  measureCtx.font = `${bold ? 700 : 400} ${size * SCALE}px ${familyFor()}`;
  return measureCtx;
}

export function bnWidth(text: string, size: number, bold = false): number {
  const ctx = ctxFor(size, bold);
  if (!ctx) return text.length * size * 0.5;
  return ctx.measureText(text).width / SCALE;
}

export type DrawOpts = {
  size?: number;
  bold?: boolean;
  color?: [number, number, number];
  align?: "left" | "right" | "center";
};

/** Width of a string in pt as it will be drawn. */
export function textWidth(doc: jsPDF, text: string, o: DrawOpts = {}): number {
  const size = o.size ?? 9;
  if (hasBn(text)) return bnWidth(text, size, o.bold);
  doc.setFont("helvetica", o.bold ? "bold" : "normal");
  doc.setFontSize(size);
  return doc.getTextWidth(text);
}

/** The built-in PDF font cannot draw these; they printed as "!'" or "ь". */
export function latinSafe(t: string): string {
  return t.replace(/\s*[→⇒➜]\s*/g, ", ").replace(/৳\s*/g, pdfCur() + " ").replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/[–—]/g, "-").replace(/…/g, "...");
}

/** Draw a single line of text (Bangla-aware). y is the baseline, like doc.text. */
export function drawText(
  doc: jsPDF,
  text: string,
  x: number,
  y: number,
  o: DrawOpts = {},
): void {
  const size = o.size ?? 9;
  const color = o.color ?? [30, 30, 40];
  const align = o.align ?? "left";
  if (!text) return;
  text = txPdf(text);

  if (!hasBn(text)) {
    text = latinSafe(text);
    doc.setFont("helvetica", o.bold ? "bold" : "normal");
    doc.setFontSize(size);
    doc.setTextColor(color[0], color[1], color[2]);
    doc.text(text, x, y, { align });
    return;
  }

  const ctx = ctxFor(size, !!o.bold);
  if (!ctx) return;
  const m = ctx.measureText(text);
  const ascent = (m.actualBoundingBoxAscent || size * SCALE * 0.8) + size * SCALE * 0.25;
  const descent = (m.actualBoundingBoxDescent || size * SCALE * 0.25) + size * SCALE * 0.25;
  const wPx = Math.max(1, Math.ceil(m.width) + SCALE * 2);
  const hPx = Math.max(1, Math.ceil(ascent + descent));

  const canvas = document.createElement("canvas");
  canvas.width = wPx;
  canvas.height = hPx;
  const c = canvas.getContext("2d");
  if (!c) return;
  c.font = `${o.bold ? 700 : 400} ${size * SCALE}px ${familyFor()}`;
  c.textBaseline = "alphabetic";
  if (RTL_RE.test(text)) { c.direction = "rtl"; c.textAlign = "right"; }
  c.fillStyle = `rgb(${color[0]},${color[1]},${color[2]})`;
  c.fillText(text, c.direction === "rtl" ? wPx - SCALE : SCALE, ascent);

  const w = wPx / SCALE;
  const h = hPx / SCALE;
  const drawX = align === "right" ? x - w : align === "center" ? x - w / 2 : x;
  const drawY = y - ascent / SCALE;
  try {
    doc.addImage(canvas.toDataURL("image/png"), "PNG", drawX, drawY, w, h);
  } catch {
    /* ignore */
  }
}

/** Wrap text to a max width, Bangla-aware. */
export function splitText(
  doc: jsPDF,
  text: string,
  maxWidth: number,
  o: DrawOpts = {},
): string[] {
  if (!text) return [];
  text = txPdf(text);
  if (!hasBn(text)) {
    text = latinSafe(text);
    doc.setFont("helvetica", o.bold ? "bold" : "normal");
    doc.setFontSize(o.size ?? 9);
    return doc.splitTextToSize(text, maxWidth) as string[];
  }
  const size = o.size ?? 9;
  const out: string[] = [];
  for (const para of text.split("\n")) {
    const words = para.split(/\s+/).filter(Boolean);
    let cur = "";
    for (const w of words) {
      const next = cur ? `${cur} ${w}` : w;
      if (bnWidth(next, size, o.bold) > maxWidth && cur) {
        out.push(cur);
        cur = w;
      } else {
        cur = next;
      }
    }
    out.push(cur);
  }
  return out.length ? out : [""];
}
