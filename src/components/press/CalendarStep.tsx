// Calendar step 1 — asks calendar questions and stores them in DiaryState.calendar.
// Pricing is the diary engine (calendarApply maps months to unique leaves); nothing new is calculated here.
import PresetSelect from "@/components/press/PresetSelect";
import { StepBox } from "@/components/press/StepUI";
import { useUnit } from "@/lib/useUnit";
import { formatIn, UNIT_LABEL_SHORT } from "@/lib/units";
import { usePresetLists } from "@/lib/settings/presets";
import { DESK_MONTH_CHOICES, calendarApply, deskCalendarSides, deskCalendarTitle, deskMonthsPerSide, deskSheetCount, diaryFacts, emptyCalendar, emptyInsert, type CalendarOpts, type DiaryState } from "@/lib/diary/compute";

const clean = (v: string) => v.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))).replace(/[^\d.]/g, "");

export default function CalendarStep({ d, set, bn }: { d: DiaryState; set: (p: Partial<DiaryState>) => void; bn: boolean }) {
  const { sizes } = usePresetLists();
  const c: CalendarOpts = { ...emptyCalendar(), ...(d.calendar ?? {}) };
  const setC = (p: Partial<CalendarOpts>) => {
    const nc = { ...c, ...p };
    const patch: Partial<DiaryState> = { calendar: nc };
    if (p.top === "other" && !(d.inserts ?? []).length) patch.inserts = [{ ...emptyInsert(d), name: bn ? "টপ শিট" : "Top sheet", pages: "1", back: "0" }];
    if (p.top && p.top !== "other") patch.inserts = [];
    set(patch);
  };
  const f = diaryFacts(d);
  const a = calendarApply(d);
  const inp = "h-10 w-24 rounded-md border-2 border-border bg-background px-2.5 text-base text-foreground outline-none focus:border-primary";
  const chip = (on: boolean) => `rounded-xl border-2 px-3 py-2 text-left text-sm ${on ? "border-primary bg-primary/10 font-bold" : "border-border bg-background hover:bg-muted/50"}`;
  const leaves = Math.max(0, Math.floor(Number(c.leaves) || 0));
  const months = c.sides === "both" ? leaves * 2 : leaves;
  const desk = c.kind === "desk";
  const deskM = deskMonthsPerSide(c);
  const deskSheets = deskSheetCount(c);
  const deskSidesList = desk ? deskCalendarSides(c) : [];
  /** Sheet count for a months-per-side choice with the current cover/year ticks. */
  const sheetsFor = (m: number) => Math.ceil(((c.deskCover !== false ? 1 : 0) + Math.ceil(12 / m) * 2 + (c.deskYear !== false ? 1 : 0)) / 2);

  return (
    <StepBox n={1} title={bn ? "ক্যালেন্ডারের তথ্য" : "Calendar details"} hint={bn ? "ধরন, মাপ, কপি, কয় পাতা, সামনে-পিছনে আর টপ শিট দিন" : "Type, size, copies, leaves, sides and top sheet"}>
      <div className="space-y-4">
        <div>
          <p className="mb-1 text-sm font-semibold">{bn ? "কোন ক্যালেন্ডার?" : "Which calendar?"}</p>
          <div className="grid gap-2 sm:grid-cols-2">
            <button type="button" className={chip(c.kind === "wall")} onClick={() => setC({ kind: "wall" })}>{bn ? "ওয়াল ক্যালেন্ডার (দেয়ালে ঝোলানো)" : "Wall calendar"}</button>
            <button type="button" className={chip(c.kind === "desk")} onClick={() => { const m = deskMonthsPerSide({ ...c, kind: "desk" }); set({ picked: "", inserts: [], calendar: { ...c, kind: "desk", deskMonths: c.deskMonths ?? (m === 0 ? "custom" : String(m)), sides: "both", top: "none", printMethod: undefined } }); }}>{bn ? "ডেস্ক ক্যালেন্ডার (টেবিলে দাঁড়ানো)" : "Desk calendar"}</button>
          </div>
        </div>

        {desk && <div className="space-y-3">
          <div>
            <p className="mb-1 text-sm font-semibold">{bn ? "এক পাশে কয়টা মাস থাকবে?" : "How many months on one side?"}</p>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {DESK_MONTH_CHOICES.map((m) => (
                <button key={m} type="button" className={chip(deskM === m)} onClick={() => setC({ deskMonths: String(m) })}>
                  <span className="block">{bn ? `${m} মাস` : `${m} month${m > 1 ? "s" : ""}`}</span>
                  <span className="block text-xs font-normal text-muted-foreground">{bn ? `${sheetsFor(m)} শিট` : `${sheetsFor(m)} sheets`}</span>
                </button>
              ))}
              <button type="button" className={chip(deskM === 0)} onClick={() => setC({ deskMonths: "custom", deskSheets: c.deskSheets ?? String(deskSheets) })}>
                <span className="block">{bn ? "নিজে দিন" : "Custom"}</span>
                <span className="block text-xs font-normal text-muted-foreground">{bn ? "শিট সংখ্যা" : "sheet count"}</span>
              </button>
            </div>
          </div>
          {deskM === 0 ? (
            <label className="flex flex-col gap-1 text-xs text-muted-foreground">{bn ? "কয়টা শিট (রিংয়ে মোট শিট)?" : "How many sheets (on the ring)?"}
              <input className={inp} inputMode="numeric" value={c.deskSheets ?? ""} placeholder="10" onChange={(e) => setC({ deskSheets: clean(e.target.value).replace(/\..*/, "") })} />
            </label>
          ) : (
            <div className="flex flex-wrap gap-4 text-sm">
              <label className="flex items-center gap-2"><input type="checkbox" className="h-4 w-4" checked={c.deskCover !== false} onChange={(e) => setC({ deskCover: e.target.checked })} />{bn ? "শুরুতে কভার পাতা আছে" : "Cover side at the start"}</label>
              <label className="flex items-center gap-2"><input type="checkbox" className="h-4 w-4" checked={c.deskYear !== false} onChange={(e) => setC({ deskYear: e.target.checked })} />{bn ? "শেষে বছরের পাতা আছে" : "Year page at the end"}</label>
            </div>
          )}
          <p className="text-xs text-muted-foreground">
            {deskM === 0
              ? (bn ? `প্রতিটি শিটের সামনে-পিছনে আলাদা নকশা ধরা হবে — মোট ${deskSheets * 2}টি ছাপার দিক।` : `Each sheet's front and back are separate designs — ${deskSheets * 2} printed sides in all.`)
              : (bn ? `প্রতিটি মাসের নকশা দুবার থাকবে, যাতে টেবিলের দুই দিকের লোকই দেখতে পায়। ক্রম: ${deskSidesList.map((x) => x.bn).join(" → ")}` : `Each month design appears twice so both sides of the desk can see it. Order: ${deskSidesList.map((x) => x.en).join(" -> ")}`)}
            {deskM > 0 && deskSidesList.length % 2 === 1 && (bn ? " · শেষ শিটের পিছন খালি থাকবে।" : " · The last sheet's back stays blank.")}
          </p>
        </div>}

        <div className="flex flex-wrap items-end gap-3">
          <PresetSelect label={bn ? "পাতার মাপ — প্রচলিত মাপ" : "Page size — common sizes"} options={sizes.map((z) => ({ id: z.id, label: z.name, w: z.w, h: z.h }))}
            w={d.pageW} h={d.pageH} onPick={(o) => set({ pageW: String(o.w), pageH: String(o.h) })}
            onW={(v) => set({ pageW: clean(v) })} onH={(v) => set({ pageH: clean(v) })} />
          <label className="flex flex-col gap-1 text-xs text-muted-foreground">{bn ? "কপি (কত ক্যালেন্ডার)" : "Copies"}
            <input className={inp} inputMode="decimal" value={d.copies} placeholder="1000" onChange={(e) => set({ copies: clean(e.target.value) })} />
          </label>
        </div>

        {!desk && <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-xs text-muted-foreground">{bn ? "কয় পাতা (টপ শিট ছাড়া)?" : "How many leaves (without top sheet)?"}
            <input className={inp} inputMode="numeric" value={c.leaves} placeholder="6" onChange={(e) => setC({ leaves: clean(e.target.value) })} />
          </label>
          <div className="flex flex-wrap gap-1 pb-1">
            {[1, 3, 4, 6, 12].map((p) => (
              <button key={p} type="button" onClick={() => setC({ leaves: String(p) })}
                className={`rounded border-2 px-3 py-1 text-sm font-semibold ${leaves === p ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background"}`}>{p}</button>
            ))}
          </div>
        </div>}

        {!desk && <div>
          <p className="mb-1 text-sm font-semibold">{bn ? "ছাপা কোন দিকে?" : "Printed on which sides?"}</p>
          <div className="grid gap-2 sm:grid-cols-2">
            <button type="button" className={chip(c.sides === "one")} onClick={() => setC({ sides: "one" })}>
              <span className="block">{bn ? "শুধু সামনে" : "Front only"}</span>
              <span className="block text-xs font-normal text-muted-foreground">{bn ? "পিছন খালি (যেমন 12 পাতায় 12 মাস)" : "Back blank (e.g. 12 leaves, 12 months)"}</span>
            </button>
            <button type="button" className={chip(c.sides === "both")} onClick={() => setC({ sides: "both" })}>
              <span className="block">{bn ? "সামনে-পিছনে দুই দিকেই" : "Front and back"}</span>
              <span className="block text-xs font-normal text-muted-foreground">{bn ? "পিছনে পরের মাস (যেমন 6 পাতায় 12 মাস)" : "Next months on the back (e.g. 6 leaves, 12 months)"}</span>
            </button>
          </div>
        </div>}

        <div className="flex flex-wrap gap-3">
          <label className="flex flex-col gap-1 text-xs text-muted-foreground">{bn ? "সামনে রং" : "Front colours"}
            <input className={`${inp} w-20`} inputMode="numeric" value={d.uniFront} placeholder="4" onChange={(e) => set({ uniFront: clean(e.target.value) })} />
          </label>
          {(desk || c.sides === "both") && <label className="flex flex-col gap-1 text-xs text-muted-foreground">{bn ? "পিছনে রং" : "Back colours"}
            <input className={`${inp} w-20`} inputMode="numeric" value={d.uniBack === "0" ? "" : d.uniBack} placeholder="4" onChange={(e) => set({ uniBack: clean(e.target.value) })} />
          </label>}
          {!desk && c.sides === "one" && <p className="self-end pb-2 text-xs text-muted-foreground">{bn ? "শুধু সামনে ছাপা, তাই পিছনের রং লাগবে না।" : "Front only, so no back colours."}</p>}
        </div>

        {(desk || c.sides === "both") && <p className="rounded-lg border-2 border-border bg-muted/40 px-3 py-2 text-xs">
          {bn ? "সামনে-পিছনে কীভাবে ছাপবেন (ব্যাক টু ব্যাক না জুরি) — আপনাকে বাছতে হবে না। নিচে প্রতিটি মেশিনে দুইভাবেই হিসাব করে সবচেয়ে সস্তাটা বাছা থাকবে; অন্যটা চাইলে সেই কার্ডে চাপুন।" : "No need to choose back-to-back or Juri — every machine is priced both ways below and the cheapest is picked; tap another card to change."}
        </p>}

        {!desk && <div>
          <p className="mb-1 text-sm font-semibold">{bn ? "উপরে টপ শিট আছে?" : "Top sheet?"}</p>
          <div className="grid gap-2 sm:grid-cols-3">
            <button type="button" className={chip(c.top === "none")} onClick={() => setC({ top: "none" })}>{bn ? "নেই" : "No"}</button>
            <button type="button" className={chip(c.top === "same")} onClick={() => setC({ top: "same" })}>
              <span className="block">{bn ? "আছে — একই কাগজে" : "Yes — same paper"}</span>
              <span className="block text-xs font-normal text-muted-foreground">{bn ? "এক পাতা বাড়বে (12 → 13)" : "One more leaf (12 → 13)"}</span>
            </button>
            <button type="button" className={chip(c.top === "other")} onClick={() => setC({ top: "other" })}>
              <span className="block">{bn ? "আছে — অন্য কাগজে" : "Yes — other paper"}</span>
              <span className="block text-xs font-normal text-muted-foreground">{bn ? "যেমন আর্ট কার্ড; নিচে ধাপ 6-এ কাগজ ও দাম দিন" : "e.g. art card; set paper and price in step 6 below"}</span>
            </button>
          </div>
        </div>}

        <p className="rounded-lg border-2 border-primary/30 bg-primary/5 px-3 py-2 text-sm">
          <b>{desk
            ? deskCalendarTitle(c, bn)
            : (bn ? `${leaves} পাতা · ${months} মাস/ডিজাইন` : `${leaves} leaves · ${months} designs`)}</b>
          {c.top === "same" && <> · {bn ? "+ টপ শিট = মোট" : "+ top sheet = total"} <b>{f.uniqueLeaves}</b> {bn ? "পাতা" : "leaves"}</>}
          {c.top === "other" && <> · {bn ? "+ অন্য কাগজে টপ শিট" : "+ top sheet on other paper"}</>}
          {!desk && a.uniBack === "0" && <>{" · "}{bn ? "একপাশে ছাপা — পিছন খালি; কাগজ ঘোরাবেন না" : "single-side print — back blank; do not turn the sheet"}</>}
        </p>
        <p className="text-xs text-muted-foreground">
          {c.kind === "desk"
            ? (bn ? "পেছনের স্ট্যান্ড বোর্ড নিচে 'প্রিন্টিং ছাড়া কাগজ/মাল কাটিং' অংশ যোগ করে দিন; ওয়ারো/রিং বাঁধাই 'বাড়তি খরচ' অংশে।" : "Add the stand board as a 'paper/material cutting' part below; wiro/ring binding under 'extra costs'.")
            : (bn ? "হ্যাঙ্গার, টিনিং, ফুটো বা ওয়ারো খরচ নিচে 'বাড়তি খরচ' অংশে যোগ করুন।" : "Add hanger, tinning, punching or wiro under 'extra costs' below.")}
        </p>
        <label className="block text-xs text-muted-foreground">{bn ? "বিশেষ নির্দেশ" : "Special instruction"}
          <textarea className="mt-1 min-h-16 w-full rounded-md border-2 border-border bg-background p-2 text-sm text-foreground outline-none focus:border-primary" value={d.specialInstruction ?? ""} onChange={(e) => set({ specialInstruction: e.target.value })} placeholder={bn ? "যেমন: প্রতি পাতায় 2 মাস, উপরে লোগো" : "e.g. 2 months per side, logo on top"} />
        </label>
      </div>
    </StepBox>
  );
}
