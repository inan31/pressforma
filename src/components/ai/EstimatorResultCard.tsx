import { useMemo, useState } from "react";
import { ArrowRight, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  allowancesFromSpec,
  calcDieline,
  DEFAULT_ALLOWANCES,
  isPackagingType,
  type DielineResult,
} from "@/lib/ai/estimator/dielines";
import { fmtDim } from "@/lib/ai/estimator/normalize";
import { recommendSheets, type SheetFitRow } from "@/lib/ai/estimator/sheetFit";
import {
  buildAiBridge,
  buildAiDiaryBridge,
  buildAiDigitalBridge,
  buildAiLaserBridge,
  buildAiMagazineBridge,
  type AiDiaryBridge,
  type AiDigitalBridge,
  type AiJobBridge,
  type AiLaserBridge,
  type AiMagazineBridge,
} from "@/lib/ai/estimator/apply";
import type { JobSpec } from "@/lib/ai/estimator/schema";
import DielineSvg from "./DielineSvg";

type Props = {
  spec: JobSpec;
  index?: number;
  total?: number;
  onApply: (bridge: AiJobBridge) => void;
  onOpenMagazine?: (bridge: AiMagazineBridge) => void;
  onOpenDiary?: (bridge: AiDiaryBridge) => void;
  onOpenDigital?: (bridge: AiDigitalBridge) => void;
  onOpenLaser?: (bridge: AiLaserBridge) => void;
  onOpenCalculators: () => void;
};

function specSummaryLine(spec: JobSpec): string {
  const parts: string[] = [];
  if (spec.dim1 && spec.dim2) {
    const d = spec.dim3 && isPackagingType(spec.productType)
      ? `${spec.dim1}×${spec.dim2}×${spec.dim3} ${spec.unit}`
      : `${spec.dim1}×${spec.dim2} ${spec.unit}`;
    parts.push(d);
  }
  if (spec.pages) {
    parts.push(spec.productType === "calendar" ? `${spec.pages} leaves` : `${spec.pages} pages`);
  }
  if (spec.qty) parts.push(`${spec.qty.toLocaleString("en-US")} pcs`);
  if (spec.colorsFront) {
    parts.push(spec.sides === "double" ? `${spec.colorsFront}/${spec.colorsBack ?? spec.colorsFront} colour` : `${spec.colorsFront} colour`);
  }
  if (spec.paperNote) parts.push(spec.paperNote);
  if (spec.finishing.length) parts.push(spec.finishing.join(", "));
  return parts.join(" · ");
}

export default function EstimatorResultCard({
  spec, index = 0, total = 1, onApply, onOpenMagazine, onOpenDiary, onOpenDigital, onOpenLaser, onOpenCalculators,
}: Props) {
  const isBag = spec.productType === "shopping_bag";
  const isPackaging = isPackagingType(spec.productType);
  const isBookLike = spec.productType === "magazine" || spec.productType === "diary" || spec.productType === "calendar";
  const isDigital = spec.productType === "digital_banner";
  const isLaser = spec.productType === "colour_laser";

  const bagOne = useMemo(() => (
    isBag && spec.supported
      ? calcDieline({ productType: "shopping_bag", dim1: spec.dim1, dim2: spec.dim2, dim3: spec.dim3, unit: spec.unit, allowances: { ...DEFAULT_ALLOWANCES, ...allowancesFromSpec(spec, 1) } })
      : null
  ), [isBag, spec]);

  const bagTwo = useMemo(() => (
    isBag && spec.supported
      ? calcDieline({ productType: "shopping_bag", dim1: spec.dim1, dim2: spec.dim2, dim3: spec.dim3, unit: spec.unit, allowances: { ...DEFAULT_ALLOWANCES, ...allowancesFromSpec(spec, 2) } })
      : null
  ), [isBag, spec]);

  const bagOneFits = useMemo(() => (bagOne ? recommendSheets(bagOne, spec.qty) : []), [bagOne, spec.qty]);
  const bagTwoFits = useMemo(() => (bagTwo ? recommendSheets(bagTwo, spec.qty) : []), [bagTwo, spec.qty]);

  // Default to 2-part automatically if 1-piece doesn't fit enabled press machines
  const [bagPartsOverride, setBagPartsOverride] = useState<1 | 2 | null>(null);
  const activeBagParts: 1 | 2 = bagPartsOverride ?? (isBag && bagOneFits.length === 0 && bagTwoFits.length > 0 ? 2 : 1);

  const activeDieline: DielineResult | null = useMemo(() => {
    if (!spec.supported) return null;
    if (isBag) return activeBagParts === 2 ? bagTwo : bagOne;
    return calcDieline({
      productType: spec.productType,
      dim1: spec.dim1,
      dim2: spec.dim2,
      dim3: spec.dim3,
      unit: spec.unit,
      allowances: allowancesFromSpec(spec),
    });
  }, [spec, isBag, activeBagParts, bagOne, bagTwo]);

  const sheetRows = useMemo<SheetFitRow[]>(() => {
    if (!activeDieline || isBookLike || isDigital || isLaser) return [];
    if (isBag) return activeBagParts === 2 ? bagTwoFits : bagOneFits;
    return recommendSheets(activeDieline, spec.qty);
  }, [activeDieline, isBookLike, isDigital, isLaser, isBag, activeBagParts, bagOneFits, bagTwoFits, spec.qty]);

  const [pickedSheetId, setPickedSheetId] = useState<string | null>(null);
  const [showMoreSheets, setShowMoreSheets] = useState(false);
  const pickedSheet = sheetRows.find((r) => r.id === pickedSheetId) ?? sheetRows[0] ?? null;

  if (!spec.supported) {
    return (
      <div className="rounded-2xl border border-border/80 bg-surface p-4 text-sm">
        <p className="font-semibold text-foreground">{spec.productName || "Unsupported item"}</p>
        <p className="mt-1 text-muted-foreground">
          {spec.unsupportedReason || "Supported here: Shopping Bags, Tuck Boxes, Auto-Lock Boxes, and Flat Print jobs."}
        </p>
        <Button type="button" variant="ghost" size="sm" className="mt-2 h-8 px-2 text-xs text-primary" onClick={onOpenCalculators}>
          Open all calculators <ArrowRight className="ml-1 h-3.5 w-3.5" />
        </Button>
      </div>
    );
  }

  const title = spec.productName || (isBag ? "Paper Shopping Bag" : spec.productType === "flat_print" ? "Print Job" : "Packaging Box");
  const summary = specSummaryLine(spec);
  const isBox = spec.productType === "tuck_box" || spec.productType === "autolock_box";

  // Digital Banner / PVC / Flex & Colour Laser / Photocopy routing cards
  if (isDigital || isLaser) {
    const badgeLabel = isDigital ? "Digital Print" : "Colour Laser";
    const destLabel = isDigital ? "Open Digital Print Calculator" : "Open Colour Laser Calculator";
    const fillNote = isDigital
      ? "Pre-fills width, height (ft/in) & pieces. Pick roll media and buy/sell sq-ft rates on the Digital Print page."
      : "Pre-fills size, copies, single/both sides (and pages for books). Choose paper and per-sheet rates on the Colour Laser page.";
    return (
      <div className="space-y-3 rounded-2xl border border-border/70 bg-surface p-4 shadow-xs">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground">
              {total > 1 ? `${index + 1}. ` : ""}{spec.productName || (isDigital ? "Digital Banner" : "Colour Laser Print")}
            </p>
            {summary && <p className="text-xs text-muted-foreground">{summary}</p>}
          </div>
          <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
            {badgeLabel}
          </span>
        </div>
        <p className="text-xs text-muted-foreground">{fillNote}</p>
        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <span className="text-[11px] text-muted-foreground">
            Need to change size, quantity, or sides? Just reply in chat.
          </span>
          <Button
            type="button"
            variant="soft"
            size="sm"
            className="h-8 gap-1 px-3 text-xs font-medium"
            onClick={() => {
              if (isDigital && onOpenDigital) onOpenDigital(buildAiDigitalBridge(spec));
              else if (isLaser && onOpenLaser) onOpenLaser(buildAiLaserBridge(spec));
              else onOpenCalculators();
            }}
          >
            {destLabel} <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    );
  }

  // Magazine / Diary / Calendar routing card (no dieline; guides directly to the right calculator)
  if (isBookLike) {
    const destLabel =
      spec.productType === "magazine" ? "Open Magazine Calculator"
      : spec.productType === "calendar" ? "Open Calendar Calculator"
      : "Open Diary / Notebook Calculator";
    const fillNote =
      spec.productType === "calendar"
        ? "Pre-fills size, leaves, copies, sides & colours. Choose paper and machine on the Calendar page."
        : "Pre-fills page size, total pages, copies & colours. Choose paper, binding and machine on the calculator page.";
    return (
      <div className="space-y-3 rounded-2xl border border-border/70 bg-surface p-4 shadow-xs">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground">
              {total > 1 ? `${index + 1}. ` : ""}{title}
            </p>
            {summary && <p className="text-xs text-muted-foreground">{summary}</p>}
          </div>
          <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
            {spec.productType === "magazine" ? "Magazine" : spec.productType === "calendar" ? "Calendar" : "Diary / Notebook"}
          </span>
        </div>
        <p className="text-xs text-muted-foreground">{fillNote}</p>
        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <span className="text-[11px] text-muted-foreground">
            Need to add pages, size, or copies? Just reply in chat.
          </span>
          <Button
            type="button"
            variant="soft"
            size="sm"
            className="h-8 gap-1 px-3 text-xs font-medium"
            onClick={() => {
              if (spec.productType === "magazine" && onOpenMagazine) {
                onOpenMagazine(buildAiMagazineBridge(spec));
              } else if (onOpenDiary) {
                onOpenDiary(buildAiDiaryBridge(spec));
              } else {
                onOpenCalculators();
              }
            }}
          >
            {destLabel} <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3 rounded-2xl border border-border/70 bg-surface p-4 shadow-xs">
      {/* Concise 1-line summary — no bulky editable form */}
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-foreground">
            {total > 1 ? `${index + 1}. ` : ""}{title}
          </p>
          {summary && <p className="text-xs text-muted-foreground">{summary}</p>}
        </div>
        {!isBag && activeDieline && (
          <div className="text-right tabular-nums">
            <span className="text-base font-bold text-foreground">
              {fmtDim(activeDieline.flatW, spec.unit)} × {fmtDim(activeDieline.flatH, spec.unit)}
            </span>
            {spec.unit !== "in" && (
              <span className="ml-1.5 text-xs text-muted-foreground">({activeDieline.flatW}" × {activeDieline.flatH}")</span>
            )}
          </div>
        )}
      </div>

      {/* Missing dimensions gentle chat hint */}
      {!activeDieline && (
        <p className="rounded-xl bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
          {!spec.dim1 || !spec.dim2
            ? isBag
              ? 'Size is missing — reply with dimensions, e.g. "12x14, gusset 3 in".'
              : isBox
              ? 'Size is missing — reply with dimensions, e.g. "8x6x3 in".'
              : 'Size is missing — reply with dimensions, e.g. "8x10 in".'
            : isBag
            ? 'Side gusset is missing — reply e.g. "gusset 3 in" to calculate open flat size.'
            : 'Height is missing — reply e.g. "height 3 in" to calculate open flat size.'}
        </p>
      )}

      {/* Shopping Bag: Side-by-side 1-Piece vs 2-Part comparison */}
      {isBag && bagOne && bagTwo && (
        <div className="grid gap-2 sm:grid-cols-2">
          {([
            { parts: 1 as const, d: bagOne, fits: bagOneFits, heading: "1-Piece (Full Bag)", hint: "Single sheet, 1 glue seam — best for larger press" },
            { parts: 2 as const, d: bagTwo, fits: bagTwoFits, heading: "2-Part (Split Bag)", hint: "2 printed parts per bag — fits smaller press & saves waste" },
          ]).map((opt) => {
            const selected = activeBagParts === opt.parts;
            const top = opt.fits[0];
            return (
              <button
                key={opt.parts}
                type="button"
                onClick={() => { setBagPartsOverride(opt.parts); setPickedSheetId(null); }}
                className={cn(
                  "rounded-xl border p-3 text-left transition",
                  selected ? "border-navbar bg-navbar/5" : "border-border/70 bg-background hover:border-foreground/30",
                )}
              >
                <div className="flex items-center justify-between gap-2 text-xs font-semibold text-foreground">
                  <span>{opt.heading}</span>
                  {opt.parts === 2 && <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">×2 pcs/bag</span>}
                </div>
                <p className="mt-1 text-base font-bold tabular-nums text-foreground">
                  {fmtDim(opt.d.flatW, spec.unit)} × {fmtDim(opt.d.flatH, spec.unit)}
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">{opt.hint}</p>
                <p className="mt-1 text-[11px] font-medium text-muted-foreground">
                  {top
                    ? `Best: ${top.sheetName} · ${top.option.upsPerSheet} ups · ${Math.round(top.option.wastePct)}% waste`
                    : "Too large for current press machines"}
                </p>
              </button>
            );
          })}
        </div>
      )}

      {/* Dieline diagram & step-by-step allowance math — ONLY for packaging (bags & boxes) */}
      {activeDieline && (
        <>
          {isPackaging && (
            <>
              <DielineSvg dieline={activeDieline} unit={spec.unit} />
              <div className="space-y-1.5 rounded-xl border border-border/60 bg-background px-3 py-2.5 text-xs">
                <p className="text-foreground">
                  <span className="font-semibold text-muted-foreground">Width: </span>
                  <span className="tabular-nums">{activeDieline.widthFormula}</span>
                </p>
                <p className="text-foreground">
                  <span className="font-semibold text-muted-foreground">Height: </span>
                  <span className="tabular-nums">{activeDieline.heightFormula}</span>
                </p>
                {activeDieline.allowanceList.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {activeDieline.allowanceList.map((al) => (
                      <span key={al.key} className="rounded-md bg-muted/70 px-2 py-0.5 text-[11px] text-foreground tabular-nums">
                        {al.label}: <strong>{fmtDim(al.valueIn, spec.unit)}</strong>
                        {al.note ? ` (${al.note})` : ""}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {/* Simple 1-line sheet & machine recommendation with optional expandable list */}
          <div className="rounded-xl bg-muted/40 px-3 py-2 text-xs">
            {pickedSheet ? (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-foreground">
                  <span className="font-semibold">{pickedSheet.sheetName}</span>
                  {" — "}
                  {pickedSheet.option.upsPerSheet} ups,{" "}
                  <span className={pickedSheet.option.wastePct <= 18 ? "font-semibold text-success" : "font-semibold text-warning"}>
                    {Math.round(pickedSheet.option.wastePct)}% waste
                  </span>
                  {" "}({pickedSheet.machine.name}
                  {spec.qty ? ` · ${pickedSheet.fullSheetsNeeded} sheets` : ""})
                </span>
                {sheetRows.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setShowMoreSheets((s) => !s)}
                    className="inline-flex items-center gap-0.5 font-medium text-muted-foreground hover:text-foreground"
                  >
                    {showMoreSheets ? "Hide" : `More (${sheetRows.length - 1})`}
                    {showMoreSheets ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                  </button>
                )}
              </div>
            ) : (
              <span className="text-muted-foreground">
                Open size ({activeDieline.flatW}" × {activeDieline.flatH}") exceeds your enabled press sizes.
                {isBag && activeBagParts === 1 ? " Select 2-Part above for smaller machines." : ""}
              </span>
            )}

            {showMoreSheets && sheetRows.length > 1 && (
              <div className="mt-2 grid gap-1.5 border-t border-border/60 pt-2 sm:grid-cols-2">
                {sheetRows.map((row) => (
                  <button
                    key={row.id}
                    type="button"
                    onClick={() => setPickedSheetId(row.id)}
                    className={cn(
                      "rounded-lg border px-2.5 py-1.5 text-left transition",
                      pickedSheet?.id === row.id ? "border-navbar bg-background font-semibold" : "border-transparent bg-background/60 hover:border-border",
                    )}
                  >
                    <span className="block text-foreground">{row.sheetName} ({row.machine.name})</span>
                    <span className="text-[11px] text-muted-foreground">
                      {row.option.upsPerSheet} ups · {Math.round(row.option.wastePct)}% waste · {row.fullSheetsNeeded} sheets
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Subtle secondary calculator handoff */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            <span className="text-[11px] text-muted-foreground">
              {isBag
                ? 'Adjust in chat: e.g. "gusset 4", "top fold 1.5", "pasting 0.75".'
                : isBox
                ? 'Adjust in chat: e.g. "tuck lip 0.75", "pasting 0.75", "5000 pcs".'
                : 'Adjust in chat: e.g. "4 color both side" or "5000 pcs".'}
            </span>
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="soft"
                size="sm"
                className="h-8 gap-1 px-3 text-xs font-medium"
                onClick={() => onApply(buildAiBridge(spec, activeDieline, "single", pickedSheet))}
              >
                Open Single Job <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}