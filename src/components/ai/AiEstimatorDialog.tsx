import { useState } from "react";
import { MessageSquare } from "lucide-react";
import pressformaLogo from "@/assets/brand-logo.png";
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
          className="gap-1.5 border border-border bg-surface font-semibold text-foreground hover:bg-muted"
        >
          <MessageSquare className="h-3.5 w-3.5 text-navbar" />
          Ask AI
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] max-w-3xl overflow-hidden p-4 sm:p-5">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base font-semibold">
            <img src={pressformaLogo} alt="PressForma" className="h-6 w-6 rounded-full border border-border/60 bg-background object-contain p-0.5" />
            AI Smart Estimator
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