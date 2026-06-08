// Sheet Editor — Simple Auto-Fill Mode.
// Flow: select paper → click product → auto-fill as many as fit. Drag to
// rearrange, rotate, copy, delete. Count auto-updates from placements.
// No marquee, no lock, no overlays, no PDF/template/suggest clutter.

import * as React from "react";
import {
  Plus, X, RotateCw, Copy, Trash2, Undo2, Redo2, Move, Pencil,
} from "lucide-react";
import { toast } from "sonner";
import { JOB_COLORS } from "@/lib/combo";
import { usePresets, type Preset } from "@/lib/tray/storage";
import { EditPresetDialog } from "@/components/tray/EditPresetDialog";
import PerProductColorPicker, { type PerProductMeta } from "@/components/tray/PerProductColorPicker";
import FinishingPicker from "@/components/job/FinishingPicker";
import NumField from "@/components/ui/NumField";
import { cn } from "@/lib/utils";
import {
  placementSize,
  type Placement,
  type ProductDef,
  type SheetState,
  type Rotation,
} from "@/lib/sheet-editor/types";
import {
  checkPlacement,
  findFreeSlot,
  rectOf,
  snap,
} from "@/lib/sheet-editor/geometry";
import { magneticSnap, type SnapLine } from "@/lib/sheet-editor/snapping";

const defaultMeta: PerProductMeta = { colors: "4/4", sides: "both" };

interface Props {
  state: SheetState;
  onChange: (next: SheetState) => void;
  sheet: { w: number; h: number; id: string; label: string } | null;
  gripper: number;
  bn: boolean;
}

type DragState = {
  placementId: string;
  startX: number;
  startY: number;
  origX: number;
  origY: number;
  pxPerIn: number;
  pointerId: number;
};

export default function SheetEditor({ state, onChange, sheet, gripper, bn }: Props) {
  const { presets, upsert: upsertPreset, remove: removePreset } = usePresets();

  // ── undo / redo ────────────────────────────────────────────────────
  const historyRef = React.useRef<{ past: SheetState[]; future: SheetState[] }>({ past: [], future: [] });
  const stateRef = React.useRef<SheetState>(state);
  React.useEffect(() => { stateRef.current = state; }, [state]);
  const [, forceTick] = React.useReducer((x) => x + 1, 0);

  const commit = React.useCallback((next: SheetState) => {
    historyRef.current.past.push(stateRef.current);
    if (historyRef.current.past.length > 100) historyRef.current.past.shift();
    historyRef.current.future = [];
    onChange(next);
    forceTick();
  }, [onChange]);

  const undo = React.useCallback(() => {
    const h = historyRef.current;
    const prev = h.past.pop();
    if (!prev) return;
    h.future.push(stateRef.current);
    onChange(prev);
    forceTick();
  }, [onChange]);

  const redo = React.useCallback(() => {
    const h = historyRef.current;
    const next = h.future.pop();
    if (!next) return;
    h.past.push(stateRef.current);
    onChange(next);
    forceTick();
  }, [onChange]);

  // ── single selection ───────────────────────────────────────────────
  const [selectedId, setSelectedId] = React.useState<string | null>(null);

  // ── preset dialog ──────────────────────────────────────────────────
  const [editingPreset, setEditingPreset] = React.useState<Preset | null>(null);
  const [presetDialogOpen, setPresetDialogOpen] = React.useState(false);

  // ── custom one-off ─────────────────────────────────────────────────
  const [customOpen, setCustomOpen] = React.useState(false);
  const [customW, setCustomW] = React.useState(3.5);
  const [customH, setCustomH] = React.useState(2);
  const [customName, setCustomName] = React.useState("");

  // ── canvas sizing ──────────────────────────────────────────────────
  const wrapRef = React.useRef<HTMLDivElement | null>(null);
  const [wrapW, setWrapW] = React.useState(600);
  React.useEffect(() => {
    if (!wrapRef.current) return;
    const ro = new ResizeObserver((entries) => {
      for (const e of entries) setWrapW(e.contentRect.width);
    });
    ro.observe(wrapRef.current);
    return () => ro.disconnect();
  }, []);

  if (!sheet) {
    return (
      <div className="rounded-lg border border-dashed border-border bg-card/40 p-6 text-center text-sm text-muted-foreground">
        {bn ? "প্রথমে কাগজ নির্বাচন করুন" : "Select a paper first"}
      </div>
    );
  }

  const pxPerIn = Math.max(8, Math.min(80, (wrapW - 20) / sheet.w));
  const canvasW = sheet.w * pxPerIn;
  const canvasH = sheet.h * pxPerIn;

  // ── helpers ────────────────────────────────────────────────────────
  const findOrCreateProduct = (
    spec: Omit<ProductDef, "id" | "qtyNeeded" | "meta">,
    qty = 0,
  ): { product: ProductDef; isNew: boolean } => {
    const existing = state.products.find(
      (p) =>
        p.pieceW === spec.pieceW &&
        p.pieceH === spec.pieceH &&
        p.name === spec.name &&
        p.presetId === spec.presetId,
    );
    if (existing) return { product: existing, isNew: false };
    const np: ProductDef = {
      id: `prod-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      qtyNeeded: qty,
      meta: { ...defaultMeta },
      ...spec,
    };
    return { product: np, isNew: true };
  };

  /** Pack as many of this product as fit into the remaining space. */
  const autoFillProduct = (product: ProductDef, isNew: boolean, defaultQty: number) => {
    let working: SheetState = isNew
      ? { products: [...state.products, { ...product, qtyNeeded: defaultQty }], placements: state.placements }
      : state;

    const existingUps = state.placements.filter((p) => p.productId === product.id).length;
    const adds: Placement[] = [];
    let guard = 500;
    while (guard-- > 0) {
      const slot = findFreeSlot(product, working, sheet.w, sheet.h, gripper, 0, 0);
      if (!slot) break;
      const np: Placement = {
        id: `pl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}-${adds.length}`,
        productId: product.id,
        x: slot.x,
        y: slot.y,
        rotation: slot.rotation,
      };
      adds.push(np);
      working = { ...working, placements: [...working.placements, np] };
    }

    if (adds.length === 0) {
      if (existingUps === 0) {
        toast.error(bn ? "এই কাগজে সম্ভব না — সাইজ মিলছে না" : "Doesn't fit on this sheet");
        if (isNew) commit(working); // still register so user sees in list
      } else {
        toast.error(bn ? "আর জায়গা নেই" : "No room left");
      }
      return;
    }

    commit(working);
    setSelectedId(adds[adds.length - 1].id);
    const totalUps = existingUps + adds.length;
    const qty = isNew ? defaultQty : product.qtyNeeded;
    const sheetsTxt = qty > 0 && totalUps > 0
      ? ` → ${Math.ceil(qty / totalUps)} ${bn ? "শিট" : "sheets"}`
      : "";
    toast.success(
      bn
        ? `${adds.length} টা বসেছে (মোট ${totalUps} আপ)${sheetsTxt}`
        : `Placed ${adds.length} (total ${totalUps} ups)${sheetsTxt}`,
    );
  };

  const addFromPreset = (p: Preset) => {
    const { product, isNew } = findOrCreateProduct({
      name: bn ? p.nameBn : p.nameEn,
      pieceW: p.pieceW,
      pieceH: p.pieceH,
      color: p.color || JOB_COLORS[state.products.length % JOB_COLORS.length],
      presetId: p.id,
    }, p.defaultQty);
    autoFillProduct(product, isNew, p.defaultQty);
  };

  const addCustom = () => {
    if (customW <= 0 || customH <= 0) return;
    const name = customName.trim() || (bn ? `কাস্টম ${customW}×${customH}` : `Custom ${customW}×${customH}`);
    const { product, isNew } = findOrCreateProduct({
      name,
      pieceW: customW,
      pieceH: customH,
      color: JOB_COLORS[state.products.length % JOB_COLORS.length],
    }, 0);
    autoFillProduct(product, isNew, 0);
    setCustomName("");
    setCustomOpen(false);
  };

  /** Place exactly one more of an existing product. */
  const placeOneMore = (product: ProductDef) => {
    const slot = findFreeSlot(product, state, sheet.w, sheet.h, gripper, 0, 0);
    if (!slot) {
      toast.error(bn ? "জায়গা নেই" : "No room left");
      return;
    }
    const np: Placement = {
      id: `pl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      productId: product.id,
      x: slot.x,
      y: slot.y,
      rotation: slot.rotation,
    };
    commit({ ...state, placements: [...state.placements, np] });
    setSelectedId(np.id);
  };

  const removeProduct = (productId: string) => {
    commit({
      products: state.products.filter((p) => p.id !== productId),
      placements: state.placements.filter((pl) => pl.productId !== productId),
    });
  };

  const updateProduct = (productId: string, patch: Partial<ProductDef>) => {
    onChange({
      ...state,
      products: state.products.map((p) => (p.id === productId ? { ...p, ...patch } : p)),
    });
  };

  const rotateSelected = () => {
    if (!selectedId) return;
    const pl = state.placements.find((p) => p.id === selectedId);
    if (!pl) return;
    const prod = state.products.find((p) => p.id === pl.productId);
    if (!prod) return;
    const nextRot: Rotation = pl.rotation === 0 ? 90 : 0;
    const sz = placementSize(prod, nextRot, 0);
    let nx = pl.x, ny = pl.y;
    if (nx + sz.w > sheet.w) nx = Math.max(0, sheet.w - sz.w);
    if (ny + sz.h > sheet.h) ny = Math.max(gripper, sheet.h - sz.h);
    nx = snap(nx); ny = snap(ny);
    const cand = { x: nx, y: ny, w: sz.w, h: sz.h };
    const chk = checkPlacement(cand, pl.id, state.placements, state.products, sheet.w, sheet.h, gripper);
    if (!chk.ok) {
      const slot = findFreeSlot(prod, { ...state, placements: state.placements.filter((p) => p.id !== pl.id) }, sheet.w, sheet.h, gripper, 0, nextRot);
      if (!slot) {
        toast.error(bn ? "ঘোরানোর জায়গা নেই" : "No room to rotate");
        return;
      }
      nx = slot.x; ny = slot.y;
    }
    commit({
      ...state,
      placements: state.placements.map((p) =>
        p.id === pl.id ? { ...p, rotation: nextRot, x: nx, y: ny } : p,
      ),
    });
  };

  const duplicateSelected = () => {
    if (!selectedId) return;
    const pl = state.placements.find((p) => p.id === selectedId);
    if (!pl) return;
    const prod = state.products.find((p) => p.id === pl.productId);
    if (!prod) return;
    const slot = findFreeSlot(prod, state, sheet.w, sheet.h, gripper, 0, pl.rotation);
    if (!slot) {
      toast.error(bn ? "কপি করার জায়গা নেই" : "No room to copy");
      return;
    }
    const np: Placement = {
      id: `pl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      productId: prod.id,
      x: slot.x,
      y: slot.y,
      rotation: slot.rotation,
    };
    commit({ ...state, placements: [...state.placements, np] });
    setSelectedId(np.id);
  };

  const deleteSelected = () => {
    if (!selectedId) return;
    commit({ ...state, placements: state.placements.filter((p) => p.id !== selectedId) });
    setSelectedId(null);
  };

  // ── drag handling ──────────────────────────────────────────────────
  const dragRef = React.useRef<DragState | null>(null);
  const [dragPos, setDragPos] = React.useState<{ id: string; x: number; y: number; ok: boolean; snapLines: SnapLine[] } | null>(null);

  const onPiecePointerDown = (e: React.PointerEvent<SVGGElement>, pl: Placement) => {
    e.stopPropagation();
    setSelectedId(pl.id);
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    dragRef.current = {
      placementId: pl.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: pl.x,
      origY: pl.y,
      pxPerIn,
      pointerId: e.pointerId,
    };
    setDragPos({ id: pl.id, x: pl.x, y: pl.y, ok: true, snapLines: [] });
  };

  const onPiecePointerMove = (e: React.PointerEvent<SVGGElement>) => {
    const d = dragRef.current;
    if (!d) return;
    const dxIn = (e.clientX - d.startX) / d.pxPerIn;
    const dyIn = (e.clientY - d.startY) / d.pxPerIn;
    const pl = state.placements.find((p) => p.id === d.placementId);
    if (!pl) return;
    const prod = state.products.find((p) => p.id === pl.productId);
    if (!prod) return;
    const sz = placementSize(prod, pl.rotation, 0);
    let nx = snap(d.origX + dxIn);
    let ny = snap(d.origY + dyIn);
    const ms = magneticSnap({ x: nx, y: ny, w: sz.w, h: sz.h }, pl.id, state.placements, state.products, sheet.w, sheet.h, gripper);
    nx = ms.x; ny = ms.y;
    const cand = { x: nx, y: ny, w: sz.w, h: sz.h };
    const chk = checkPlacement(cand, pl.id, state.placements, state.products, sheet.w, sheet.h, gripper);
    setDragPos({ id: pl.id, x: nx, y: ny, ok: chk.ok, snapLines: chk.ok ? ms.lines : [] });
  };

  const onPiecePointerUp = (e: React.PointerEvent<SVGGElement>) => {
    const d = dragRef.current;
    dragRef.current = null;
    if (!d) return;
    try { (e.currentTarget as Element).releasePointerCapture(d.pointerId); } catch {}
    const dp = dragPos;
    setDragPos(null);
    if (!dp || !dp.ok) return;
    const pl = state.placements.find((p) => p.id === d.placementId);
    if (!pl) return;
    if (pl.x === dp.x && pl.y === dp.y) return;
    commit({
      ...state,
      placements: state.placements.map((p) =>
        p.id === d.placementId ? { ...p, x: dp.x, y: dp.y } : p,
      ),
    });
  };

  // ── keyboard: only Delete, R, Ctrl+Z, Ctrl+Y ───────────────────────
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) redo(); else undo();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "y") {
        e.preventDefault(); redo();
      } else if (e.key === "Delete" || e.key === "Backspace") {
        if (selectedId) { e.preventDefault(); deleteSelected(); }
      } else if (e.key.toLowerCase() === "r" && !e.metaKey && !e.ctrlKey) {
        if (selectedId) { e.preventDefault(); rotateSelected(); }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, selectedId, undo, redo]);

  // ── derived ────────────────────────────────────────────────────────
  const upsBy = new Map<string, number>();
  for (const p of state.placements) upsBy.set(p.productId, (upsBy.get(p.productId) ?? 0) + 1);

  const usedArea = state.placements.reduce((acc, pl) => {
    const prod = state.products.find((d) => d.id === pl.productId);
    if (!prod) return acc;
    const sz = placementSize(prod, pl.rotation, 0);
    return acc + sz.w * sz.h;
  }, 0);
  const utilPct = sheet.w * sheet.h > 0 ? Math.round((usedArea / (sheet.w * sheet.h)) * 100) : 0;

  const selectedPl = selectedId ? state.placements.find((p) => p.id === selectedId) : null;
  const canUndo = historyRef.current.past.length > 0;
  const canRedo = historyRef.current.future.length > 0;

  const tbBtn = "inline-flex items-center gap-1 h-8 px-2.5 rounded text-xs font-medium transition disabled:opacity-40 disabled:cursor-not-allowed";

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[200px_minmax(0,1fr)_300px] gap-3">
      {/* ── LEFT: product library ─────────────────────────────────── */}
      <aside className="space-y-2 lg:max-h-[700px] lg:overflow-y-auto">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-[11px] text-muted-foreground uppercase tracking-wider">
            {bn ? "পণ্য বাছুন" : "Library"}
          </h2>
          <button
            type="button"
            onClick={() => { setEditingPreset(null); setPresetDialogOpen(true); }}
            title={bn ? "নতুন প্রিসেট" : "New preset"}
            className="text-muted-foreground hover:text-primary"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-1 gap-1.5">
          {presets.map((p) => (
            <div
              key={p.id}
              className="group relative flex items-center gap-1.5 rounded-md border border-border bg-surface p-1.5 hover:border-primary hover:bg-primary/5 transition"
              style={{ borderLeftColor: p.color, borderLeftWidth: 3 }}
            >
              <button
                type="button"
                onClick={() => addFromPreset(p)}
                className="flex flex-1 items-center gap-1.5 text-left min-w-0"
                title={bn ? "অটো-ফিল" : "Auto-fill sheet"}
              >
                <span className="text-lg shrink-0">{p.emoji}</span>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold truncate leading-tight">
                    {(bn ? p.nameBn : p.nameEn).trim()}
                  </div>
                  <div className="text-[9px] text-muted-foreground font-mono">
                    {p.pieceW}×{p.pieceH}″
                  </div>
                </div>
                <Plus className="h-3 w-3 text-muted-foreground group-hover:text-primary shrink-0" />
              </button>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); setEditingPreset(p); setPresetDialogOpen(true); }}
                title={bn ? "সম্পাদনা" : "Edit"}
                className="absolute top-0.5 right-0.5 h-4 w-4 grid place-items-center rounded text-muted-foreground/60 hover:text-primary opacity-0 group-hover:opacity-100 transition"
              >
                <Pencil className="h-2.5 w-2.5" />
              </button>
            </div>
          ))}

          {!customOpen ? (
            <button
              type="button"
              onClick={() => setCustomOpen(true)}
              className="rounded-md border border-dashed border-border bg-surface p-1.5 text-[11px] font-medium text-muted-foreground hover:border-primary hover:text-primary transition flex items-center justify-center gap-1"
            >
              <Plus className="h-3 w-3" />
              {bn ? "কাস্টম" : "Custom"}
            </button>
          ) : (
            <div className="rounded-md border border-dashed border-primary/50 bg-primary/5 p-1.5 space-y-1.5">
              <input
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder={bn ? "নাম" : "Name"}
                className="w-full rounded border border-border bg-background px-1.5 py-0.5 text-[11px]"
              />
              <div className="grid grid-cols-2 gap-1">
                <NumField step="0.125" value={customW} onChange={setCustomW}
                  className="w-full rounded border border-border bg-background px-1.5 py-0.5 text-[11px] font-mono" />
                <NumField step="0.125" value={customH} onChange={setCustomH}
                  className="w-full rounded border border-border bg-background px-1.5 py-0.5 text-[11px] font-mono" />
              </div>
              <div className="flex gap-1">
                <button onClick={addCustom} className="flex-1 rounded bg-primary text-primary-foreground px-1.5 py-0.5 text-[11px] font-semibold">
                  {bn ? "যোগ" : "Add"}
                </button>
                <button onClick={() => setCustomOpen(false)} className="rounded border border-border px-1.5 py-0.5 text-[11px]">
                  {bn ? "বাতিল" : "Cancel"}
                </button>
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* ── CENTER: sheet canvas ──────────────────────────────────── */}
      <section className="space-y-2 min-w-0">
        {/* simple toolbar — 5 buttons with labels */}
        <div className="flex items-center gap-1 flex-wrap rounded-md border border-border bg-surface/40 px-2 py-1.5">
          <button
            type="button"
            onClick={undo}
            disabled={!canUndo}
            className={cn(tbBtn, "text-muted-foreground hover:text-foreground hover:bg-muted")}
            title="Ctrl+Z"
          >
            <Undo2 className="h-3.5 w-3.5" />
            <span>{bn ? "আনডু" : "Undo"}</span>
          </button>
          <button
            type="button"
            onClick={redo}
            disabled={!canRedo}
            className={cn(tbBtn, "text-muted-foreground hover:text-foreground hover:bg-muted")}
            title="Ctrl+Shift+Z"
          >
            <Redo2 className="h-3.5 w-3.5" />
            <span>{bn ? "রিডু" : "Redo"}</span>
          </button>

          <div className="h-5 w-px bg-border mx-1" />

          <button
            type="button"
            onClick={rotateSelected}
            disabled={!selectedPl}
            className={cn(tbBtn, "text-muted-foreground hover:text-primary hover:bg-primary/10")}
            title="R"
          >
            <RotateCw className="h-3.5 w-3.5" />
            <span>{bn ? "ঘোরাও" : "Rotate"}</span>
          </button>
          <button
            type="button"
            onClick={duplicateSelected}
            disabled={!selectedPl}
            className={cn(tbBtn, "text-muted-foreground hover:text-primary hover:bg-primary/10")}
            title={bn ? "কপি" : "Copy"}
          >
            <Copy className="h-3.5 w-3.5" />
            <span>{bn ? "কপি" : "Copy"}</span>
          </button>
          <button
            type="button"
            onClick={deleteSelected}
            disabled={!selectedPl}
            className={cn(tbBtn, "text-muted-foreground hover:text-destructive hover:bg-destructive/10")}
            title="Del"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>{bn ? "মুছুন" : "Delete"}</span>
          </button>

          <div className="ml-auto text-[11px] text-muted-foreground font-mono">
            {sheet.w}×{sheet.h}″ · {state.placements.length} {bn ? "পিস" : "pcs"} · {utilPct}%
          </div>
        </div>

        {/* canvas */}
        <div ref={wrapRef} className="rounded-lg border border-border bg-card/40 p-2 overflow-auto max-h-[70vh]">
          <svg
            width={canvasW}
            height={canvasH}
            viewBox={`0 0 ${canvasW} ${canvasH}`}
            className="block bg-white touch-none select-none"
            style={{ touchAction: "none" }}
            onPointerDown={(e) => {
              // empty click → just deselect, no marquee
              const target = e.target as Element;
              if (target.tagName === "svg" || (target.tagName === "rect" && (target as SVGRectElement).getAttribute("fill") === "#ffffff")) {
                setSelectedId(null);
              }
            }}
          >
            {/* sheet */}
            <rect x={0} y={0} width={canvasW} height={canvasH} fill="#ffffff" stroke="#94a3b8" strokeWidth={1} />

            {/* gripper zone */}
            {gripper > 0 && (
              <g pointerEvents="none">
                <rect x={0} y={0} width={canvasW} height={gripper * pxPerIn}
                  fill="url(#stripes)" opacity={0.5} />
                <line x1={0} y1={gripper * pxPerIn} x2={canvasW} y2={gripper * pxPerIn}
                  stroke="#f97316" strokeWidth={1} strokeDasharray="4 3" />
                <text x={6} y={Math.min(gripper * pxPerIn - 4, 12)} fontSize={10} fill="#9a3412">
                  {bn ? "গ্রিপার" : "Gripper"}
                </text>
              </g>
            )}

            <defs>
              <pattern id="stripes" patternUnits="userSpaceOnUse" width={8} height={8} patternTransform="rotate(45)">
                <line x1={0} y1={0} x2={0} y2={8} stroke="#fb923c" strokeWidth={3} />
              </pattern>
            </defs>

            {/* placements */}
            {state.placements.map((pl) => {
              const prod = state.products.find((p) => p.id === pl.productId);
              if (!prod) return null;
              const sz = placementSize(prod, pl.rotation, 0);
              const isSelected = selectedId === pl.id;
              const isDragging = dragPos?.id === pl.id;
              const showX = isDragging ? dragPos!.x : pl.x;
              const showY = isDragging ? dragPos!.y : pl.y;
              const invalid = isDragging && !dragPos!.ok;
              const strokeColor = invalid ? "#ef4444" : isSelected ? "#1e40af" : "#1f2937";
              return (
                <g
                  key={pl.id}
                  onPointerDown={(e) => onPiecePointerDown(e, pl)}
                  onPointerMove={onPiecePointerMove}
                  onPointerUp={onPiecePointerUp}
                  onPointerCancel={onPiecePointerUp}
                  style={{ cursor: isDragging ? "grabbing" : "grab" }}
                >
                  <rect
                    x={showX * pxPerIn}
                    y={showY * pxPerIn}
                    width={sz.w * pxPerIn}
                    height={sz.h * pxPerIn}
                    fill={prod.color}
                    fillOpacity={invalid ? 0.3 : 0.6}
                    stroke={strokeColor}
                    strokeWidth={isSelected || invalid ? 2 : 1}
                  />
                  {sz.w * pxPerIn > 30 && sz.h * pxPerIn > 18 && (
                    <text
                      x={(showX + sz.w / 2) * pxPerIn}
                      y={(showY + sz.h / 2) * pxPerIn + 3}
                      fontSize={Math.min(11, sz.w * pxPerIn / 6)}
                      textAnchor="middle"
                      fill="#fff"
                      fontWeight={600}
                      pointerEvents="none"
                    >
                      {prod.name.slice(0, 10)}
                    </text>
                  )}
                </g>
              );
            })}

            {/* snap lines while dragging */}
            {dragPos && dragPos.snapLines.map((sl, i) => (
              sl.orientation === "v" ? (
                <line key={`sl${i}`} x1={sl.pos * pxPerIn} y1={sl.from * pxPerIn} x2={sl.pos * pxPerIn} y2={sl.to * pxPerIn}
                  stroke="#06b6d4" strokeWidth={1} strokeDasharray="3 3" pointerEvents="none" />
              ) : (
                <line key={`sl${i}`} x1={sl.from * pxPerIn} y1={sl.pos * pxPerIn} x2={sl.to * pxPerIn} y2={sl.pos * pxPerIn}
                  stroke="#06b6d4" strokeWidth={1} strokeDasharray="3 3" pointerEvents="none" />
              )
            ))}
          </svg>

          {state.products.length === 0 && (
            <div className="mt-2 text-center text-xs text-muted-foreground">
              <Move className="h-4 w-4 inline mr-1" />
              {bn ? "বাঁ দিক থেকে পণ্যে ক্লিক করুন — অটোমেটিক বসে যাবে" : "Click a product on the left — it will auto-fill the sheet"}
            </div>
          )}
        </div>
      </section>

      {/* ── RIGHT: jobs list ──────────────────────────────────────── */}
      <aside className="space-y-2 lg:max-h-[700px] lg:overflow-y-auto">
        <h2 className="font-semibold text-[11px] text-muted-foreground uppercase tracking-wider">
          {bn ? "জব তালিকা" : "Jobs"}
        </h2>
        {state.products.length === 0 ? (
          <div className="rounded-md border border-dashed border-border bg-surface/40 p-3 text-center text-[11px] text-muted-foreground">
            {bn ? "এখনো কোনো পণ্য যোগ হয়নি" : "No products yet"}
          </div>
        ) : (
          <ul className="space-y-1.5">
            {state.products.map((p) => {
              const ups = upsBy.get(p.id) ?? 0;
              const sheetsForP = ups > 0 && p.qtyNeeded > 0 ? Math.ceil(p.qtyNeeded / ups) : 0;
              return (
                <li
                  key={p.id}
                  className="rounded-md border border-border bg-background px-2 py-1.5 space-y-1.5"
                  style={{ borderLeft: `4px solid ${p.color}` }}
                >
                  <div className="flex items-center gap-1.5">
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold truncate leading-tight">{p.name}</div>
                      <div className="text-[9px] text-muted-foreground font-mono">
                        {p.pieceW}×{p.pieceH}″ · {ups} {bn ? "আপ" : "ups"}
                        {sheetsForP > 0 && <> · {sheetsForP} {bn ? "শিট" : "sheets"}</>}
                      </div>
                    </div>
                    <button
                      onClick={() => placeOneMore(p)}
                      className="grid h-5 w-5 place-items-center rounded text-muted-foreground hover:text-primary hover:bg-primary/10"
                      title={bn ? "আরেকটা বসাও" : "Place one more"}
                    ><Plus className="h-3 w-3" /></button>
                    <button
                      onClick={() => removeProduct(p.id)}
                      className="grid h-5 w-5 place-items-center rounded text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                      title={bn ? "মুছুন" : "Remove"}
                    ><X className="h-3 w-3" /></button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <label className="text-[10px] text-muted-foreground shrink-0">
                      {bn ? "দরকার" : "Qty"}
                    </label>
                    <NumField
                      value={p.qtyNeeded}
                      onChange={(v) => updateProduct(p.id, { qtyNeeded: Math.max(0, v || 0) })}
                      className="flex-1 h-6 rounded border border-border bg-surface px-1.5 text-xs font-mono"
                    />
                    <PerProductColorPicker
                      meta={p.meta}
                      onChange={(m) => updateProduct(p.id, { meta: m })}
                      bn={bn}
                    />
                  </div>

                  <FinishingPicker
                    value={p.finishings ?? []}
                    onChange={(next) => updateProduct(p.id, { finishings: next })}
                    bn={bn}
                    compact
                  />
                </li>
              );
            })}
          </ul>
        )}
      </aside>

      <EditPresetDialog
        open={presetDialogOpen}
        onOpenChange={setPresetDialogOpen}
        preset={editingPreset}
        onSave={upsertPreset}
        onDelete={editingPreset ? removePreset : undefined}
        bn={bn}
      />
    </div>
  );
}
