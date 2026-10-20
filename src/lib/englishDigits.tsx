// Number boxes accept English digits only: a Bengali digit typed or pasted into a
// numeric input is refused and a short hint is shown. Text boxes are untouched.
import { useEffect } from "react";
import { toast } from "sonner";

export const BN_DIGIT = /[০-৯]/;

export function isNumericInput(el: EventTarget | null): el is HTMLInputElement {
  if (!(el instanceof HTMLInputElement)) return false;
  const m = (el.getAttribute("inputmode") || "").toLowerCase();
  return el.type === "number" || m === "decimal" || m === "numeric";
}

export function EnglishDigitsOnly() {
  useEffect(() => {
    let last = 0;
    const onBefore = (e: InputEvent) => {
      if (!isNumericInput(e.target) || !e.data || !BN_DIGIT.test(e.data)) return;
      e.preventDefault();
      const now = Date.now();
      if (now - last > 2500) { last = now; toast.error("ইংরেজি সংখ্যা লিখুন (যেমন 3) — বাংলা সংখ্যা হিসাবে ধরা হয় না"); }
    };
    document.addEventListener("beforeinput", onBefore as EventListener, true);
    return () => document.removeEventListener("beforeinput", onBefore as EventListener, true);
  }, []);
  return null;
}
