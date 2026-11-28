import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import pressformaLogo from "@/assets/brand-logo.png";
import EstimatorWorkspace from "@/components/ai/EstimatorWorkspace";

export default function AiEstimator() {
  return (
    <div className="container flex min-h-0 flex-1 max-w-4xl flex-col pt-2.5 sm:pt-3">
      <div className="mb-2 flex shrink-0 items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-border/60 bg-background p-0.5 shadow-xs">
            <img src={pressformaLogo} alt="PressForma" className="h-full w-full rounded-full object-contain" />
          </span>
          <h1 className="font-display text-base font-semibold leading-tight text-foreground sm:text-lg">PressForma AI</h1>
        </div>
        <Button asChild variant="ghost" size="sm" className="h-8 gap-1 rounded-full px-3 text-xs text-muted-foreground hover:text-foreground">
          <Link to="/job">
            <ArrowLeft className="h-3.5 w-3.5" /> Calculators
          </Link>
        </Button>
      </div>

      <EstimatorWorkspace />
    </div>
  );
}