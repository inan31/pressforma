import { useState } from "react";
import { Sparkles, Zap } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import AdvisorInputForm from "@/components/advisor/AdvisorInputForm";
import PlanCard from "@/components/advisor/PlanCard";
import { advise } from "@/lib/advisor/orchestrator";
import { getPresetById } from "@/lib/settings/productPresetsStore";
import { loadRates } from "@/lib/brain/rates";
import type { AdvisorInput, AdvisorResult } from "@/lib/advisor/types";

export default function Advisor() {
  const { lang } = useI18n();
  const bn = lang === "bn";

  const defaultPreset = getPresetById("cash-memo") ?? getPresetById(loadPresets()[0]?.id ?? "");
  const [input, setInput] = useState<AdvisorInput>({
    productId: defaultPreset.id,
    variantId: undefined, // try all variants
    paper: defaultPreset.paper,
    qty: defaultPreset.defaultQty,
    colors: defaultPreset.colors,
    sides: defaultPreset.sides,
  });

  const [result, setResult] = useState<AdvisorResult | null>(null);

  const compute = () => {
    const rates = loadRates();
    setResult(advise(input, rates));
  };

  return (
    <div className={`container max-w-5xl py-8 md:py-12 space-y-8 ${bn ? "font-bn" : ""}`}>
      {/* Header */}
      <header className="space-y-2">
        <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/5 px-3 py-1 text-xs font-mono uppercase tracking-wider text-primary">
          <Sparkles className="h-3 w-3" />
          {bn ? "স্মার্ট অ্যাডভাইজার" : "Smart Advisor"}
        </div>
        <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight">
          {bn
            ? "এক ক্লিকে সম্পূর্ণ প্রিন্ট প্ল্যান"
            : "One-click end-to-end print plan"}
        </h1>
        <p className="text-sm text-muted-foreground max-w-2xl">
          {bn
            ? "পণ্য + পরিমাণ + কাগজ দিন — সিস্টেম কোন কাগজ কিনবেন, কীভাবে কাটবেন, কোন মেশিনে চালাবেন সব বের করে দিবে।"
            : "Pick product + qty + paper — we figure out which sheet to buy, how to cut, which press to run on."}
        </p>
      </header>

      {/* Input */}
      <AdvisorInputForm value={input} onChange={setInput} onSubmit={compute} bn={bn} />

      {/* Results */}
      {result && (
        <div className="space-y-4">
          {result.best ? (
            <>
              <PlanCard plan={result.best} bn={bn} isBest />
              {result.alternatives.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 pt-2">
                    <Zap className="h-4 w-4 text-muted-foreground" />
                    <h2 className="font-display text-sm font-bold uppercase tracking-wider text-muted-foreground">
                      {bn ? "বিকল্প অপশন" : "Alternatives"}
                    </h2>
                  </div>
                  {result.alternatives.map((a) => (
                    <PlanCard
                      key={a.id}
                      plan={a}
                      bn={bn}
                      diffFromBest={a.total - result.best!.total}
                    />
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="rounded-2xl border border-destructive/40 bg-destructive/10 p-6 text-center">
              <p className="text-sm font-medium text-destructive">{result.reasoning}</p>
            </div>
          )}
        </div>
      )}

      {!result && (
        <div className="rounded-2xl border border-dashed border-border bg-surface/40 p-8 text-center">
          <Sparkles className="mx-auto h-8 w-8 text-muted-foreground/60 mb-2" />
          <p className="text-sm text-muted-foreground">
            {bn ? "ইনপুট দিয়ে \"বেস্ট প্ল্যান বের করো\" চাপুন।" : "Enter inputs and press \"Find Best Plan\"."}
          </p>
        </div>
      )}
    </div>
  );
}
