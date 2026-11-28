import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle, ArrowRight, CheckCircle2, Cloud, Cpu, Loader2, Mic, MicOff,
  Package, Sparkles, WifiOff,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { NumberInput } from "@/components/ui/number-input";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  checkOnDeviceReadiness, isFirebaseConfigured, type OnDeviceReadiness,
} from "@/lib/ai/firebase";
import { parseJobRequest } from "@/lib/ai/estimator/parse";
import {
  calcDieline, DEFAULT_ALLOWANCES, type DielineAllowances,
} from "@/lib/ai/estimator/dielines";
import { fmtDim } from "@/lib/ai/estimator/normalize";
import { recommendSheets } from "@/lib/ai/estimator/sheetFit";
import { buildAiBridge, stashAiBridge, type AiJobBridge } from "@/lib/ai/estimator/apply";
import { useVoiceInput } from "@/lib/ai/estimator/useVoice";
import type {
  DimUnit, EstimateOutcome, HybridPreference, InferenceSourceKind, JobSpec, ProductType,
} from "@/lib/ai/estimator/schema";
import DielineSvg from "./DielineSvg";
import FirebaseSetupDialog from "./FirebaseSetupDialog";

const EXAMPLES = [
  { label: "Shopping Bag", prompt: "Shopping bag 8x10x3 inch, 2000 pcs, 4 colour, 170 GSM art paper, matte lamination" },
  { label: "Sweet Box", prompt: "Sweet box 8x6x3 inch tuck-end, 3000 pcs, 4 colour, 300 GSM Swedish board" },
  { label: "Auto-Lock Box", prompt: "Auto-lock bottom medicine box 100x60x140 mm, 5000 pcs, 4/0, 300 GSM art card" },
  { label: "A4 Leaflet", prompt: "A4 leaflet 5000 pcs, both side 4/4 colour, 130 GSM art paper" },
];

const SOURCE_META: Record<InferenceSourceKind, { label: string; cls: string; icon: typeof Cpu }> = {
  on_device: { label: "On-device AI (Gemini Nano)", cls: "border-success/50 bg-success/10 text-success", icon: Cpu },
  firebase_cloud: { label: "Cloud AI (Firebase Gemini)", cls: "border-primary/40 bg-primary/10 text-primary", icon: Cloud },
  lovable_cloud: { label: "Cloud AI (Backup)", cls: "border-accent/50 bg-accent/15 text-foreground", icon: Cloud },
  local_fallback: { label: "Offline Local Parser", cls: "border-border bg-muted text-muted-foreground", icon: WifiOff },
};

type Props = {
  compact?: boolean;
  preferredTarget?: "single" | "box";
  onApply?: (bridge: AiJobBridge) => void;
};

export default function EstimatorWorkspace({ compact = false, preferredTarget, onApply }: Props) {
  const navigate = useNavigate();
  const [prompt, setPrompt] = useState("");
  const [pref, setPref] = useState<HybridPreference>("prefer_on_device");
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<EstimateOutcome | null>(null);
  const [spec, setSpec] = useState<JobSpec | null>(null);
  const [allow, setAllow] = useState<DielineAllowances>(DEFAULT_ALLOWANCES);
  const [pickedSheetId, setPickedSheetId] = useState<string | null>(null);
  const [onDeviceStatus, setOnDeviceStatus] = useState<OnDeviceReadiness>("unavailable");
  const [, setCfgTick] = useState(0);

  useEffect(() => {
    void checkOnDeviceReadiness().then(setOnDeviceStatus);
  }, []);

  const voice = useVoiceInput((spoken) => {
    setPrompt((prev) => (prev ? `${prev} ${spoken}` : spoken));
  });

  async function runParse(inputText?: string) {
    const q = (inputText ?? prompt).trim();
    if (!q) {
      toast.error("Please type or speak a print job description.");
      return;
    }
    if (inputText) setPrompt(inputText);
    setBusy(true);
    try {
      const res = await parseJobRequest(q, pref);
      setOutcome(res);
      setSpec(res.spec);
      setPickedSheetId(null);
      setAllow(DEFAULT_ALLOWANCES);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not understand that request.");
    } finally {
      setBusy(false);
    }
  }

  const dieline = useMemo(() => {
    if (!spec || !spec.supported) return null;
    return calcDieline({
      productType: spec.productType,
      dim1: spec.dim1,
      dim2: spec.dim2,
      dim3: spec.dim3,
      unit: spec.unit,
      allowances: allow,
    });
  }, [spec, allow]);

  const sheetRows = useMemo(() => {
    if (!dieline) return [];
    return recommendSheets(dieline, spec?.qty ?? null);
  }, [dieline, spec?.qty]);

  const pickedSheet = useMemo(
    () => sheetRows.find((r) => r.id === pickedSheetId) ?? sheetRows[0] ?? null,
    [sheetRows, pickedSheetId],
  );

  function updSpec(patch: Partial<JobSpec>) {
    setSpec((cur) => (cur ? { ...cur, ...patch } : cur));
  }

  function handleApply(target: "single" | "box") {
    if (!spec || !dieline) return;
    const bridge = buildAiBridge(spec, dieline, target, pickedSheet);
    if (onApply) {
      onApply(bridge);
      return;
    }
    stashAiBridge(bridge);
    navigate(`/job?mode=${target}`);
  }

  const dimLabels = spec?.productType === "shopping_bag"
    ? ["Width (W)", "Height (H)", "Gusset (G)"]
    : spec?.productType === "flat_print"
    ? ["Width", "Height", ""]
    : ["Length (L)", "Width / Depth (W)", "Height (H)"];

  const srcBadge = outcome ? SOURCE_META[outcome.source] : null;
  const firebaseReady = isFirebaseConfigured();

  return (
    <div className="space-y-4">
      {/* Input & Hybrid Controls */}
      <section className="rounded-2xl border-2 border-primary/30 bg-surface p-4 shadow-sm">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
              <Sparkles className="h-3.5 w-3.5" /> Hybrid AI
            </span>
            <span className="text-xs text-muted-foreground">
              {onDeviceStatus === "available"
                ? "Gemini Nano ready on device"
                : firebaseReady
                ? "Firebase Cloud Gemini connected"
                : "Cloud AI backup active"}
            </span>
          </div>
          <FirebaseSetupDialog onDeviceStatus={onDeviceStatus} onSaved={() => setCfgTick((n) => n + 1)} />
        </div>

        <div className="mb-2 flex flex-wrap gap-1.5">
          {EXAMPLES.map((ex) => (
            <button
              key={ex.label}
              type="button"
              onClick={() => void runParse(ex.prompt)}
              className="rounded-full border border-border bg-muted/60 px-2.5 py-1 text-xs font-medium text-foreground transition hover:border-primary hover:bg-primary/10"
            >
              {ex.label}
            </button>
          ))}
        </div>

        <textarea
          rows={compact ? 2 : 3}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === "Enter") void runParse();
          }}
          placeholder='Describe any bag, tuck box, auto-lock box, or leaflet in English or Bangla — e.g. "Sweet box 8x6x3 inch, 3000 pcs, 4 colour, 300 GSM Swedish board"'
          className="w-full rounded-xl border-2 border-border bg-background p-3 text-sm outline-none focus:border-primary"
        />

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Inference mode"
              value={pref}
              onChange={(e) => setPref(e.target.value as HybridPreference)}
              className="h-9 rounded-md border border-border bg-background px-2 text-xs font-medium"
            >
              <option value="prefer_on_device">Hybrid (On-device first)</option>
              <option value="only_on_device">On-device only (Gemini Nano)</option>
              <option value="only_in_cloud">Cloud only (Gemini)</option>
            </select>

            {voice.supported && (
              <div className="inline-flex items-center rounded-md border border-border bg-background">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={voice.toggle}
                  className={cn("h-9 gap-1.5 px-2.5 text-xs", voice.listening && "text-destructive")}
                >
                  {voice.listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                  {voice.listening ? "Stop" : "Voice"}
                </Button>
                <button
                  type="button"
                  onClick={() => voice.setVoiceLang(voice.voiceLang === "en-US" ? "bn-BD" : "en-US")}
                  className="border-l border-border px-2 py-1.5 text-[11px] font-semibold text-muted-foreground hover:text-foreground"
                  title="Switch speech language"
                >
                  {voice.voiceLang === "en-US" ? "EN" : "BN"}
                </button>
              </div>
            )}
          </div>

          <Button type="button" onClick={() => void runParse()} disabled={busy} className="gap-1.5 font-bold">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {busy ? "Understanding..." : "Understand Job"}
          </Button>
        </div>

        {voice.error && <p className="mt-2 text-xs text-destructive">{voice.error}</p>}
      </section>

      {/* Inference Source Banner */}
      {outcome && srcBadge && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-xs">
          <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-semibold", srcBadge.cls)}>
            <srcBadge.icon className="h-3.5 w-3.5" />
            {srcBadge.label}
          </span>
          <span className="text-muted-foreground">
            {outcome.note} · {outcome.latencyMs} ms
          </span>
        </div>
      )}

      {/* Unsupported item notice */}
      {spec && !spec.supported && (
        <section className="rounded-2xl border-2 border-warning/60 bg-warning/10 p-4 text-sm">
          <div className="flex items-start gap-2 font-bold text-foreground">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-warning" />
            <div>
              <p>Not supported in AI Smart Estimator yet</p>
              <p className="mt-1 font-normal text-muted-foreground">
                {spec.unsupportedReason || "Currently supported: Shopping Bags, Tuck-End Boxes, Auto-Lock Bottom Boxes, and Flat Print Jobs (leaflets, cards, stickers)."}
              </p>
              <Button type="button" variant="outline" size="sm" className="mt-3" onClick={() => navigate("/job")}>
                Open All Calculators <ArrowRight className="ml-1 h-4 w-4" />
              </Button>
            </div>
          </div>
        </section>
      )}

      {/* Editable AI-Understood Spec */}
      {spec && spec.supported && (
        <section className="space-y-4 rounded-2xl border-2 border-border bg-surface p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-bold">
              <Package className="h-5 w-5 text-primary" />
              AI Understood (Editable)
            </h2>
            <span className="text-xs text-muted-foreground">
              AI only fills inputs — PressForma engines compute every size &amp; sheet count.
            </span>
          </div>

          {spec.uncertain.length > 0 && (
            <div className="rounded-xl border border-warning/50 bg-warning/10 p-3 text-xs">
              <div className="mb-1 flex items-center gap-1.5 font-bold text-foreground">
                <AlertTriangle className="h-4 w-4 text-warning" /> Please confirm missing details:
              </div>
              <ul className="list-disc space-y-0.5 pl-5 text-muted-foreground">
                {spec.uncertain.map((u, i) => <li key={i}>{u}</li>)}
              </ul>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="text-xs">
              <span className="mb-1 block font-semibold text-muted-foreground">Product Type</span>
              <select
                value={spec.productType}
                onChange={(e) => updSpec({ productType: e.target.value as ProductType })}
                className="h-10 w-full rounded-md border border-border bg-background px-2 text-sm font-medium"
              >
                <option value="shopping_bag">Paper Shopping Bag</option>
                <option value="tuck_box">Tuck-End Box</option>
                <option value="autolock_box">Auto-Lock Bottom Box</option>
                <option value="flat_print">Flat Print (Leaflet / Card)</option>
              </select>
            </label>

            <label className="text-xs">
              <span className="mb-1 block font-semibold text-muted-foreground">Job Name</span>
              <input
                value={spec.productName}
                onChange={(e) => updSpec({ productName: e.target.value })}
                className="h-10 w-full rounded-md border border-border bg-background px-2.5 text-sm"
                placeholder="e.g. Sweet Box"
              />
            </label>

            <label className="text-xs">
              <span className="mb-1 block font-semibold text-muted-foreground">Quantity (pcs)</span>
              <NumberInput
                integer
                min={1}
                value={spec.qty ?? undefined}
                onValueChange={(v) => updSpec({ qty: v || null })}
                placeholder="e.g. 2000"
              />
            </label>

            <label className="text-xs">
              <span className="mb-1 block font-semibold text-muted-foreground">Unit</span>
              <select
                value={spec.unit}
                onChange={(e) => updSpec({ unit: e.target.value as DimUnit })}
                className="h-10 w-full rounded-md border border-border bg-background px-2 text-sm font-medium"
              >
                <option value="in">Inches (in)</option>
                <option value="mm">Millimetres (mm)</option>
                <option value="cm">Centimetres (cm)</option>
              </select>
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <label className="text-xs">
              <span className="mb-1 block font-semibold text-muted-foreground">{dimLabels[0]}</span>
              <NumberInput
                value={spec.dim1 ?? undefined}
                onValueChange={(v) => updSpec({ dim1: v || null })}
                placeholder="0"
              />
            </label>
            <label className="text-xs">
              <span className="mb-1 block font-semibold text-muted-foreground">{dimLabels[1]}</span>
              <NumberInput
                value={spec.dim2 ?? undefined}
                onValueChange={(v) => updSpec({ dim2: v || null })}
                placeholder="0"
              />
            </label>
            {spec.productType !== "flat_print" && (
              <label className="text-xs">
                <span className="mb-1 block font-semibold text-muted-foreground">{dimLabels[2]}</span>
                <NumberInput
                  value={spec.dim3 ?? undefined}
                  onValueChange={(v) => updSpec({ dim3: v || null })}
                  placeholder="0"
                />
              </label>
            )}
            <label className="text-xs">
              <span className="mb-1 block font-semibold text-muted-foreground">Sides</span>
              <select
                value={spec.sides}
                onChange={(e) => updSpec({ sides: e.target.value === "double" ? "double" : "single", colorsBack: e.target.value === "double" ? (spec.colorsBack || 4) : 0 })}
                className="h-10 w-full rounded-md border border-border bg-background px-2 text-sm"
              >
                <option value="single">Single Side</option>
                <option value="double">Both Sides</option>
              </select>
            </label>
            <label className="text-xs">
              <span className="mb-1 block font-semibold text-muted-foreground">Front Colours</span>
              <NumberInput
                integer
                value={spec.colorsFront ?? undefined}
                onValueChange={(v) => updSpec({ colorsFront: Math.min(8, v) })}
                placeholder="4"
              />
            </label>
            {spec.sides === "double" && (
              <label className="text-xs">
                <span className="mb-1 block font-semibold text-muted-foreground">Back Colours</span>
                <NumberInput
                  integer
                  value={spec.colorsBack ?? undefined}
                  onValueChange={(v) => updSpec({ colorsBack: Math.min(8, v) })}
                  placeholder="4"
                />
              </label>
            )}
          </div>

          {(spec.paperNote || spec.finishing.length > 0) && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {spec.paperNote && (
                <span className="rounded-full border border-border bg-muted px-2.5 py-1 font-medium">
                  Paper: {spec.paperNote}
                </span>
              )}
              {spec.finishing.map((f) => (
                <span key={f} className="rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 font-medium text-primary">
                  {f}
                </span>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Deterministic Open Flat Size + Dieline + Sheet Recommendations */}
      {spec && spec.supported && dieline && (
        <section className="space-y-4 rounded-2xl border-2 border-primary/40 bg-surface p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="text-base font-bold">Open Flat Size &amp; Dieline</h2>
              <p className="text-xs text-muted-foreground">
                {dieline.widthFormula} · {dieline.heightFormula}
              </p>
            </div>
            <div className="rounded-lg bg-primary/10 px-3 py-1.5 text-sm font-extrabold text-primary tabular-nums">
              {fmtDim(dieline.flatW, spec.unit)} × {fmtDim(dieline.flatH, spec.unit)}
              {spec.unit !== "in" && (
                <span className="ml-1.5 text-xs font-semibold text-muted-foreground">
                  ({dieline.flatW}" × {dieline.flatH}")
                </span>
              )}
            </div>
          </div>

          {/* Editable Allowances */}
          {spec.productType !== "flat_print" && (
            <div className="grid gap-2 rounded-xl border border-border bg-muted/30 p-3 sm:grid-cols-2 lg:grid-cols-4">
              <label className="text-xs">
                <span className="mb-1 block font-medium text-muted-foreground">Glue Flap (in)</span>
                <NumberInput value={allow.glueFlap} onValueChange={(v) => setAllow((a) => ({ ...a, glueFlap: v }))} />
              </label>
              {spec.productType === "shopping_bag" ? (
                <>
                  <label className="text-xs">
                    <span className="mb-1 block font-medium text-muted-foreground">Top Fold (in)</span>
                    <NumberInput value={allow.topFold} onValueChange={(v) => setAllow((a) => ({ ...a, topFold: v }))} />
                  </label>
                  <label className="text-xs">
                    <span className="mb-1 block font-medium text-muted-foreground">Bottom Overlap (in)</span>
                    <NumberInput value={allow.bottomOverlap} onValueChange={(v) => setAllow((a) => ({ ...a, bottomOverlap: v }))} />
                  </label>
                  <label className="text-xs">
                    <span className="mb-1 block font-medium text-muted-foreground">Bag Construction</span>
                    <select
                      value={allow.bagParts}
                      onChange={(e) => setAllow((a) => ({ ...a, bagParts: e.target.value === "2" ? 2 : 1 }))}
                      className="h-10 w-full rounded-md border border-border bg-background px-2 text-sm"
                    >
                      <option value="1">1-Part (Single sheet)</option>
                      <option value="2">2-Part (Large bag)</option>
                    </select>
                  </label>
                </>
              ) : (
                <>
                  <label className="text-xs">
                    <span className="mb-1 block font-medium text-muted-foreground">Tuck Tongue (in)</span>
                    <NumberInput value={allow.tuckFlap} onValueChange={(v) => setAllow((a) => ({ ...a, tuckFlap: v }))} />
                  </label>
                  {spec.productType === "autolock_box" && (
                    <label className="text-xs">
                      <span className="mb-1 block font-medium text-muted-foreground">Auto-Lock Base (in, blank=auto)</span>
                      <NumberInput
                        value={allow.autoLockBottomOverride ?? undefined}
                        onValueChange={(v) => setAllow((a) => ({ ...a, autoLockBottomOverride: v || null }))}
                        placeholder={String(dieline.panels.bottomBand)}
                      />
                    </label>
                  )}
                </>
              )}
            </div>
          )}

          <DielineSvg dieline={dieline} unit={spec.unit} />

          {dieline.notes.length > 0 && (
            <ul className="list-disc space-y-0.5 pl-5 text-xs text-muted-foreground">
              {dieline.notes.map((n, i) => <li key={i}>{n}</li>)}
            </ul>
          )}

          {/* Sheet Fit Recommendations */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold">Best Sheet &amp; Machine Fit (from your shop settings)</h3>
              <span className="text-xs text-muted-foreground">Tap a row to prefill sheet &amp; press</span>
            </div>

            {sheetRows.length === 0 ? (
              <p className="rounded-lg border border-warning/50 bg-warning/10 p-3 text-xs text-foreground">
                Open size ({dieline.flatW}" × {dieline.flatH}") is larger than your enabled press machines.
                {spec.productType === "shopping_bag" && allow.bagParts === 1
                  ? " Try switching Bag Construction to 2-Part above!"
                  : " You can still open it in the calculator to choose a larger sheet/machine."}
              </p>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {sheetRows.map((row) => {
                  const active = pickedSheet?.id === row.id;
                  return (
                    <button
                      key={row.id}
                      type="button"
                      onClick={() => setPickedSheetId(row.id)}
                      className={cn(
                        "rounded-xl border-2 p-3 text-left text-xs transition",
                        active ? "border-primary bg-primary/10" : "border-border bg-background hover:border-primary/60",
                      )}
                    >
                      <div className="flex items-center justify-between gap-1 font-bold text-foreground">
                        <span className="truncate">{row.sheetName}</span>
                        {active && <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />}
                      </div>
                      <div className="mt-1 text-muted-foreground">
                        Press: {row.machine.name} ({row.machine.w}×{row.machine.h}")
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 font-semibold tabular-nums">
                        <span>{row.option.upsPerSheet} ups / sheet</span>
                        <span>{row.fullSheetsNeeded} full sheets</span>
                        <span className={row.option.wastePct <= 18 ? "text-success" : "text-warning"}>
                          {Math.round(row.option.wastePct)}% waste
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Apply Actions */}
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-3">
            {onApply ? (
              <Button
                type="button"
                size="lg"
                onClick={() => handleApply(preferredTarget ?? "single")}
                className="gap-2 bg-success font-bold text-primary-foreground hover:bg-success/90"
              >
                Apply to Calculator <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <>
                {(spec.productType === "tuck_box" || spec.productType === "autolock_box") && (
                  <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    onClick={() => handleApply("box")}
                    className="gap-2 border-2 border-primary font-bold text-primary"
                  >
                    Open in Box / Pasting Mode <ArrowRight className="h-4 w-4" />
                  </Button>
                )}
                <Button
                  type="button"
                  size="lg"
                  onClick={() => handleApply("single")}
                  className="gap-2 bg-success font-bold text-primary-foreground hover:bg-success/90"
                >
                  Open in Calculator <ArrowRight className="h-4 w-4" />
                </Button>
              </>
            )}
          </div>
        </section>
      )}
    </div>
  );
}