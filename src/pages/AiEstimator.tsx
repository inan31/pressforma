import { useState } from "react";
import { ArrowLeft, Layers } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import pressformaLogo from "@/assets/brand-logo.png";
import EstimatorWorkspace from "@/components/ai/EstimatorWorkspace";
import HybridAiGuide from "@/components/ai/HybridAiGuide";

export default function AiEstimator() {
  const [showGuide, setShowGuide] = useState(false);
  return (
    <div className="container flex min-h-0 flex-1 max-w-4xl flex-col pt-2.5 sm:pt-3">
      <div className="mb-2 flex shrink-0 flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-border/60 bg-background p-0.5 shadow-xs">
            <img src={pressformaLogo} alt="PressForma" className="h-full w-full rounded-full object-contain" />
          </span>
          <h1 className="font-display text-base font-semibold leading-tight text-foreground sm:text-lg">PressForma AI</h1>
        </div>
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant={showGuide ? "secondary" : "outline"}
            size="sm"
            onClick={() => setShowGuide((v) => !v)}
            className="h-8 gap-1.5 rounded-full px-3 text-xs font-medium"
          >
            <Layers className="h-3.5 w-3.5 text-primary" />
            How Hybrid AI works
          </Button>
          <Button asChild variant="ghost" size="sm" className="h-8 gap-1 rounded-full px-3 text-xs text-muted-foreground hover:text-foreground">
            <Link to="/job">
              <ArrowLeft className="h-3.5 w-3.5" /> Calculators
            </Link>
          </Button>
        </div>
      </div>

      {showGuide && (
        <div className="mb-2.5 shrink-0 max-h-[45vh] overflow-y-auto">
          <HybridAiGuide compact onNavigate={() => setShowGuide(false)} />
        </div>
      )}

      <EstimatorWorkspace />
    </div>
  );
}