import { useState } from "react";
import { Sparkles } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import type { AiJobBridge } from "@/lib/ai/estimator/apply";
import EstimatorWorkspace from "./EstimatorWorkspace";

type Props = {
  targetMode: "single" | "box";
  onApply: (bridge: AiJobBridge) => void;
};

export default function AiEstimatorDialog({ targetMode, onApply }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="gap-1.5 border-2 border-accent bg-accent/10 font-bold text-foreground hover:bg-accent/20"
        >
          <Sparkles className="h-4 w-4 text-accent" />
          Ask AI
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-accent" />
            AI Smart Estimator — Describe size &amp; job to fill calculator
          </DialogTitle>
        </DialogHeader>
        <EstimatorWorkspace
          compact
          preferredTarget={targetMode}
          onApply={(bridge) => {
            onApply(bridge);
            setOpen(false);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}