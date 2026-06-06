// Drop-in replacement for <input type="number" value={n} onChange={(e)=>set(+e.target.value)} />.
// Fixes the "can't delete last digit" bug by holding a local string buffer.
// - Allows the field to be visually empty without forcing parent to 0 on every keystroke.
// - Emits parent number only when the buffer parses cleanly.
// - On blur, commits a final clean number (empty → 0 by default, or minimum if provided).
import { forwardRef, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

type Props = Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "type" | "value" | "onChange" | "defaultValue"
> & {
  value: number;
  onChange: (n: number) => void;
  /** Default 0. Value emitted when the field is blurred while empty. */
  emptyValue?: number;
  /** Optional minimum enforced only on blur. */
  min?: number;
  /** Optional maximum enforced only on blur. */
  max?: number;
  /** Allow decimals. Default true. */
  allowDecimal?: boolean;
  /** Allow negative numbers. Default false. */
  allowNegative?: boolean;
};

const NumField = forwardRef<HTMLInputElement, Props>(function NumField(
  {
    value,
    onChange,
    emptyValue = 0,
    min,
    max,
    allowDecimal = true,
    allowNegative = false,
    onBlur,
    inputMode,
    ...rest
  },
  ref,
) {
  const [buf, setBuf] = useState<string>(() => formatNum(value));
  const focused = useRef(false);

  // Sync from parent only when not actively typing AND parent value differs from buffer.
  useEffect(() => {
    if (focused.current) return;
    const parsed = parseNum(buf);
    if (parsed !== value) setBuf(formatNum(value));
  }, [value, buf]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let raw = e.target.value;
    // Strip invalid chars (keep digits, optional sign, optional dot)
    const pattern = buildPattern(allowDecimal, allowNegative);
    if (raw !== "" && !pattern.test(raw)) return; // reject keystroke
    setBuf(raw);
    if (raw === "" || raw === "-" || raw === "." || raw === "-.") {
      // Don't emit yet — wait for a valid number.
      return;
    }
    const n = Number(raw);
    if (!Number.isNaN(n) && n !== value) onChange(n);
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    focused.current = false;
    let n: number;
    if (buf === "" || buf === "-" || buf === "." || buf === "-.") {
      n = emptyValue;
    } else {
      n = Number(buf);
      if (Number.isNaN(n)) n = emptyValue;
    }
    if (typeof min === "number" && n < min) n = min;
    if (typeof max === "number" && n > max) n = max;
    setBuf(formatNum(n));
    if (n !== value) onChange(n);
    onBlur?.(e);
  };

  const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    focused.current = true;
    rest.onFocus?.(e);
  };

  return (
    <input
      {...rest}
      ref={ref}
      type="text"
      inputMode={inputMode ?? (allowDecimal ? "decimal" : "numeric")}
      value={buf}
      onChange={handleChange}
      onBlur={handleBlur}
      onFocus={handleFocus}
    />
  );
});

export default NumField;

function formatNum(n: number): string {
  if (n === 0) return "0";
  if (!Number.isFinite(n)) return "";
  return String(n);
}

function parseNum(s: string): number {
  if (s === "" || s === "-" || s === "." || s === "-.") return NaN;
  return Number(s);
}

function buildPattern(allowDecimal: boolean, allowNegative: boolean): RegExp {
  const sign = allowNegative ? "-?" : "";
  const decimal = allowDecimal ? "(\\.\\d*)?" : "";
  return new RegExp(`^${sign}\\d*${decimal}$`);
}
