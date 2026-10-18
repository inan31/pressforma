// One row of press settings shown inside "মেশিন আর রেট (আরও সেটিং)" — same everywhere
// (Auto Gang, Many-on-one-sheet, Magazine, Notebook, Calendar).
import { Input } from "@/components/ui/input";
import UnitInput from "@/components/UnitInput";

type V = { spare?: string; gripper?: string; margin?: string; gap?: string };
type Props = V & {
  onChange: (p: V) => void;
  /** Forma folding: gap box stays but does nothing; show this note instead. */
  gapOff?: string;
};

export default function PressExtrasRow({ spare, gripper, margin, gap, onChange, gapOff }: Props) {
  return (
    <div className="flex flex-wrap gap-4 pb-2 text-xs">
      <label className="flex flex-col gap-1">মেকরেডি/নষ্টের অতিরিক্ত ফুল শিট (ঐচ্ছিক)<Input inputMode="numeric" className="h-8 w-40" placeholder="0" value={spare ?? ""} onChange={(e) => onChange({ spare: e.target.value })} /></label>
      <label className="flex flex-col gap-1">গ্রিপার<UnitInput className="h-8 w-20" placeholder="0" value={gripper ?? ""} onChange={(v) => onChange({ gripper: v })} /></label>
      <label className="flex flex-col gap-1">চারপাশে মার্জিন<UnitInput className="h-8 w-24" placeholder="0" value={margin ?? ""} onChange={(v) => onChange({ margin: v })} /></label>
      <label className="flex flex-col gap-1">প্রতিটা প্রোডাক্টের মাঝে গ্যাপ
        <UnitInput className={`h-8 w-40 ${gapOff ? "opacity-60" : ""}`} placeholder="0" value={gap ?? ""} onChange={(v) => onChange({ gap: v })} />
        {gapOff && <span className="max-w-[12rem] text-[11px] text-muted-foreground">{gapOff}</span>}
      </label>
    </div>
  );
}
