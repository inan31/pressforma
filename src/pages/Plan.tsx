import { Link } from "react-router-dom";
import { Sparkles, Inbox, Trash2, Settings as SettingsIcon } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { usePlanInbox } from "@/lib/plan/inbox";
import { PAPER_LABEL } from "@/lib/brain/rates";
import QuickInput from "@/components/plan/QuickInput";


export default function Plan() {
  const { lang } = useI18n();
  const bn = lang === "bn";
  const { inbox, remove, clear } = usePlanInbox();

  return (
    <div className={cn("container py-6 md:py-10 max-w-5xl", bn && "font-bn")}>
      {/* Header */}
      <div className="flex items-start justify-between gap-3 mb-6 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-primary text-primary-foreground shadow-[0_0_24px_hsl(var(--primary)/0.4)]">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight">
                {bn ? "স্মার্ট প্ল্যানার" : "Smart Planner"}
              </h1>
              <span className="rounded-full bg-warning/20 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-warning">
                BETA
              </span>
            </div>
            <p className="text-sm text-muted-foreground">
              {bn
                ? "একটাই জায়গায় কী ছাপাবেন বলুন — সিস্টেম নিজেই সবচেয়ে সস্তা প্ল্যান বের করবে।"
                : "Tell us what to print — we'll find the cheapest plan automatically."}
            </p>
          </div>
        </div>
        <Link
          to="/settings"
          className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition"
        >
          <SettingsIcon className="h-3.5 w-3.5" />
          {bn ? "রেট" : "Rates"}
        </Link>
      </div>

      {/* Quick Input placeholder — wired up in Phase 2 */}
      <div className="rounded-xl border-2 border-dashed border-border bg-surface/40 p-8 text-center mb-6">
        <Plus className="mx-auto h-8 w-8 text-muted-foreground mb-2" />
        <p className="font-display text-lg font-semibold mb-1">
          {bn ? "কী ছাপাতে চান?" : "What do you want to print?"}
        </p>
        <p className="text-sm text-muted-foreground mb-4">
          {bn
            ? "Phase ২-এ এখানে Quick Input বসবে — preset chips, সাইজ, পরিমাণ।"
            : "Phase 2 will put the Quick Input here — preset chips, size, qty."}
        </p>
        <div className="flex items-center justify-center gap-2 flex-wrap">
          <Link
            to="/brain"
            className="rounded-md bg-primary text-primary-foreground px-4 py-2 text-sm font-semibold hover:opacity-90 transition"
          >
            {bn ? "এখন Brain ব্যবহার করুন" : "Use Brain for now"}
          </Link>
          <Link
            to="/tray"
            className="rounded-md border border-border bg-surface px-4 py-2 text-sm font-semibold hover:bg-muted transition"
          >
            {bn ? "Press Tray" : "Press Tray"}
          </Link>
        </div>
      </div>

      {/* Job Inbox */}
      <div className="rounded-xl border border-border bg-surface/60 p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Inbox className="h-4 w-4 text-primary" />
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              {bn ? `জব ইনবক্স (${inbox.length})` : `Job Inbox (${inbox.length})`}
            </p>
          </div>
          {inbox.length > 0 && (
            <button
              onClick={() => {
                if (confirm(bn ? "সব মুছবেন?" : "Clear all?")) clear();
              }}
              className="text-[11px] text-muted-foreground hover:text-destructive transition"
            >
              {bn ? "সব মুছুন" : "Clear all"}
            </button>
          )}
        </div>

        {inbox.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-6">
            {bn
              ? "এখনো কোনো জব নেই। Brain বা Press Tray থেকে save করলে এখানে আসবে।"
              : "No jobs yet. Save from Brain or Press Tray and they will show up here."}
          </p>
        ) : (
          <ul className="space-y-2">
            {inbox.map((j) => (
              <li
                key={j.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-border bg-background px-3 py-2"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-sm truncate">{j.name}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {j.pieceW}×{j.pieceH}mm · {j.qty.toLocaleString()} {bn ? "পিস" : "pcs"} ·{" "}
                    {bn ? PAPER_LABEL[j.paper]?.bn : PAPER_LABEL[j.paper]?.en} · {j.colors}
                  </p>
                </div>
                <button
                  onClick={() => remove(j.id)}
                  className="rounded-md p-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition"
                  aria-label="Remove"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <p className="text-[10px] text-muted-foreground text-center mt-4">
        {bn
          ? "Phase ১ — ডেটা মডেল ও ইনবক্স প্রস্তুত। পরের phase-এ Quick Input ও Smart Engine আসবে।"
          : "Phase 1 — data model & inbox ready. Quick Input & Smart Engine coming in next phases."}
      </p>
    </div>
  );
}
