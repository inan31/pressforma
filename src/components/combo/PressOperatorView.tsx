import { useMemo } from "react";
import { cn } from "@/lib/utils";
import type { ComboResult, ComboJob } from "@/lib/combo";
import { Ruler, Maximize2, ArrowRight, Plus } from "lucide-react";

interface SuggestionAdd {
  name: string;
  pieceW: number; // inches
  pieceH: number; // inches
  qty: number;
}

interface PressOperatorViewProps {
  result: ComboResult;
  gripper: number;
  kerf: number;
  bn?: boolean;
  onAddSuggestion?: (job: SuggestionAdd) => void;
}

export function PressOperatorView({ result, gripper, kerf, bn, onAddSuggestion }: PressOperatorViewProps) {
  const sheetW = result.chosenStock.w;
  const sheetH = result.chosenStock.h;
  const usableH = Math.max(0, sheetH - gripper);

  // Find empty bands / spaces
  const emptySpaces = useMemo(() => {
    const spaces: { y: number; h: number; label: string }[] = [];
    
    // Sort all rects by y position
    const allRects = result.perJob.flatMap((pj) => 
      pj.rects.map((r) => ({
        y: r.y,
        h: r.h,
        jobName: pj.job.name,
      }))
    ).sort((a, b) => a.y - b.y);

    if (allRects.length === 0) return spaces;

    // Check gap between gripper and first rect
    const firstY = Math.min(...allRects.map((r) => r.y));
    if (firstY > gripper + 5) {
      spaces.push({
        y: gripper,
        h: firstY - gripper,
        label: bn ? "গ্রিপারের নিচে ফাঁকা" : "Empty below gripper",
      });
    }

    // Check gaps between rect bands
    const bandGroups = result.perJob.map((pj) => ({
      minY: pj.bandY,
      maxY: pj.bandY + pj.bandH,
      name: pj.job.name,
    })).sort((a, b) => a.minY - b.minY);

    for (let i = 0; i < bandGroups.length - 1; i++) {
      const gap = bandGroups[i + 1].minY - bandGroups[i].maxY;
      if (gap > 5) {
        spaces.push({
          y: bandGroups[i].maxY,
          h: gap,
          label: bn ? `${bandGroups[i].name} ও ${bandGroups[i + 1].name} এর মাঝে` : `Between ${bandGroups[i].name} & ${bandGroups[i + 1].name}`,
        });
      }
    }

    // Check gap after last band
    const lastMax = Math.max(...bandGroups.map((b) => b.maxY));
    if (lastMax < sheetH - 5) {
      spaces.push({
        y: lastMax,
        h: sheetH - lastMax,
        label: bn ? "শেষে ফাঁকা জায়গা" : "Empty tail space",
      });
    }

    return spaces;
  }, [result, gripper, sheetH, bn]);

  const usedArea = result.perJob.reduce((sum, pj) => {
    const w = pj.job.pieceW + pj.job.bleed * 2 + kerf;
    const h = pj.job.pieceH + pj.job.bleed * 2 + kerf;
    return sum + pj.upsPerSheet * w * h;
  }, 0);

  const totalArea = sheetW * usableH;
  const freeArea = Math.max(0, totalArea - usedArea);
  const freePct = totalArea > 0 ? (freeArea / totalArea) * 100 : 0;

  // Suggest common small items that could fit (inches)
  const suggestedFits = useMemo(() => {
    const suggestions: {
      name: string;
      pieceW: number;
      pieceH: number;
      qty: number;
      fits: number;
      why: string;
    }[] = [];
    if (freeArea <= 0) return suggestions;

    const testItems = [
      { name: bn ? "ভিজিটিং কার্ড" : "Business Card", pieceW: 3.5, pieceH: 2, qty: 1000 },
      { name: bn ? "স্টিকার 2×2″" : "Sticker 2×2″", pieceW: 2, pieceH: 2, qty: 500 },
      { name: bn ? "স্টিকার 3×1″" : "Sticker 3×1″", pieceW: 3, pieceH: 1, qty: 500 },
      { name: bn ? "লেবেল 4×2″" : "Label 4×2″", pieceW: 4, pieceH: 2, qty: 500 },
      { name: bn ? "আইডি কার্ড" : "ID Card", pieceW: 3.375, pieceH: 2.125, qty: 500 },
    ];

    for (const item of testItems) {
      const across = Math.floor(sheetW / (item.pieceW + kerf));
      const down = Math.floor(usableH / (item.pieceH + kerf));
      const fits = across * down;
      if (fits > 0) {
        suggestions.push({
          ...item,
          fits,
          why: bn
            ? `${across} × ${down} = ${fits} টি প্রতি শীটে`
            : `${across} × ${down} = ${fits} per sheet`,
        });
      }
    }

    return suggestions;
  }, [freeArea, sheetW, usableH, kerf, bn]);

  return (
    <div className="space-y-4">
      {/* Plate efficiency summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatTile
          icon={<Maximize2 className="h-4 w-4" />}
          label={bn ? "মোট প্লেট এরিয়া" : "Total Plate Area"}
          value={`${(totalArea / 645.16).toFixed(1)} sq.in`}
        />
        <StatTile
          icon={<Ruler className="h-4 w-4" />}
          label={bn ? "ব্যবহৃত এরিয়া" : "Used Area"}
          value={`${(usedArea / 645.16).toFixed(1)} sq.in`}
        />
        <StatTile
          icon={<ArrowRight className="h-4 w-4" />}
          label={bn ? "খালি এরিয়া" : "Free Area"}
          value={`${(freeArea / 645.16).toFixed(1)} sq.in`}
          highlight
        />
        <StatTile
          label={bn ? "খালি %" : "Free %"}
          value={`${freePct.toFixed(1)}%`}
          alert={freePct > 20}
        />
      </div>

      {/* Empty spaces detail */}
      {emptySpaces.length > 0 && (
        <div className="rounded-lg border border-border bg-background/40 p-4">
          <p className="text-xs font-mono uppercase tracking-wider text-muted-foreground mb-3">
            {bn ? "খালি জায়গার বিবরণ" : "Empty Space Details"}
          </p>
          <div className="space-y-2">
            {emptySpaces.map((space, i) => (
              <div
                key={i}
                className="flex items-center justify-between rounded-md border border-border/60 bg-surface/40 px-3 py-2"
              >
                <div className="flex items-center gap-3">
                  <span className="text-[10px] font-mono text-muted-foreground w-6">
                    {space.y.toFixed(0)}–{(space.y + space.h).toFixed(0)}mm
                  </span>
                  <span className="text-xs font-medium">{space.label}</span>
                </div>
                <span className="text-xs text-muted-foreground">
                  {space.h.toFixed(1)}mm {bn ? "ফাঁকা" : "empty"}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* What fits suggestions */}
      {suggestedFits.length > 0 && (
        <div className="rounded-lg border border-accent/40 bg-accent/5 p-4">
          <p className="text-xs font-mono uppercase tracking-wider text-accent mb-3">
            {bn ? "এই প্লেটে আর কী ঢোকানো যেতে পারে?" : "What else could fit on this plate?"}
          </p>
          <div className="grid md:grid-cols-2 gap-2">
            {suggestedFits.map((fit) => (
              <div
                key={fit.name}
                className="flex items-center justify-between gap-2 rounded-md border border-border bg-background/60 px-3 py-2"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold truncate">{fit.name}</p>
                  <p className="text-[10px] text-muted-foreground">{fit.why}</p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-xs font-bold text-accent tabular-nums">
                    {fit.fits}
                  </span>
                  {onAddSuggestion && (
                    <button
                      onClick={() =>
                        onAddSuggestion({
                          name: fit.name,
                          pieceW: fit.pieceW,
                          pieceH: fit.pieceH,
                          qty: fit.qty,
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-md bg-accent/15 hover:bg-accent/25 text-accent px-2 py-0.5 text-[10px] font-semibold transition"
                    >
                      <Plus className="h-3 w-3" />
                      {bn ? "যোগ" : "Add"}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Operator advice */}
      <div className="rounded-lg border border-primary/30 bg-primary/5 p-4">
        <p className="text-xs font-mono uppercase tracking-wider text-primary mb-2">
          {bn ? "অপারেটরের পরামর্শ" : "Operator Advice"}
        </p>
        <ul className="space-y-1 text-xs text-foreground/80">
          {freePct > 30 ? (
            <li className="flex items-start gap-2">
              <span className="text-destructive font-bold mt-0.5">!</span>
              <span>
                {bn
                  ? `প্লেটের ${freePct.toFixed(0)}% খালি। আরও ছোট জব যোগ করলে খরচ কমবে।`
                  : `Plate is ${freePct.toFixed(0)}% empty. Adding more small jobs will reduce cost.`}
              </span>
            </li>
          ) : freePct > 15 ? (
            <li className="flex items-start gap-2">
              <span className="text-accent font-bold mt-0.5">→</span>
              <span>
                {bn
                  ? `প্লেটের ${freePct.toFixed(0)}% খালি আছে। ট্রের থেকে ছোট স্টিকার যোগ করুন।`
                  : `Plate has ${freePct.toFixed(0)}% free space. Consider adding small stickers from tray.`}
              </span>
            </li>
          ) : (
            <li className="flex items-start gap-2">
              <span className="text-success font-bold mt-0.5">✓</span>
              <span>
                {bn
                  ? "প্লেট ভালোভাবে ব্যবহৃত হয়েছে। খালি জায়গা কম।"
                  : "Plate is well utilized. Minimal free space."}
              </span>
            </li>
          )}
          <li className="flex items-start gap-2">
            <span className="text-muted-foreground font-bold mt-0.5">•</span>
            <span>
              {bn
                ? `গ্রিপার: ${gripper}mm — এই অংশ ছাপা হয় না। মিনিমাম ${gripper}mm উপরে থেকে কাজ শুরু হবে।`
                : `Gripper: ${gripper}mm — this area is not printable. Jobs start ${gripper}mm from top.`}
            </span>
          </li>
        </ul>
      </div>
    </div>
  );
}

function StatTile({
  icon,
  label,
  value,
  highlight,
  alert,
}: {
  icon?: React.ReactNode;
  label: string;
  value: string;
  highlight?: boolean;
  alert?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-lg border p-3 flex flex-col gap-1",
        alert
          ? "border-destructive/40 bg-destructive/5"
          : highlight
          ? "border-accent/40 bg-accent/5"
          : "border-border bg-surface/40"
      )}
    >
      <div className="flex items-center gap-1.5 text-muted-foreground">
        {icon && <span className="scale-90">{icon}</span>}
        <span className="text-[10px] font-mono uppercase tracking-wider">{label}</span>
      </div>
      <p
        className={cn(
          "font-display text-lg font-bold",
          alert ? "text-destructive" : highlight ? "text-accent" : "text-foreground"
        )}
      >
        {value}
      </p>
    </div>
  );
}
