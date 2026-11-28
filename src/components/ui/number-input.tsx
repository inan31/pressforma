import { useEffect, useRef, useState } from "react";
import { Input } from "@/components/ui/input";

/** Keep only English digits and, for decimal fields, one decimal point. */
export function cleanNumberDraft(raw: string, integer = false): string {
  const ascii = raw.replace(/[^0-9.]/g, "");
  if (integer) return ascii.replace(/\./g, "");
  const dot = ascii.indexOf(".");
  if (dot < 0) return ascii;
  return `${ascii.slice(0, dot + 1)}${ascii.slice(dot + 1).replace(/\./g, "")}`;
}

export function numberFromDraft(draft: string, integer = false, min?: number): number {
  const parsed = Number.parseFloat(draft);
  let value = Number.isFinite(parsed) ? parsed : 0;
  if (integer) value = Math.round(value);
  if (min !== undefined) value = Math.max(min, value);
  return value;
}

type Props = Omit<React.ComponentProps<typeof Input>, "value" | "onChange" | "type" | "inputMode"> & {
  value: number | undefined;
  onValueChange: (value: number) => void;
  integer?: boolean;
  /** Applied when leaving the field, never while the user is deleting or typing. */
  min?: number;
};

/**
 * Numeric settings input with a local text draft. Empty text, leading zeroes and
 * an unfinished decimal such as "9." remain visible instead of snapping back.
 */
export function NumberInput({ value, onValueChange, integer = false, min, onFocus, onBlur, ...props }: Props) {
  const shown = value ? String(value) : "";
  const [draft, setDraft] = useState<string | null>(null);
  const focused = useRef(false);

  useEffect(() => {
    if (!focused.current) setDraft(null);
  }, [value]);

  return (
    <Input
      {...props}
      type="text"
      inputMode={integer ? "numeric" : "decimal"}
      value={draft ?? shown}
      onFocus={(event) => {
        focused.current = true;
        setDraft(shown);
        event.currentTarget.select();
        onFocus?.(event);
      }}
      onChange={(event) => {
        const next = cleanNumberDraft(event.target.value, integer);
        setDraft(next);
        onValueChange(numberFromDraft(next, integer));
      }}
      onBlur={(event) => {
        focused.current = false;
        const next = numberFromDraft(draft ?? shown, integer, min);
        setDraft(null);
        onValueChange(next);
        onBlur?.(event);
      }}
    />
  );
}
