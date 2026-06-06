// @deprecated Stage 2 — paper picker is now inline inside Step 1 via
// InlinePaperPicker. This component is kept for backwards compatibility only
// and is no longer rendered from the /job wizard. Safe to delete in Stage 6.
// Stage 3 — Step 2: Paper / Board (Settings v2 sourced).


import { Link } from "react-router-dom";
import { Settings as SettingsIcon } from "lucide-react";
import type { StockOption } from "@/lib/job/v2Adapter";
import NumField from "@/components/ui/NumField";

interface Props {
  stocks: StockOption[];
  selectedId: string;
  onSelect: (id: string) => void;
  customMode: boolean;
  onCustomToggle: (on: boolean) => void;
  customW: number;
  customH: number;
  customLabel: string;
  onCustomChange: (next: { w: number; h: number; label: string }) => void;
  selectedStock: StockOption | null;
  bn: boolean;
}

const CUSTOM_ID = "__custom__";

const inputCls =
  "w-full rounded-md border border-border bg-background px-2 py-1.5 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-primary/40";

export default function StepPaper({
  stocks,
  selectedId,
  onSelect,
  customMode,
  onCustomToggle,
  customW,
  customH,
  customLabel,
  onCustomChange,
  selectedStock,
  bn,
}: Props) {
  const papers = stocks.filter((s) => s.kind === "paper");
  const boards = stocks.filter((s) => s.kind === "board");

  return (
    <div className="space-y-3">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-sm font-bold leading-tight">
            {bn ? "কাগজ ও বোর্ড" : "Paper & Board"}
          </h2>
          <p className="text-[11px] text-muted-foreground">
            {bn ? "Settings থেকে আসে" : "Sourced from Settings"}
          </p>
        </div>
        <Link
          to="/settings"
          className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground"
        >
          <SettingsIcon className="h-3 w-3" />
          {bn ? "এডিট" : "Edit"}
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <label className="block">
          <span className="block text-[10px] uppercase tracking-wider text-muted-foreground mb-1">
            {bn ? "কাগজ / বোর্ড বাছাই" : "Pick paper / board"}
          </span>
          <select
            value={customMode ? CUSTOM_ID : selectedId}
            onChange={(e) => {
              if (e.target.value === CUSTOM_ID) onCustomToggle(true);
              else { onCustomToggle(false); onSelect(e.target.value); }
            }}
            className={inputCls}
          >
            {papers.length > 0 && (
              <optgroup label={bn ? "কাগজ" : "Paper"}>
                {papers.map((s) => (
                  <option key={s.id} value={s.id}>{s.label}</option>
                ))}
              </optgroup>
            )}
            {boards.length > 0 && (
              <optgroup label={bn ? "বোর্ড" : "Board"}>
                {boards.map((s) => (
                  <option key={s.id} value={s.id}>{s.label}</option>
                ))}
              </optgroup>
            )}
            <option value={CUSTOM_ID}>
              {bn ? "➕ কাস্টম শিট সাইজ…" : "➕ Custom sheet size…"}
            </option>
          </select>
        </label>

        {selectedStock && (
          <div className="rounded-lg border border-border bg-background px-3 py-2 text-[11px]">
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
              {bn ? "নির্বাচিত" : "Selected"}
            </div>
            <div className="font-semibold truncate">
              {bn ? selectedStock.nameBn : selectedStock.nameEn} • {selectedStock.gsm}gsm
            </div>
            <div className="font-mono text-muted-foreground">
              {selectedStock.wIn}×{selectedStock.hIn}″ · ৳{selectedStock.pricePerSheet.toFixed(2)}/sheet
            </div>
          </div>
        )}
      </div>

      {customMode && (
        <div className="rounded-lg border border-dashed border-primary/40 bg-primary/5 p-3 space-y-2">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-primary">
            {bn ? "কাস্টম শীট সাইজ (ইঞ্চি)" : "Custom sheet size (inches)"}
          </p>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
            <label className="block">
              <span className="block text-[10px] text-muted-foreground mb-1">{bn ? "প্রস্থ (W)" : "Width (W)"}</span>
              <NumField  inputMode="decimal" step="0.25" min={1}
                value={customW}
                onChange={(v) => onCustomChange({ w: v, h: customH, label: customLabel })}
                className={inputCls} />
            </label>
            <label className="block">
              <span className="block text-[10px] text-muted-foreground mb-1">{bn ? "উচ্চতা (H)" : "Height (H)"}</span>
              <NumField  inputMode="decimal" step="0.25" min={1}
                value={customH}
                onChange={(v) => onCustomChange({ w: customW, h: v, label: customLabel })}
                className={inputCls} />
            </label>
            <label className="block col-span-2 md:col-span-1">
              <span className="block text-[10px] text-muted-foreground mb-1">{bn ? "লেবেল" : "Label"}</span>
              <input type="text" value={customLabel}
                onChange={(e) => onCustomChange({ w: customW, h: customH, label: e.target.value })}
                placeholder={`Custom ${customW}×${customH}″`}
                className={inputCls} />
            </label>
          </div>
          <p className="text-[10px] text-muted-foreground">
            {bn
              ? "শুধু এই সেশনের জন্য — পার্মানেন্ট যোগ করতে Settings → Paper/Board।"
              : "Session-only — add permanently via Settings → Paper/Board."}
          </p>
        </div>
      )}
    </div>
  );
}
