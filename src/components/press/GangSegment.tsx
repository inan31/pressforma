// Job part of kind "gang": many jobs on one press sheet, using the manual gang steps unchanged.
import type { SetStateAction } from "react";
import ManualGang from "@/components/gang/ManualGang";
import { emptyGang, type GangState } from "@/lib/gang/compute";
import type { SegmentState } from "@/lib/press/segment";

type Props = { s: SegmentState; upd: (patch: Partial<SegmentState>) => void };

export default function GangSegment({ s, upd }: Props) {
  const g: GangState = { ...emptyGang(), ...(s.gang ?? {}) };
  const setG = (v: SetStateAction<GangState>) => upd({ gang: typeof v === "function" ? (v as (p: GangState) => GangState)(g) : v });
  return (
    <div className="space-y-10">
      <p className="rounded-lg border-2 border-primary/30 bg-primary/5 px-4 py-3 text-sm">
        এখানে অনেকগুলো কাজ একই শিটে সাজানো হয়। সব কাজ লিখুন — সফটওয়্যার সবচেয়ে কম শিটে সব কাজ বসিয়ে দেবে, আর প্রতিটা কাজের দাম আলাদা দেখাবে। এই অংশের মোট নিচে "সব অংশের মোট"-এ যোগ হবে।
      </p>
      <ManualGang s={g} setS={setG} />
    </div>
  );
}
