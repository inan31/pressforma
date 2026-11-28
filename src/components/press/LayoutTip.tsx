import { useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, HelpCircle, X } from "lucide-react";
import { useI18n } from "@/lib/i18n";

type Props = {
  /** Short tip text in English */
  en: string;
  /** Short tip text in Bangla */
  bn: string;
  /** Optional section anchor on /manual (e.g. "two-sided", "gripper-margin") */
  anchor?: string;
  /** Optional compact button label */
  labelEn?: string;
  labelBn?: string;
};

/** Compact, non-intrusive press layout tip drawn from the PressForma layout manual. */
export default function LayoutTip({ en, bn, anchor, labelEn = "Tip", labelBn = "টিপস" }: Props) {
  const { lang } = useI18n();
  const isBn = lang === "bn";
  const [open, setOpen] = useState(false);

  return (
    <span className="inline-flex flex-col items-start align-middle">
      <button
        type="button"
        data-ro-ok
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/5 px-2 py-0.5 text-[11px] font-semibold text-primary hover:bg-primary/10 transition-colors"
        aria-expanded={open}
      >
        <HelpCircle className="h-3 w-3 shrink-0" />
        <span>{isBn ? labelBn : labelEn}</span>
      </button>
      {open && (
        <div className="mt-1.5 w-full max-w-md rounded-lg border border-primary/30 bg-card p-2.5 text-xs text-foreground shadow-sm">
          <div className="flex items-start justify-between gap-2">
            <p className="leading-relaxed">{isBn ? bn : en}</p>
            <button type="button" data-ro-ok onClick={() => setOpen(false)} className="shrink-0 text-muted-foreground hover:text-foreground" aria-label="Close">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="mt-1.5 flex items-center justify-end">
            <Link
              to={anchor ? `/manual#${anchor}` : "/manual"}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-primary hover:underline"
            >
              <BookOpen className="h-3 w-3" />
              {isBn ? "পূর্ণ ম্যানুয়াল দেখুন" : "Open full manual"}
            </Link>
          </div>
        </div>
      )}
    </span>
  );
}