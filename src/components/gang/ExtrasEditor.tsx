import CostLinesEditor from "@/components/press/CostLinesEditor";
import { costLineAmount } from "@/lib/press/costLine";
import type { ItemExtra } from "@/lib/gang/compute";

/** One product's own costs — the same universal cost box used everywhere. */
export default function ExtrasEditor({ extras, onChange, pieces = 0 }: { extras: ItemExtra[]; onChange: (x: ItemExtra[]) => void; pieces?: number }) {
  return <CostLinesEditor lines={extras} onChange={onChange} ctx={{ pieces }} />;
}

/** Sum of a product's own costs. */
export function extrasTotal(extras: ItemExtra[] | undefined, pieces: number) {
  return (extras ?? []).reduce((a, e) => a + costLineAmount(e, { pieces }), 0);
}
