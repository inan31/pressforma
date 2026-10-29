import UnitToggle from "@/components/UnitToggle";
import StoredUnitInput from "@/components/StoredUnitInput";
import { useUnit } from "@/lib/useUnit";
import { formatInWithUnit, UNIT_LABEL } from "@/lib/units";
import { useEffect, useState } from "react";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import NumField from "@/components/ui/NumField";
import { Step } from "@/components/press/StepUI";
import { calcSpine, MM_PER_IN, COVER_BLEED_MM } from "@/lib/spine";

const inputCls =
  "w-full rounded-md border border-border bg-surface px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-primary/50";
const f = (n: number, d = 2) => n.toFixed(d).replace(/\.?0+$/, "");
const both = (mm: number) => `${f(mm)} mm (${f(mm / MM_PER_IN, 3)}")`;

function Field({ label, v, set }: { label: string; v: number; set: (n: number) => void }) {
  return (
    <label className="space-y-1 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <NumField className={inputCls} value={v} onChange={set} />
    </label>
  );
}

export const SPINE_KEY = "pf-spine-v1";
export const SPINE_START = { pages: 64, gsm: 120, extra: 1 };
type SpineSaved = { pages: number; gsm: number; extra: number; pw: number; ph: number };
/** Last values the user left (even all cleared); null only on the very first visit. */
export function loadSpine(): SpineSaved | null {
  try { const o = JSON.parse(localStorage.getItem(SPINE_KEY) || "null"); return o && typeof o === "object" ? o : null; } catch { return null; }
}

export default function Spine() {
  const { lang } = useI18n();
  const bn = lang === "bn";
  const saved = loadSpine();
  const [pages, setPages] = useState(saved?.pages ?? SPINE_START.pages);
  const [gsm, setGsm] = useState(saved?.gsm ?? SPINE_START.gsm);
  const [extra, setExtra] = useState(saved?.extra ?? SPINE_START.extra);
  const { unit } = useUnit();
  const both = (mm: number) => formatInWithUnit(mm / 25.4, unit);
  const [pw, setPw] = useState(saved?.pw ?? 0);
  const [ph, setPh] = useState(saved?.ph ?? 0);
  useEffect(() => { localStorage.setItem(SPINE_KEY, JSON.stringify({ pages, gsm, extra, pw, ph })); }, [pages, gsm, extra, pw, ph]);
  const reset = () => { setPages(0); setGsm(0); setExtra(0); setPw(0); setPh(0); };
  const k = MM_PER_IN;
  const r = calcSpine({ pages, gsm, extraMm: extra, pageWmm: pw * k, pageHmm: ph * k });


  return (
    <div className="mx-auto max-w-3xl space-y-6 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">{bn ? "স্পাইন / বইয়ের কভার / পুট" : "Spine / Book cover"}</h1>
        <Button variant="outline" size="sm" onClick={reset}><RotateCcw className="h-4 w-4" /> {bn ? "রিসেট" : "Reset"}</Button>
      </div>

      <UnitToggle />
      <section className="space-y-3 rounded-lg border-2 border-border bg-card p-4">
        <Step n={1} title={bn ? "বইয়ের ভেতরের তথ্য" : "Inside of the book"} />
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label={bn ? "ভেতরের পৃষ্ঠা" : "Inside pages"} v={pages} set={setPages} />
          <Field label={bn ? "কাগজের জিএসএম" : "Paper GSM"} v={gsm} set={setGsm} />
          <label>{bn ? "বাড়তি" : "Extra"} ({UNIT_LABEL[unit]})<StoredUnitInput inchesPerUnit={1/25.4} value={String(extra)} onChange={v => setExtra(Number(v))} /></label>
        </div>
      </section>

      <section className="space-y-3 rounded-lg border-2 border-border bg-card p-4">
        <Step n={2} title={bn ? "1 পাতার মাপ (ইচ্ছা হলে)" : "One page size (optional)"}
 />
        <div className="grid gap-3 sm:grid-cols-2">
          <label>{bn ? "চওড়া" : "Width"} ({UNIT_LABEL[unit]})<StoredUnitInput value={String(pw)} onChange={v => setPw(Number(v))} /></label>
          <label>{bn ? "লম্বা" : "Height"} ({UNIT_LABEL[unit]})<StoredUnitInput value={String(ph)} onChange={v => setPh(Number(v))} /></label>
        </div>
      </section>

      <section className="space-y-3 rounded-lg border-2 border-border bg-card p-4">
        <Step n={3} title={bn ? "ফলাফল" : "Result"} />
        {!r ? (
          <p className="text-sm text-muted-foreground">{bn ? "পৃষ্ঠা আর জিএসএম লিখুন।" : "Enter pages and GSM."}</p>
        ) : (
          <div className="space-y-3 text-sm">
            <p className="font-mono text-muted-foreground">{pages} × {gsm} ÷ 2000 = {f(r.raw)} mm + {f(extra)} mm</p>
            <p className="text-xl font-bold">{bn ? "স্পাইন" : "Spine"}: {both(r.spine)}</p>
            {r.hasPage && (
              <>
                <p>{bn ? "খোলা কভার (ব্যাক + স্পাইন + কভার)" : "Open cover (back + spine + front)"}: <b>{both(r.openW)} × {both(r.openH)}</b></p>
                <p>{bn ? `চারপাশে ${COVER_BLEED_MM} মিলি কাটার বাড়তি সহ` : `With ${COVER_BLEED_MM} mm trim each side`}: <b>{both(r.withBleedW)} × {both(r.withBleedH)}</b></p>
                <div className="flex h-32 overflow-hidden rounded border-2 border-foreground/60 text-xs">
                  <div className="grid flex-1 place-items-center bg-muted">{bn ? "ব্যাক পেজ" : "Back"}</div>
                  <div className="relative flex items-center justify-center overflow-hidden border-x-2 border-dashed border-primary bg-primary/20"
                    style={{ width: `${Math.max(4, (r.spine / r.openW) * 100)}%` }}>
                    <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-90 whitespace-nowrap leading-none">{bn ? "স্পাইন" : "Spine"}</span>
                  </div>
                  <div className="grid flex-1 place-items-center bg-accent/20">{bn ? "কভার পেজ" : "Front"}</div>
                </div>
              </>
            )}
            <p className="text-xs text-muted-foreground">
              {bn ? "নোট: পিন বাইন্ডিং বইয়ে স্পাইন লাগে না, মাঝখানে শুধু ভাঁজ।" : "Note: pin-bound books need no spine, only a centre fold."}
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
