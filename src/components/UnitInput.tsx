import { useEffect, useRef, useState } from "react";
import { useUnit } from "@/lib/useUnit";
import { formatIn, parseBn, toInStr } from "@/lib/units";
import { cn } from "@/lib/utils";

type Props = {
  /** Stored value in INCHES (string, "" = empty). */
  value: string;
  /** Receives the new value converted back to inches. */
  onChange: (inches: string) => void;
  className?: string;
  placeholder?: string;
  ariaLabel?: string;
  selectOnFocus?: boolean;
};

/**
 * Dimension input bound to the active display unit (mm/cm/inch).
 * Storage stays inches: shows converted text, converts typed text
 * (Bengali digits accepted) back to inches on every keystroke.
 * A local draft keeps typing smooth (e.g. "23." stays while typing).
 */
export default function UnitInput({ value, onChange, className, placeholder, ariaLabel, selectOnFocus = true }: Props) {
  const { unit } = useUnit();
  const [draft, setDraft] = useState<string | null>(null);
  const focused = useRef(false);

  const shown = value === "" ? "" : formatIn(parseFloat(value) || 0, unit);

  // Sync external changes (preset pick, reset, unit switch) when not focused.
  useEffect(() => {
    if (!focused.current) setDraft(null);
  }, [value, unit]);

  return (
    <input
      type="text"
      inputMode="decimal"
      placeholder={placeholder}
      aria-label={ariaLabel}
      className={cn("w-full min-w-0 rounded-md border border-border bg-background px-2 py-2 text-base text-foreground", className)}
      value={draft ?? shown}
      onFocus={(e) => { focused.current = true; setDraft(shown); if (selectOnFocus) e.currentTarget.select(); }}
      onBlur={() => { focused.current = false; setDraft(null); }}
      onChange={(e) => {
        const raw = e.target.value;
        setDraft(raw);
        const t = raw.trim();
        if (t === "" || t === "." || t === "-") { onChange(""); return; }
        const n = parseBn(t);
        if (Number.isFinite(n)) onChange(toInStr(n, unit));
      }}
    />
  );
}
