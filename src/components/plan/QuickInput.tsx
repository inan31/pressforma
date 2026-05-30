import { useState } from "react";
import { ChevronDown, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { useUnit } from "@/lib/useUnit";
import { UNIT_LABEL_SHORT } from "@/lib/units";
import MmInput from "@/components/MmInput";
import { PAPER_LABEL, type PaperKey } from "@/lib/brain/rates";
import type { Colors, Sides } from "@/lib/brain/scenarios";
import { usePlanInbox } from "@/lib/plan/inbox";
import { PLAN_PRESETS, type PlanPreset } from "@/lib/plan/presets";
import type { Finishing } from "@/lib/plan/types";
import PresetGrid from "./PresetGrid";
import QtyStepper from "./QtyStepper";
import FinishingFields from "./FinishingFields";

const inputCls =
  "w-full rounded-md border border-border bg-surface px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition";

type State = {
  name: string;
  qty: number;
  pieceW: number;
  pieceH: number;
  bleed: number;
  paper: PaperKey;
  colors: Colors;
  sides: Sides;
  rotate: boolean;
  finishing: Finishing;
};

function stateFromPreset(p: PlanPreset, bn: boolean): State {
  return {
    name: bn ? p.nameBn : p.nameEn,
    qty: p.defaultQty,
    pieceW: p.pieceWMm,
    pieceH: p.pieceHMm,
    bleed: p.bleed,
    paper: p.paper,
    colors: p.colors,
    sides: p.sides,
    rotate: p.rotate,
    finishing: { ...p.finishing },
  };
}

export default function QuickInput() {
  const { lang } = useI18n();
  const bn = lang === "bn";
  const { unit } = useUnit();
  const uShort = UNIT_LABEL_SHORT[unit];
  const { add } = usePlanInbox();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [state, setState] = useState<State | null>(null);

  const selectPreset = (p: PlanPreset) => {
    setSelectedId(p.id);
    setState(stateFromPreset(p, bn));
    setShowAdvanced(!!p.customMode);
  };

  const patch = (p: Partial<State>) => setState((s) => (s ? { ...s, ...p } : s));

  const submit = () => {
    if (!state || !selectedId) {
      toast.error(bn ? "প্রথমে একটি preset বাছাই করুন" : "Please pick a preset first");
      return;
    }
    if (state.qty < 1) {
      toast.error(bn ? "পরিমাণ অন্তত ১ হতে হবে" : "Quantity must be at least 1");
      return;
    }
    if (state.pieceW <= 0 || state.pieceH <= 0) {
      toast.error(bn ? "সাইজ অবৈধ" : "Invalid size");
      return;
    }
    add({
      id: crypto.randomUUID(),
      name: state.name.trim() || (bn ? "নামহীন" : "Untitled"),
      presetKey: selectedId,
      pieceW: state.pieceW,
      pieceH: state.pieceH,
      qty: state.qty,
      bleed: state.bleed,
      paper: state.paper,
      colors: state.colors,
      sides: state.sides,
      rotate: state.rotate,
      finishing: state.finishing,
    });
    toast.success(bn ? "জব ইনবক্সে যোগ হয়েছে" : "Added to job inbox", {
      description: state.name,
    });
    // Keep preset selection, reset name+qty for fast repeat entry
    const preset = PLAN_PRESETS.find((p) => p.id === selectedId);
    if (preset) {
      setState({
        ...state,
        name: bn ? preset.nameBn : preset.nameEn,
        qty: preset.defaultQty,
      });
    }
  };

  return (
    <div className="rounded-xl border border-border bg-surface/60 p-4 md:p-5">
      <p className="text-xs font-semibold uppercase tracking-wider text-primary mb-3">
        {bn ? "কী ছাপাতে চান?" : "What do you want to print?"}
      </p>

      <PresetGrid selectedId={selectedId} onSelect={selectPreset} />

      {state && (
        <div className="mt-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_180px] gap-3">
            <label className="block">
              <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                {bn ? "জবের নাম" : "Job name"}
              </span>
              <input
                className={inputCls + " mt-1"}
                value={state.name}
                onChange={(e) => patch({ name: e.target.value })}
              />
            </label>
            <label className="block">
              <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                {bn ? "পরিমাণ (পিস)" : "Quantity (pcs)"}
              </span>
              <div className="mt-1">
                <QtyStepper value={state.qty} onChange={(v) => patch({ qty: v })} />
              </div>
            </label>
          </div>

          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition"
          >
            <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", showAdvanced && "rotate-180")} />
            {bn ? "বিস্তারিত (সাইজ, কাগজ, রং, ফিনিশিং)" : "Details (size, paper, colors, finishing)"}
          </button>

          {showAdvanced && (
            <div className="rounded-lg border border-border/60 bg-background/40 p-3 space-y-3">
              <div className="grid grid-cols-3 gap-2">
                <label className="block">
                  <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                    {bn ? "প্রস্থ" : "Width"} ({uShort})
                  </span>
                  <div className="mt-1">
                    <MmInput valueMm={state.pieceW} onChangeMm={(v) => patch({ pieceW: v })} />
                  </div>
                </label>
                <label className="block">
                  <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                    {bn ? "উচ্চতা" : "Height"} ({uShort})
                  </span>
                  <div className="mt-1">
                    <MmInput valueMm={state.pieceH} onChangeMm={(v) => patch({ pieceH: v })} />
                  </div>
                </label>
                <label className="block">
                  <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                    {bn ? "ব্লিড" : "Bleed"} ({uShort})
                  </span>
                  <div className="mt-1">
                    <MmInput valueMm={state.bleed} onChangeMm={(v) => patch({ bleed: v })} />
                  </div>
                </label>
              </div>

              <label className="block">
                <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                  {bn ? "কাগজ" : "Paper"}
                </span>
                <select
                  className={inputCls + " mt-1"}
                  value={state.paper}
                  onChange={(e) => patch({ paper: e.target.value as PaperKey })}
                >
                  {Object.entries(PAPER_LABEL).map(([k, v]) => (
                    <option key={k} value={k}>
                      {bn ? v.bn : v.en}
                    </option>
                  ))}
                </select>
              </label>

              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                    {bn ? "রং" : "Colors"}
                  </span>
                  <select
                    className={inputCls + " mt-1"}
                    value={state.colors}
                    onChange={(e) => patch({ colors: e.target.value as Colors })}
                  >
                    <option value="1/0">1/0</option>
                    <option value="2/0">2/0</option>
                    <option value="4/0">4/0 (CMYK)</option>
                    <option value="1/1">1/1</option>
                    <option value="2/2">2/2</option>
                    <option value="4/4">4/4 (CMYK 2-side)</option>
                  </select>
                </label>
                <label className="block">
                  <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                    {bn ? "সাইড" : "Sides"}
                  </span>
                  <select
                    className={inputCls + " mt-1"}
                    value={state.sides}
                    onChange={(e) => patch({ sides: e.target.value as Sides })}
                  >
                    <option value="single">{bn ? "এক পিঠ" : "Single"}</option>
                    <option value="both">{bn ? "দুই পিঠ" : "Both"}</option>
                  </select>
                </label>
              </div>

              <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={state.rotate}
                  onChange={(e) => patch({ rotate: e.target.checked })}
                />
                {bn ? "৯০° ঘোরানো অনুমোদিত" : "Allow 90° rotation"}
              </label>

              <div className="pt-2 border-t border-border/60">
                <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground mb-2">
                  {bn ? "ফিনিশিং" : "Finishing"}
                </p>
                <FinishingFields value={state.finishing} onChange={(f) => patch({ finishing: f })} />
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={submit}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-gradient-primary text-primary-foreground px-4 py-3 text-sm font-bold shadow-[0_4px_18px_hsl(var(--primary)/0.35)] hover:opacity-95 active:scale-[0.99] transition"
          >
            <Sparkles className="h-4 w-4" />
            {bn ? "ইনবক্সে যোগ করুন" : "Add to Inbox"}
          </button>
        </div>
      )}

      {!state && (
        <p className="mt-4 text-xs text-muted-foreground text-center">
          {bn ? "শুরু করতে উপরের যেকোনো একটি বাছাই করুন" : "Pick one above to begin"}
        </p>
      )}
    </div>
  );
}
