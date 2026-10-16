import UnitInput from "@/components/UnitInput";
import { parseBn } from "@/lib/units";

/** Adapts legacy mm/feet storage without changing its meaning. */
export default function StoredUnitInput({ value, onChange, inchesPerUnit = 1, className }: { value: string; onChange: (value: string) => void; inchesPerUnit?: number; className?: string }) {
  const n = parseBn(value);
  return <UnitInput className={className} value={value === "" ? "" : String(Number.isFinite(n) ? n * inchesPerUnit : 0)} onChange={v => onChange(v === "" ? "" : String(Number(v) / inchesPerUnit))} />;
}