import { useI18n } from "@/lib/i18n";
import type { Finishing } from "@/lib/plan/types";

const inputCls =
  "w-full rounded-md border border-border bg-surface px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition";

type Props = {
  value: Finishing;
  onChange: (next: Finishing) => void;
};

export default function FinishingFields({ value, onChange }: Props) {
  const { lang } = useI18n();
  const bn = lang === "bn";
  const f = value || {};
  const set = (patch: Partial<Finishing>) => onChange({ ...f, ...patch });
  const binding = f.binding ?? "none";

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <label className="block">
          <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            {bn ? "বাইন্ডিং" : "Binding"}
          </span>
          <select
            className={inputCls + " mt-1"}
            value={binding}
            onChange={(e) => set({ binding: e.target.value as Finishing["binding"] })}
          >
            <option value="none">{bn ? "নেই" : "None"}</option>
            <option value="stitched">{bn ? "সেলাই (Stitched)" : "Stitched"}</option>
            <option value="cashmemo-book">{bn ? "ক্যাশ মেমো বই" : "Cash Memo Book"}</option>
            <option value="perfect">{bn ? "পারফেক্ট" : "Perfect"}</option>
            <option value="spiral">{bn ? "স্পাইরাল" : "Spiral"}</option>
          </select>
        </label>
        {binding !== "none" && (
          <label className="block">
            <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
              {bn ? "প্রতি বই-এ পিস" : "Pieces / book"}
            </span>
            <input
              type="number"
              className={inputCls + " mt-1"}
              value={f.perBook ?? 50}
              min={1}
              onChange={(e) => set({ perBook: Math.max(1, +e.target.value || 0) })}
            />
          </label>
        )}
      </div>

      <label className="block">
        <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
          {bn ? "ল্যামিনেশন" : "Lamination"}
        </span>
        <div className="mt-1 grid grid-cols-3 gap-1.5">
          {(["none", "matte", "gloss"] as const).map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => set({ lamination: opt })}
              className={`rounded-md border px-2 py-1.5 text-xs font-medium transition ${
                (f.lamination ?? "none") === opt
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border bg-surface hover:bg-muted"
              }`}
            >
              {opt === "none" ? (bn ? "নেই" : "None") : opt === "matte" ? (bn ? "ম্যাট" : "Matte") : (bn ? "গ্লস" : "Gloss")}
            </button>
          ))}
        </div>
      </label>

      <div className="grid grid-cols-2 gap-2">
        <label className="flex items-center gap-2 rounded-md border border-border bg-surface px-2.5 py-2 cursor-pointer text-xs">
          <input
            type="checkbox"
            checked={!!f.spotUV}
            onChange={(e) => set({ spotUV: e.target.checked })}
          />
          {bn ? "স্পট UV" : "Spot UV"}
        </label>
        <label className="flex items-center gap-2 rounded-md border border-border bg-surface px-2.5 py-2 cursor-pointer text-xs">
          <input
            type="checkbox"
            checked={!!f.foil}
            onChange={(e) => set({ foil: e.target.checked })}
          />
          {bn ? "ফয়েল" : "Foil"}
        </label>
      </div>
    </div>
  );
}
