import { Share2 } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { shareNative, type ShareOpts } from "@/utils/share";

interface Props extends ShareOpts {
  subject?: string;
  className?: string;
  buttonClassName?: string;
  size?: "sm" | "md";
  iconOnly?: boolean;
  label?: string;
}

/**
 * One-tap Share button — opens native share sheet on mobile,
 * falls back to clipboard copy / file download on desktop.
 */
export default function ShareMenu({
  text,
  title,
  subject,
  fileUrls,
  buttonClassName,
  size = "sm",
  iconOnly = false,
  label = "Share",
}: Props) {
  const handle = async () => {
    const ok = await shareNative({ text, title: title || subject, fileUrls });
    if (!ok) {
      toast({ title: "Share করা যায়নি", variant: "destructive" });
      return;
    }
    const usedNative = typeof navigator !== "undefined" && !!(navigator as any).share;
    if (!usedNative) {
      toast({ title: fileUrls?.length ? "ফাইল ডাউনলোড + টেক্সট কপি" : "কপি হয়েছে" });
    }
  };

  const btnPad = size === "sm" ? "px-2 py-1 text-[11px]" : "px-3 py-1.5 text-xs";

  return (
    <button
      type="button"
      onClick={handle}
      className={`flex items-center gap-1 font-medium rounded-md border bg-primary/10 border-primary/30 text-primary hover:bg-primary/20 transition-colors ${btnPad} ${buttonClassName || ""}`}
      title="Share"
    >
      <Share2 className="h-3 w-3" />
      {!iconOnly && label}
    </button>
  );
}
