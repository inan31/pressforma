import { Link } from "react-router-dom";
import { Sparkles, ArrowRight } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/**
 * Banner shown atop legacy tool pages (Brain, Combo, Calculator, Press Tray)
 * to gently route users to the unified Smart Planner.
 */
export default function PromoteBanner() {
  const { lang } = useI18n();
  const bn = lang === "bn";
  return (
    <div className={cn("container pt-3", bn && "font-bn")}>
      <Link
        to="/plan"
        className="group flex items-center gap-3 rounded-xl border-2 border-primary/40 bg-gradient-to-r from-primary/10 via-accent/10 to-warning/10 px-4 py-3 transition hover:border-primary/70 hover:shadow-[0_8px_30px_-8px_hsl(var(--primary)/0.5)]"
      >
        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-gradient-primary text-primary-foreground shadow-[0_0_20px_hsl(var(--primary)/0.4)]">
          <Sparkles className="h-4 w-4" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <p className="font-semibold text-sm">
              {bn ? "নতুন: স্মার্ট প্ল্যানার" : "New: Smart Planner"}
            </p>
            <span className="rounded-full bg-warning/20 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-warning">
              BETA
            </span>
          </div>
          <p className="text-[11px] text-muted-foreground truncate">
            {bn
              ? "ব্রেইন + কম্বো + ট্রে + ক্যালকুলেটর — সব একসাথে, এক ক্লিকে সবচেয়ে সস্তা প্ল্যান।"
              : "Brain + Combo + Tray + Calculator unified — one click for the cheapest plan."}
          </p>
        </div>
        <ArrowRight className="h-5 w-5 text-primary shrink-0 transition group-hover:translate-x-1" />
      </Link>
    </div>
  );
}
