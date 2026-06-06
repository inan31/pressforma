import { useEffect, useRef, useState } from "react";
import { useUnit } from "@/lib/useUnit";
import { fromMm, toMm, defaultDigits } from "@/lib/units";
import { cn } from "@/lib/utils";
import NumField from "@/components/ui/NumField";

type Props = {
  /** Value stored in millimeters. */
  valueMm: number;
  /** Receives new value in millimeters. */
  onChangeMm: (mm: number) => void;
  className?: string;
  digits?: number;
  /** Optional override; otherwise from context. */
  min?: number;
  step?: number;
  placeholder?: string;
};

/**
 * Numeric input that displays in the active unit (mm/cm/in) but stores mm internally.
 * Decoupled local string state so users can type freely (e.g. "23." while typing).
 */
export default function MmInput({
  valueMm, onChangeMm, className, digits, min, step, placeholder,
}: Props) {
  const { unit } = useUnit();
  const d = digits ?? defaultDigits(unit);
  const focusedRef = useRef(false);
  const [text, setText] = useState(() => fromMm(valueMm, unit).toFixed(d));

  // Sync external changes (e.g. reset, unit switch) when not focused.
  useEffect(() => {
    if (!focusedRef.current) {
      setText(fromMm(valueMm, unit).toFixed(d));
    }
  }, [valueMm, unit, d]);

  return (
    <NumField  inputMode="decimal"
      step={step ?? (unit === "mm" ? 0.1 : 0.01)}
      min={min}
      placeholder={placeholder}
      className={cn(
        "w-full rounded-md border border-border bg-surface px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition",
        className
      )}
      value={text}
      onFocus={() => { focusedRef.current = true; }}
      onBlur={() => {
        focusedRef.current = false;
        setText(fromMm(valueMm, unit).toFixed(d));
      }}
      onChange={(e) => {
        const raw = e.target.value;
        setText(raw);
        const n = parseFloat(raw);
        if (Number.isFinite(n)) onChangeMm(toMm(n, unit));
        else if (raw === "" || raw === "-") onChangeMm(0);
      }}
    />
  );
}
