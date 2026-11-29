import { useEffect, useState } from "react";
import { MessageSquare, Sparkles } from "lucide-react";
import pressformaLogo from "@/assets/brand-logo.png";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import type { AiAutoGangBridge, AiJobBridge } from "@/lib/ai/estimator/apply";
import { openAskAi, subscribeAskAi, type AskAiOpenDetail } from "@/lib/ai/askAiBus";
import EstimatorWorkspace from "./EstimatorWorkspace";

type Props = {
  pageContext?: string;
  label?: string;
  onApply?: (bridge: AiJobBridge) => void;
  onApplyAutoGang?: (bridge: AiAutoGangBridge) => void;
};

export default function AiEstimatorDialog({ pageContext, label = "Fill with AI", onApply, onApplyAutoGang }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          data-ro-ok
          className="gap-1.5 border-navbar/30 bg-navbar font-semibold text-navbar-foreground hover:bg-navbar/90 hover:text-navbar-foreground"
        >
          <Sparkles className="h-3.5 w-3.5 text-accent" />
          {label}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] max-w-3xl overflow-hidden p-4 sm:p-5">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base font-semibold">
            <img src={pressformaLogo} alt="PressForma" className="h-6 w-6 rounded-full border border-border/60 bg-background object-contain p-0.5" />
            PressForma AI Assistant
          </DialogTitle>
        </DialogHeader>
        <EstimatorWorkspace
          compact
          pageContext={pageContext}
          onApply={onApply ? (bridge) => { onApply(bridge); setOpen(false); } : undefined}
          onApplyAutoGang={onApplyAutoGang ? (bridge) => { onApplyAutoGang(bridge); setOpen(false); } : undefined}
          onNavigated={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

/** Compact "Ask AI" button shown on work pages; opens the global AI dialog aware of the current page. */
export function AskAiPageButton({ place }: { place: string }) {
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      data-ro-ok
      onClick={() => openAskAi({ pageContext: place })}
      className="h-8 gap-1.5 rounded-full border-2 border-navbar/35 bg-surface px-3 text-xs font-bold text-foreground hover:border-navbar hover:bg-muted"
    >
      <MessageSquare className="h-3.5 w-3.5 text-navbar" />
      Ask AI
    </Button>
  );
}

/** Global Ask AI dialog host mounted once in Layout so any page button or Tip opens AI cleanly. */
export function GlobalAskAiHost() {
  const [open, setOpen] = useState(false);
  const [detail, setDetail] = useState<AskAiOpenDetail>({});
  const [sessionKey, setSessionKey] = useState(0);

  useEffect(() => {
    return subscribeAskAi((next) => {
      setDetail(next);
      if (next.initialPrompt) setSessionKey((k) => k + 1);
      setOpen(true);
    });
  }, []);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-h-[90vh] max-w-3xl overflow-hidden p-4 sm:p-5">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base font-semibold">
            <img src={pressformaLogo} alt="PressForma" className="h-6 w-6 rounded-full border border-border/60 bg-background object-contain p-0.5" />
            PressForma AI Assistant
          </DialogTitle>
        </DialogHeader>
        <EstimatorWorkspace
          key={sessionKey}
          compact
          pageContext={detail.pageContext}
          initialPrompt={detail.initialPrompt}
          autoSend={detail.autoSend}
          onNavigated={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
}