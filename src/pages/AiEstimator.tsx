import { useState } from "react";
import { ArrowLeft, Layers } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import EstimatorWorkspace from "@/components/ai/EstimatorWorkspace";
import HybridAiGuide from "@/components/ai/HybridAiGuide";

export default function AiEstimator() {
  const [showGuide, setShowGuide] = useState(false);
  return (
    <div className="container flex min-h-0 flex-1 max-w-4xl flex-col pt-2 sm:pt-2.5">
      <div className="mb-1.5 flex shrink-0 items-center justify-between gap-2">
        <Button
          type="button"
          variant={showGuide ? "secondary" : "outline"}
          size="sm"
          onClick={() => setShowGuide((v) => !v)}
          className="h-7 gap-1.5 rounded-full px-2.5 text-xs font-medium"
        >
          <Layers className="h-3.5 w-3.5 text-primary" />
          How Hybrid AI works
        </Button>
        <Button asChild variant="ghost" size="sm" className="h-7 gap-1 rounded-full px-2.5 text-xs text-muted-foreground hover:text-foreground">
          <Link to="/job">
            <ArrowLeft className="h-3.5 w-3.5" /> Calculators
          </Link>
        </Button>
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