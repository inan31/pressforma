import { Trash2, Inbox, Layers } from "lucide-react";
import { cn } from "@/lib/utils";
import { usePendingTray } from "@/lib/brain/tray";
import { PAPER_LABEL } from "@/lib/brain/rates";

export default function PendingTray({
  bn,
  currentPaper,
  onLoad,
}: {
  bn: boolean;
  currentPaper?: string;
  onLoad?: (id: string) => void;
}) {
  const { tray, remove, clear } = usePendingTray();

  return (
    <div className="rounded-xl border border-border bg-surface/60 p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Inbox className="h-4 w-4 text-primary" />
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            {bn ? `পেন্ডিং ট্রে (${tray.length})` : `Pending Tray (${tray.length})`}
          </p>
        </div>
        {tray.length > 0 && (
          <button
            onClick={clear}
            className="text-[10px] text-muted-foreground hover:text-destructive transition"
          >
            {bn ? "সব মুছে দাও" : "Clear all"}
          </button>
        )}
      </div>

      {tray.length === 0 ? (
        <p className="text-xs text-muted-foreground py-4 text-center">
          {bn
            ? "ট্রে খালি। জব save করো — batch suggestion পাবে।"
            : "Tray empty. Save jobs to find batch opportunities."}
        </p>
      ) : (
        <ul className="space-y-2 max-h-[420px] overflow-y-auto">
          {tray.map((t) => {
            const compatible = currentPaper && t.paper === currentPaper;
            return (
              <li
                key={t.id}
                className={cn(
                  "rounded-lg border p-2.5 text-xs transition",
                  compatible
                    ? "border-success/40 bg-success/5"
                    : "border-border bg-background/40"
                )}
              >
                <div className="flex items-start justify-between gap-2 mb-1">
                  <div className="font-semibold text-foreground truncate flex-1">{t.name}</div>
                  <button
                    onClick={() => remove(t.id)}
                    className="text-muted-foreground hover:text-destructive shrink-0"
                    aria-label="remove"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
                <div className="text-[10px] text-muted-foreground font-mono">
                  {t.pieceW}×{t.pieceH}mm · {t.qty} pcs · {t.colors}
                </div>
                <div className="text-[10px] text-muted-foreground truncate">
                  {PAPER_LABEL[t.paper][bn ? "bn" : "en"]}
                </div>
                {compatible && (
                  <button
                    onClick={() => onLoad?.(t.id)}
                    className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-medium text-success hover:underline"
                  >
                    <Layers className="h-2.5 w-2.5" />
                    {bn ? "কম্বো suggest" : "Combo match"}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
