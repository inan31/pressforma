// Diary / notebook setup: repeated inner leaves (job engine, work & turn)
// + optional unique first pages (magazine-style forma picture as a guide).
// Both parts become ordinary print segments — engines stay untouched.
import { useMemo, useState } from "react";
import { BookOpen } from "lucide-react";
import FormaSheet from "@/components/magazine/FormaSheet";
import type { Block, Piece } from "@/lib/magazine/forma";
import { newSegment, num, type SegmentState } from "@/lib/press/segment";

type Props = {
  bn: boolean;
  onBuild: (segments: SegmentState[]) => void;
};

const gridFor = (pages: number): { cols: number; rows: number } =>
  pages <= 4 ? { cols: 2, rows: 1 } : pages <= 8 ? { cols: 2, rows: 2 } : { cols: 4, rows: 2 };

export default function DiarySetup({ bn, onBuild }: Props) {
  const [prodW, setProdW] = useState("");
  const [prodH, setProdH] = useState("");
  const [leaves, setLeaves] = useState("");
  const [copies, setCopies] = useState("");
  const [uniquePages, setUniquePages] = useState("0");

  const leavesN = num(leaves);
  const copiesN = num(copies);
  const uniqueN = num(uniquePages);
  const ready = num(prodW) > 0 && num(prodH) > 0 && leavesN > 0 && copiesN > 0;

  const forma = useMemo(() => {
    if (uniqueN <= 0 || num(prodW) <= 0 || num(prodH) <= 0) return null;
    const { cols, rows } = gridFor(uniqueN);
    const w = num(prodW), h = num(prodH);
    const block: Block = { cols, rows, cellW: w, cellH: h, w: w * cols, h: h * rows };
    const piece: Piece = { cutsX: 0, cutsY: 0, parts: 1, pieceW: block.w, pieceH: block.h };
    return { block, piece, size: uniqueN };
  }, [uniqueN, prodW, prodH]);

  const build = () => {
    if (!ready) return;
    const inner = newSegment(bn ? "ভেতরের পাতা (সব একই ছাপা)" : "Inner leaves (same print)");
    inner.prodW = prodW;
    inner.prodH = prodH;
    inner.qty = String(leavesN * copiesN);
    inner.printMode = "wt";
    inner.colorsFront = inner.colorsFront || "1";
    inner.colorsBack = inner.colorsBack || "1";
    const segs = [inner];
    if (uniqueN > 0) {
      const uni = newSegment(bn ? `আলাদা পৃষ্ঠা (প্রথম ${uniqueN} পৃষ্ঠা)` : `Unique first ${uniqueN} pages`);
      uni.prodW = prodW;
      uni.prodH = prodH;
      uni.qty = String(copiesN * (uniqueN / 2));
      uni.printMode = "b2b";
      segs.push(uni);
    }
    onBuild(segs);
  };

  const inp = "w-full rounded-md border-2 border-border bg-background px-2.5 py-2 text-base outline-none focus:border-primary";
  return (
    <section className="mb-8 overflow-hidden rounded-2xl border-[3px] border-primary/50 bg-card shadow-[0_2px_6px_hsl(var(--foreground)/0.08)]">
      <div className="border-b-2 border-primary/30 bg-primary/10 px-4 py-3">
        <h2 className="flex items-center gap-2 text-lg font-bold text-foreground">
          <BookOpen className="h-5 w-5 text-primary" />
          {bn ? "ডাইরির হিসাব তৈরি করুন" : "Set up the diary"}
        </h2>
        <p className="text-sm text-muted-foreground">
          {bn
            ? "পাতার মাপ, পাতা আর কপি লিখে বোতাম চাপুন — নিচে ছাপার অংশগুলো নিজে তৈরি হয়ে যাবে, সেখানে কাগজ·মেশিন·দাম বসাবেন।"
            : "Enter size, leaves and copies — the print parts below are created for you."}
        </p>
      </div>
      <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
        <label className="block">
          <span className="mb-1 block text-sm font-semibold">{bn ? "পাতার চওড়া" : "Leaf width"}</span>
          <input className={inp} inputMode="decimal" value={prodW} placeholder={bn ? "যেমন: 5.5" : "e.g. 5.5"}
            onChange={(e) => setProdW(e.target.value.replace(/[^\d.]/g, ""))} />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-semibold">{bn ? "পাতার লম্বা" : "Leaf height"}</span>
          <input className={inp} inputMode="decimal" value={prodH} placeholder={bn ? "যেমন: 8.5" : "e.g. 8.5"}
            onChange={(e) => setProdH(e.target.value.replace(/[^\d.]/g, ""))} />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-semibold">{bn ? "মোট পাতা (একই ছাপা)" : "Leaves (same print)"}</span>
          <input className={inp} inputMode="decimal" value={leaves} placeholder={bn ? "যেমন: 25" : "e.g. 25"}
            onChange={(e) => setLeaves(e.target.value.replace(/[^\d.]/g, ""))} />
          {leavesN > 0 && <span className="mt-1 block text-xs text-muted-foreground">{bn ? `মোট পৃষ্ঠা ${leavesN * 2}` : `Total pages ${leavesN * 2}`}</span>}
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-semibold">{bn ? "কপি (কত ডাইরি)" : "Copies"}</span>
          <input className={inp} inputMode="decimal" value={copies} placeholder={bn ? "যেমন: 250" : "e.g. 250"}
            onChange={(e) => setCopies(e.target.value.replace(/[^\d.]/g, ""))} />
          {ready && <span className="mt-1 block text-xs text-muted-foreground">{bn ? `ছাপা হবে ${leavesN * copiesN} পাতা` : `${leavesN * copiesN} leaves to print`}</span>}
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-semibold">{bn ? "আলাদা পৃষ্ঠা (শুরুতে)" : "Unique first pages"}</span>
          <select className={inp} value={uniquePages} onChange={(e) => setUniquePages(e.target.value)}>
            {[0, 4, 8, 16].map((p) => (
              <option key={p} value={p}>{p === 0 ? (bn ? "নেই" : "None") : bn ? `${p} পৃষ্ঠা` : `${p} pages`}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-3 px-4 pb-4">
        <button type="button" onClick={build} disabled={!ready}
          className="rounded-lg bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground hover:bg-primary/90 disabled:opacity-40">
          {bn ? "ছাপার অংশ তৈরি করুন" : "Create print parts"}
        </button>
        <p className="text-xs text-muted-foreground">
          {bn
            ? "ভেতরের পাতা work-and-turn (দুই পাস) ধরা হবে; আলাদা পৃষ্ঠা থাকলে সেটা ব্যাক-টু-ব্যাক।"
            : "Inner leaves use work & turn; unique pages use back-to-back."}
        </p>
      </div>
      {forma && (
        <div className="border-t-2 border-dashed border-foreground/20 bg-muted/40 p-4">
          <p className="mb-2 text-sm font-semibold">{bn ? `আলাদা পৃষ্ঠার ফর্মা (${forma.size} পৃষ্ঠা) — শুধু বোঝার জন্য` : `Unique pages forma (${forma.size}) — guide only`}</p>
          <FormaSheet size={forma.size} block={forma.block} piece={forma.piece} small />
        </div>
      )}
    </section>
  );
}
