import { ArrowLeft, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import EstimatorWorkspace from "@/components/ai/EstimatorWorkspace";

export default function AiEstimator() {
  return (
    <div className="container max-w-5xl py-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground shadow-sm">
            <Sparkles className="h-6 w-6" />
          </span>
          <div>
            <h1 className="font-display text-2xl font-bold leading-tight">AI Smart Estimator</h1>
            <p className="text-xs text-muted-foreground">
              Describe any shopping bag, tuck box, auto-lock box, or flat print job — Firebase Hybrid AI parses it and PressForma calculates exact open size &amp; sheet fit.
            </p>
          </div>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link to="/job">
            <ArrowLeft className="mr-1.5 h-4 w-4" /> All Calculators
          </Link>
        </Button>
      </div>

      <EstimatorWorkspace />
    </div>
  );
}