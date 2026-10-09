// Desk calendar: display-only comparison of the designer's GTO method vs the app's cheapest ways.
// Reads already-priced lines from compareDiary; never changes any calculation.
import { compareDiary, type DiaryState, type DLine } from "@/lib/diary/compute";
import { printBlocks } from "@/lib/press/sides";
import type { Machine } from "@/lib/magazine/machines";

type Row = { name: string; why: string; plates: number; blocks: number; sheets: number; total: number };
const fmt = (v: number) => Math.round(v).toLocaleString("en-US");
const num = (v: unknown) => Number(v) || 0;

const sumRow = (name: string, why: string, lines: DLine[]): Row => ({
  name, why,
  plates: lines.reduce((a, l) => a + l.plates, 0),
  blocks: lines.reduce((a, l) => a + l.printCost / Math.max(1, num(l.machine.printRate)), 0),
  sheets: lines.reduce((a, l) => a + l.fullSheets, 0),
  total: lines.reduce((a, l) => a + l.total, 0),
});

export default function CalendarCompare({ d, machines, bn }: { d: DiaryState; machines: Machine[]; bn: boolean }) {
  if (d.calendar?.kind !== "desk") return null;
  const copies = num(d.copies);
  const front = num(d.uniFront) || 1, back = num(d.uniBack) || front;
  const juri = compareDiary({ ...d, calendar: { ...d.calendar, printMethod: "juri" } }, machines);
  const b2b = compareDiary({ ...d, calendar: { ...d.calendar, printMethod: "back-to-back" } }, machines);
  const gto = machines.find((m) => /gto/i.test(m.name) || m.id === "gto");
  const rows: Row[] = [];

  const gJ = juri.find((c) => c.key === gto?.id && c.ok)?.unique?.lines;
  if (gJ?.length) {
    // Designer: full sheets Juri; leftover leaf back-to-back but empty cells left blank.
    let saved = 0;
    const designer = gJ.map((l) => {
      if (!l.wtForma) return l;
      const k = copies / Math.max(1, l.pressSheets); // blank cells -> more sheets
      const per = Math.max(front, back);
      const printCost = per * printBlocks(copies * 2, 1000) * num(l.machine.printRate);
      const paper = l.paper * k;
      saved = Math.max(0, copies - l.pressSheets);
      return { ...l, printCost, paper, fullSheets: Math.ceil(l.fullSheets * k), total: l.plateCost + printCost + paper };
    });
    rows.push(sumRow(bn ? "ডিজাইনারের পদ্ধতি (GTO)" : "Designer's way (GTO)", bn ? "পুরো শিট জুরি, শেষ পাতা ব্যাক টু ব্যাক, খালি ঘর খালি" : "Full sheets Juri, last leaf back-to-back, empty cells left blank", designer));
    rows.push(sumRow(bn ? "অ্যাপের সস্তা পদ্ধতি (GTO)" : "App's cheaper way (GTO)", saved
      ? (bn ? `শেষ শিটের খালি ঘরে একই নকশা বসানোয় ${fmt(saved)} মেশিন-শিট কম লাগবে` : `Repeating the last design in empty cells saves ${fmt(saved)} press sheets`)
      : (bn ? "ডিজাইনারের মতোই" : "Same as designer"), gJ));
  }
  for (const m of machines) {
    if (m.id === gto?.id) continue;
    const opts = [juri, b2b].map((cs) => cs.find((c) => c.key === m.id && c.ok)?.unique?.lines).filter((x): x is DLine[] => !!x?.length);
    if (!opts.length) continue;
    const best = opts.map((ls) => sumRow(m.name, "", ls)).sort((a, b) => a.total - b.total)[0];
    rows.push({ ...best, why: bn ? "বড় শিটে বেশি পাতা, প্লেট কম কিন্তু রেট বেশি" : "More leaves per sheet: fewer plates, higher rates" });
  }
  if (rows.length < 2) return null;
  const min = Math.min(...rows.map((r) => r.total));

  return (
    <div className="rounded-xl border-2 border-primary/40 bg-card p-3">
      <p className="mb-2 font-bold">{bn ? "তুলনা — কোন পদ্ধতিতে খরচ কম (শুধু দেখার জন্য)" : "Comparison — which way costs less (display only)"}</p>
      <div className="space-y-2">
        {rows.map((r, i) => (
          <div key={i} className={`rounded-lg border-2 px-3 py-2 text-sm ${r.total === min ? "border-primary bg-primary/10" : "border-border"}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <b>{r.name}</b>
              <span className="font-bold">৳{fmt(r.total)}{r.total === min && <span className="ml-2 rounded bg-primary px-2 py-0.5 text-xs text-primary-foreground">{bn ? "সবচেয়ে সস্তা" : "Cheapest"}</span>}</span>
            </div>
            <p className="text-xs">{bn ? `প্লেট ${fmt(r.plates)} · ছাপার বিল ${fmt(r.blocks)} হাজার · ফুল শিট ${fmt(r.sheets)}` : `Plates ${fmt(r.plates)} · print billed ${fmt(r.blocks)} thousand · full sheets ${fmt(r.sheets)}`}</p>
            {r.why && <p className="text-xs text-muted-foreground">{r.why}</p>}
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs text-muted-foreground">{bn ? "দাম আপনার সেটিংয়ের মেশিন রেট ও কাগজের দাম থেকে।" : "Prices use your machine rates and paper price from settings."}</p>
    </div>
  );
}
