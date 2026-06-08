// Manual Sheet Editor — Phase 1.
// User places product pieces on a master sheet by clicking presets in the
// library; pieces can be dragged, rotated 90°, duplicated, deleted. Live
// overlap/bounds feedback. Per-product qty drives sheets-needed for cost.

import * as React from "react";
import {
  Plus, X, RotateCw, Copy, Trash2, Undo2, Redo2, Move, Pencil, Lock, Unlock,
  ArrowUpRight, Eye, EyeOff, Scissors, Ruler, Lightbulb, AlertTriangle,
  FileDown, Sparkles, HelpCircle,
} from "lucide-react";
import { JOB_COLORS } from "@/lib/combo";
import { usePresets, type Preset } from "@/lib/tray/storage";
import { EditPresetDialog } from "@/components/tray/EditPresetDialog";
import PerProductColorPicker, { type PerProductMeta } from "@/components/tray/PerProductColorPicker";
import FinishingPicker from "@/components/job/FinishingPicker";
import NumField from "@/components/ui/NumField";
import { cn } from "@/lib/utils";
import {
  emptySheetState,
  placementSize,
  type Placement,
  type ProductDef,
  type SheetState,
  type Rotation,
  type SheetTemplate,
} from "@/lib/sheet-editor/types";
import {
  checkPlacement,
  findFreeSlot,
  rectOf,
  snap,
  SNAP_IN,
} from "@/lib/sheet-editor/geometry";
import { buildFitHints, type FitHint } from "@/lib/sheet-editor/emptySpace";
import { analyzeCutting } from "@/lib/sheet-editor/cuttingAnalyzer";
import { magneticSnap, type SnapLine } from "@/lib/sheet-editor/snapping";
import { exportCutPlanPdf } from "@/lib/sheet-editor/pdfExport";
import {
  suggestArrangement,
  utilizationOf,
  currentSheetsNeeded,
  type ArrangeSuggestion,
} from "@/lib/sheet-editor/autoArrange";
import EmptySpaceHints from "./EmptySpaceHints";
import CuttingOverlay from "./CuttingOverlay";
import MeasurementOverlay from "./MeasurementOverlay";
import QuickActionsBar from "./QuickActionsBar";
import ZoomControls from "./ZoomControls";
import TemplateMenu from "./TemplateMenu";
import SuggestionPreview from "./SuggestionPreview";
import ShortcutHelp from "./ShortcutHelp";

const defaultMeta: PerProductMeta = { colors: "4/4", sides: "both" };
const BLEED = 0.125;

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
  const { presets, upsert: upsertPreset, remove: removePreset, reset: resetPresets } = usePresets();

  // ── undo / redo history ───────────────────────────────────────────
  const historyRef = React.useRef<{ past: SheetState[]; future: SheetState[] }>({ past: [], future: [] });
  const stateRef = React.useRef<SheetState>(state);
  React.useEffect(() => { stateRef.current = state; }, [state]);

  const commit = React.useCallback((next: SheetState) => {
    historyRef.current.past.push(stateRef.current);
    if (historyRef.current.past.length > 100) historyRef.current.past.shift();
    historyRef.current.future = [];
    onChange(next);
  }, [onChange]);

  const undo = React.useCallback(() => {
    const h = historyRef.current;
    const prev = h.past.pop();
    if (!prev) return;
    h.future.push(stateRef.current);
    onChange(prev);
  }, [onChange]);

  const redo = React.useCallback(() => {
    const h = historyRef.current;
    const next = h.future.pop();
    if (!next) return;
    h.past.push(stateRef.current);
    onChange(next);
  }, [onChange]);

  // ── selection (multi) ─────────────────────────────────────────────
  const [selectedIds, setSelectedIdsState] = React.useState<string[]>([]);
  const selectedId = selectedIds[0] ?? null;
  const setSelectedId = React.useCallback((id: string | null) => {
    setSelectedIdsState(id ? [id] : []);
  }, []);
  const toggleSelected = React.useCallback((id: string, additive: boolean) => {
    setSelectedIdsState((prev) => {
      if (!additive) return [id];
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      return [...prev, id];
    });
  }, []);

  // ── layer toggles (persisted) ─────────────────────────────────────
  type Layers = { hints: boolean; cuts: boolean; meas: boolean };
  const [layers, setLayers] = React.useState<Layers>(() => {
    try {
      const raw = localStorage.getItem("sheetEditor.layers");
      if (raw) return { hints: true, cuts: true, meas: true, ...JSON.parse(raw) };
    } catch {}
    return { hints: true, cuts: true, meas: true };
  });
  React.useEffect(() => {
    try { localStorage.setItem("sheetEditor.layers", JSON.stringify(layers)); } catch {}
  }, [layers]);
  const toggleLayer = (k: keyof Layers) => setLayers((p) => ({ ...p, [k]: !p[k] }));


  // ── preset dialog ─────────────────────────────────────────────────
  const [editingPreset, setEditingPreset] = React.useState<Preset | null>(null);
  const [presetDialogOpen, setPresetDialogOpen] = React.useState(false);

  // ── custom one-off ────────────────────────────────────────────────
  const [customOpen, setCustomOpen] = React.useState(false);
  const [customW, setCustomW] = React.useState(3.5);
  const [customH, setCustomH] = React.useState(2);
  const [customName, setCustomName] = React.useState("");

  // ── canvas sizing ─────────────────────────────────────────────────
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

  // ── zoom (px-per-inch multiplier) + marquee ──────────────────────
  const [zoom, setZoom] = React.useState(1);
  const [marquee, setMarquee] = React.useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null);
  const marqueeRef = React.useRef<{ x0: number; y0: number; pointerId: number; additive: boolean } | null>(null);

  // ── phase 4: suggestion + help modal state ───────────────────────
  const [suggestion, setSuggestion] = React.useState<ArrangeSuggestion | null>(null);
  const [suggestOpen, setSuggestOpen] = React.useState(false);
  const [helpOpen, setHelpOpen] = React.useState(false);


  if (!sheet) {
    return (
      <div className="rounded-lg border border-dashed border-border bg-card/40 p-6 text-center text-sm text-muted-foreground">
        {bn ? "প্রথমে কাগজ নির্বাচন করুন" : "Select a paper first"}
      </div>
    );
  }

  const basePxPerIn = Math.max(8, Math.min(80, (wrapW - 20) / sheet.w));
  const pxPerIn = basePxPerIn * zoom;
  const canvasW = sheet.w * pxPerIn;
  const canvasH = sheet.h * pxPerIn;

  // ── helpers ───────────────────────────────────────────────────────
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

  const addFromPreset = (p: Preset) => {
    const { product, isNew } = findOrCreateProduct({
      name: bn ? p.nameBn : p.nameEn,
      pieceW: p.pieceW,
      pieceH: p.pieceH,
      color: p.color || JOB_COLORS[state.products.length % JOB_COLORS.length],
      presetId: p.id,
    }, p.defaultQty);
    placeNewPiece(product, isNew, p.defaultQty);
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
    placeNewPiece(product, isNew, 0);
    setCustomName("");
    setCustomOpen(false);
  };

  const placeNewPiece = (product: ProductDef, isNew: boolean, defaultQty: number) => {
    const baseState: SheetState = isNew
      ? { products: [...state.products, { ...product, qtyNeeded: defaultQty }], placements: state.placements }
      : state;
    const slot = findFreeSlot(product, baseState, sheet.w, sheet.h, gripper, BLEED, 0);
    if (!slot) {
      // No room — still register product so user can manage qty
      if (isNew) commit(baseState);
      return;
    }
    const newPl: Placement = {
      id: `pl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      productId: product.id,
      x: slot.x,
      y: slot.y,
      rotation: slot.rotation,
    };
    commit({
      products: baseState.products,
      placements: [...baseState.placements, newPl],
    });
    setSelectedId(newPl.id);
  };

  const removePlacement = (id: string) => {
    commit({ ...state, placements: state.placements.filter((p) => p.id !== id) });
    if (selectedId === id) setSelectedId(null);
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
    // try same anchor; if invalid, keep current x/y clamped
    let nx = pl.x, ny = pl.y;
    if (nx + sz.w > sheet.w) nx = Math.max(0, sheet.w - sz.w);
    if (ny + sz.h > sheet.h) ny = Math.max(gripper, sheet.h - sz.h);
    nx = snap(nx); ny = snap(ny);
    const candidate = { x: nx, y: ny, w: sz.w, h: sz.h };
    const chk = checkPlacement(candidate, pl.id, state.placements, state.products, sheet.w, sheet.h, gripper);
    if (!chk.ok) {
      // fallback: try find a free slot for this rotation
      const slot = findFreeSlot(prod, { ...state, placements: state.placements.filter((p) => p.id !== pl.id) }, sheet.w, sheet.h, gripper, 0, nextRot);
      if (!slot) return;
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
    if (!slot) return;
    const newPl: Placement = {
      id: `pl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      productId: prod.id,
      x: slot.x,
      y: slot.y,
      rotation: slot.rotation,
    };
    commit({ ...state, placements: [...state.placements, newPl] });
    setSelectedId(newPl.id);
  };

  // ── drag handling ─────────────────────────────────────────────────
  const dragRef = React.useRef<DragState | null>(null);
  const [dragPos, setDragPos] = React.useState<{ id: string; x: number; y: number; ok: boolean; snapLines: SnapLine[] } | null>(null);

  const onPiecePointerDown = (e: React.PointerEvent<SVGGElement>, pl: Placement) => {
    e.stopPropagation();
    const additive = e.shiftKey || e.metaKey || e.ctrlKey;
    if (additive) {
      toggleSelected(pl.id, true);
      return; // skip drag when additively selecting
    }
    if (!selectedIds.includes(pl.id)) setSelectedId(pl.id);
    if (pl.locked) return; // locked pieces can be selected but not dragged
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
    // magnetic snap to neighbor edges
    const ms = magneticSnap({ x: nx, y: ny, w: sz.w, h: sz.h }, pl.id, state.placements, state.products, sheet.w, sheet.h, gripper);
    nx = ms.x; ny = ms.y;
    const candidate = { x: nx, y: ny, w: sz.w, h: sz.h };
    const chk = checkPlacement(candidate, pl.id, state.placements, state.products, sheet.w, sheet.h, gripper);
    setDragPos({ id: pl.id, x: nx, y: ny, ok: chk.ok, snapLines: chk.ok ? ms.lines : [] });
  };

  const onPiecePointerUp = (e: React.PointerEvent<SVGGElement>) => {
    const d = dragRef.current;
    dragRef.current = null;
    if (!d) return;
    try { (e.currentTarget as Element).releasePointerCapture(d.pointerId); } catch {}
    const dp = dragPos;
    setDragPos(null);
    if (!dp) return;
    if (!dp.ok) return; // snap back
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


  // keyboard shortcuts
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "INPUT" || (e.target as HTMLElement)?.tagName === "TEXTAREA") return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) redo(); else undo();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "y") {
        e.preventDefault(); redo();
      } else if (e.key === "Delete" || e.key === "Backspace") {
        if (selectedIds.length > 0) {
          e.preventDefault();
          const toRemove = new Set(selectedIds);
          commit({ ...state, placements: state.placements.filter((p) => !toRemove.has(p.id)) });
          setSelectedIdsState([]);
        }
      } else if (e.key.toLowerCase() === "r") {
        if (selectedId) { e.preventDefault(); rotateSelected(); }
      } else if (e.key.toLowerCase() === "d" && !(e.metaKey || e.ctrlKey)) {
        if (selectedId) { e.preventDefault(); duplicateSelected(); }
      } else if (e.key.toLowerCase() === "l" && !(e.metaKey || e.ctrlKey)) {
        if (selectedIds.length > 0) {
          e.preventDefault();
          const sel = new Set(selectedIds);
          const allLocked = state.placements.filter((p) => sel.has(p.id)).every((p) => p.locked);
          commit({
            ...state,
            placements: state.placements.map((p) => sel.has(p.id) ? { ...p, locked: !allLocked } : p),
          });
        }
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "a") {
        e.preventDefault();
        setSelectedIdsState(state.placements.map((p) => p.id));
      } else if (e.key === "Escape") {
        if (suggestOpen || helpOpen) return; // modal handles its own
        e.preventDefault();
        setSelectedIdsState([]);
      } else if (e.key === "?" || (e.shiftKey && e.key === "/")) {
        e.preventDefault();
        setHelpOpen((v) => !v);
      } else if (selectedId && ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) {
        e.preventDefault();
        const step = e.shiftKey ? SNAP_IN * 4 : SNAP_IN;
        const pl = state.placements.find((p) => p.id === selectedId);
        if (!pl) return;
        const prod = state.products.find((p) => p.id === pl.productId);
        if (!prod) return;
        const sz = placementSize(prod, pl.rotation, 0);
        let nx = pl.x, ny = pl.y;
        if (e.key === "ArrowLeft") nx -= step;
        if (e.key === "ArrowRight") nx += step;
        if (e.key === "ArrowUp") ny -= step;
        if (e.key === "ArrowDown") ny += step;
        nx = snap(nx); ny = snap(ny);
        const candidate = { x: nx, y: ny, w: sz.w, h: sz.h };
        const chk = checkPlacement(candidate, pl.id, state.placements, state.products, sheet.w, sheet.h, gripper);
        if (!chk.ok) return;
        commit({
          ...state,
          placements: state.placements.map((p) => p.id === pl.id ? { ...p, x: nx, y: ny } : p),
        });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, selectedId, selectedIds, undo, redo, suggestOpen, helpOpen]);

  // ── derived: ups per product ──────────────────────────────────────
  const upsBy = new Map<string, number>();
  for (const p of state.placements) upsBy.set(p.productId, (upsBy.get(p.productId) ?? 0) + 1);

  const usedArea = state.placements.reduce((acc, pl) => {
    const prod = state.products.find((d) => d.id === pl.productId);
    if (!prod) return acc;
    const sz = placementSize(prod, pl.rotation, 0);
    return acc + sz.w * sz.h;
  }, 0);
  const utilPct = sheet.w * sheet.h > 0 ? Math.round((usedArea / (sheet.w * sheet.h)) * 100) : 0;

  // ── phase 2 derived: fit hints, cuts, measurements ───────────────
  const fitHints = React.useMemo<FitHint[]>(
    () => (layers.hints ? buildFitHints(state, sheet.w, sheet.h, gripper, 6) : []),
    [state, sheet.w, sheet.h, gripper, layers.hints],
  );
  const cuttingResult = React.useMemo(
    () => analyzeCutting(state.placements, state.products, sheet.w, sheet.h, gripper),
    [state.placements, state.products, sheet.w, sheet.h, gripper],
  );
  const cutsToShow = layers.cuts ? cuttingResult.cuts : [];
  const obstacleSet = React.useMemo<Set<string>>(
    () => new Set(cuttingResult.obstacles),
    [cuttingResult],
  );

  // ── render ────────────────────────────────────────────────────────
  const selectedPl = selectedId ? state.placements.find((p) => p.id === selectedId) : null;
  const selectedRect = selectedPl ? rectOf(selectedPl, state.products, 0) : null;
  const otherRects = React.useMemo(
    () => state.placements
      .filter((p) => p.id !== selectedId)
      .map((p) => rectOf(p, state.products, 0))
      .filter((r): r is NonNullable<typeof r> => !!r),
    [state.placements, state.products, selectedId],
  );

  // ── quick action handlers ────────────────────────────────────────
  const fillRowFromSelected = () => {
    if (!selectedPl) return;
    const prod = state.products.find((p) => p.id === selectedPl.productId);
    if (!prod) return;
    const sz = placementSize(prod, selectedPl.rotation, 0);
    // detect gap from nearest right neighbor in same row, fallback 0
    const sameRow = state.placements
      .filter((p) => p.id !== selectedPl.id)
      .map((p) => ({ p, r: rectOf(p, state.products, 0)! }))
      .filter(({ r }) => r && r.y < selectedPl.y + sz.h - 1e-4 && r.y + r.h > selectedPl.y + 1e-4)
      .filter(({ r }) => r.x >= selectedPl.x + sz.w - 1e-4)
      .sort((a, b) => a.r.x - b.r.x);
    const gap = sameRow.length ? Math.max(0, sameRow[0].r.x - (selectedPl.x + sz.w)) : 0;
    const step = sz.w + gap;
    let curX = selectedPl.x + step;
    const adds: Placement[] = [];
    let guard = 200;
    while (curX + sz.w <= sheet.w + 1e-4 && guard-- > 0) {
      const cand = { x: snap(curX), y: selectedPl.y, w: sz.w, h: sz.h };
      const chk = checkPlacement(cand, null, [...state.placements, ...adds], state.products, sheet.w, sheet.h, gripper);
      if (!chk.ok) break;
      adds.push({
        id: `pl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}-${adds.length}`,
        productId: prod.id, x: cand.x, y: cand.y, rotation: selectedPl.rotation,
      });
      curX += step;
    }
    if (adds.length) commit({ ...state, placements: [...state.placements, ...adds] });
  };

  const fillColFromSelected = () => {
    if (!selectedPl) return;
    const prod = state.products.find((p) => p.id === selectedPl.productId);
    if (!prod) return;
    const sz = placementSize(prod, selectedPl.rotation, 0);
    const sameCol = state.placements
      .filter((p) => p.id !== selectedPl.id)
      .map((p) => ({ p, r: rectOf(p, state.products, 0)! }))
      .filter(({ r }) => r && r.x < selectedPl.x + sz.w - 1e-4 && r.x + r.w > selectedPl.x + 1e-4)
      .filter(({ r }) => r.y >= selectedPl.y + sz.h - 1e-4)
      .sort((a, b) => a.r.y - b.r.y);
    const gap = sameCol.length ? Math.max(0, sameCol[0].r.y - (selectedPl.y + sz.h)) : 0;
    const step = sz.h + gap;
    let curY = selectedPl.y + step;
    const adds: Placement[] = [];
    let guard = 200;
    while (curY + sz.h <= sheet.h + 1e-4 && guard-- > 0) {
      const cand = { x: selectedPl.x, y: snap(curY), w: sz.w, h: sz.h };
      const chk = checkPlacement(cand, null, [...state.placements, ...adds], state.products, sheet.w, sheet.h, gripper);
      if (!chk.ok) break;
      adds.push({
        id: `pl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}-${adds.length}`,
        productId: prod.id, x: cand.x, y: cand.y, rotation: selectedPl.rotation,
      });
      curY += step;
    }
    if (adds.length) commit({ ...state, placements: [...state.placements, ...adds] });
  };

  const mirrorSelected = () => {
    if (!selectedPl) return;
    const prod = state.products.find((p) => p.id === selectedPl.productId);
    if (!prod) return;
    const sz = placementSize(prod, selectedPl.rotation, 0);
    const nx = snap(sheet.w - selectedPl.x - sz.w);
    const cand = { x: nx, y: selectedPl.y, w: sz.w, h: sz.h };
    const chk = checkPlacement(cand, null, state.placements, state.products, sheet.w, sheet.h, gripper);
    if (!chk.ok) return;
    const newPl: Placement = {
      id: `pl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      productId: prod.id, x: cand.x, y: cand.y, rotation: selectedPl.rotation,
    };
    commit({ ...state, placements: [...state.placements, newPl] });
  };

  const distributeSelected = () => {
    if (selectedIds.length < 3) return;
    const items = selectedIds
      .map((id) => state.placements.find((p) => p.id === id))
      .filter((p): p is Placement => !!p);
    if (items.length < 3) return;
    // distribute horizontally by x; keep ends fixed, equalize gaps
    items.sort((a, b) => a.x - b.x);
    const sizes = items.map((p) => {
      const prod = state.products.find((d) => d.id === p.productId)!;
      return placementSize(prod, p.rotation, 0);
    });
    const first = items[0], last = items[items.length - 1];
    const lastSz = sizes[sizes.length - 1];
    const totalW = sizes.reduce((acc, s) => acc + s.w, 0);
    const span = (last.x + lastSz.w) - first.x;
    const gap = (span - totalW) / (items.length - 1);
    if (gap < 0) return;
    let cur = first.x;
    const map = new Map<string, number>();
    items.forEach((p, i) => { map.set(p.id, snap(cur)); cur += sizes[i].w + gap; });
    commit({
      ...state,
      placements: state.placements.map((p) => map.has(p.id) ? { ...p, x: map.get(p.id)! } : p),
    });
  };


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
            title={bn ? "নতুন পণ্য" : "New preset"}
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
                title={bn ? "একটি বসান" : "Place one"}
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
        {/* toolbar */}
        <div className="flex items-center gap-1 flex-wrap rounded-md border border-border bg-surface/40 px-2 py-1.5">
          <button
            onClick={undo}
            disabled={historyRef.current.past.length === 0}
            className="grid h-7 w-7 place-items-center rounded text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-40 transition"
            title={bn ? "আনডু (Ctrl+Z)" : "Undo (Ctrl+Z)"}
          ><Undo2 className="h-3.5 w-3.5" /></button>
          <button
            onClick={redo}
            disabled={historyRef.current.future.length === 0}
            className="grid h-7 w-7 place-items-center rounded text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-40 transition"
            title={bn ? "রিডু (Ctrl+Shift+Z)" : "Redo (Ctrl+Shift+Z)"}
          ><Redo2 className="h-3.5 w-3.5" /></button>
          <div className="h-5 w-px bg-border mx-1" />
          <button
            onClick={rotateSelected}
            disabled={!selectedPl}
            className="grid h-7 w-7 place-items-center rounded text-muted-foreground hover:text-primary hover:bg-primary/10 disabled:opacity-40 transition"
            title={bn ? "ঘোরান (R)" : "Rotate (R)"}
          ><RotateCw className="h-3.5 w-3.5" /></button>
          <button
            onClick={duplicateSelected}
            disabled={!selectedPl}
            className="grid h-7 w-7 place-items-center rounded text-muted-foreground hover:text-primary hover:bg-primary/10 disabled:opacity-40 transition"
            title={bn ? "অনুলিপি (D)" : "Duplicate (D)"}
          ><Copy className="h-3.5 w-3.5" /></button>
          <button
            onClick={() => {
              if (selectedIds.length === 0) return;
              const toRemove = new Set(selectedIds);
              const lockedSel = state.placements.filter((p) => toRemove.has(p.id) && p.locked);
              if (lockedSel.length > 0 && !window.confirm(bn ? "লকড পিসও মুছব?" : "Delete locked pieces too?")) return;
              commit({ ...state, placements: state.placements.filter((p) => !toRemove.has(p.id)) });
              setSelectedIdsState([]);
            }}
            disabled={!selectedPl}
            className="grid h-7 w-7 place-items-center rounded text-muted-foreground hover:text-destructive hover:bg-destructive/10 disabled:opacity-40 transition"
            title={bn ? "মুছুন (Del)" : "Delete (Del)"}
          ><Trash2 className="h-3.5 w-3.5" /></button>
          {/* lock toggle */}
          <button
            onClick={() => {
              if (selectedIds.length === 0) return;
              const sel = new Set(selectedIds);
              const allLocked = state.placements.filter((p) => sel.has(p.id)).every((p) => p.locked);
              commit({
                ...state,
                placements: state.placements.map((p) => sel.has(p.id) ? { ...p, locked: !allLocked } : p),
              });
            }}
            disabled={!selectedPl}
            className={cn(
              "grid h-7 w-7 place-items-center rounded disabled:opacity-40 transition",
              selectedPl?.locked ? "text-amber-600 bg-amber-50" : "text-muted-foreground hover:text-foreground hover:bg-muted",
            )}
            title={bn ? "লক / আনলক" : "Lock / unlock"}
          >{selectedPl?.locked ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}</button>
          <div className="h-5 w-px bg-border mx-1" />
          {/* layer toggles */}
          <button
            onClick={() => toggleLayer("hints")}
            className={cn(
              "grid h-7 w-7 place-items-center rounded transition",
              layers.hints ? "text-amber-600 bg-amber-50" : "text-muted-foreground hover:bg-muted",
            )}
            title={bn ? "ফাঁকা জায়গার ইঙ্গিত" : "Empty space hints"}
          ><Lightbulb className="h-3.5 w-3.5" /></button>
          <button
            onClick={() => toggleLayer("cuts")}
            className={cn(
              "grid h-7 w-7 place-items-center rounded transition",
              layers.cuts ? "text-sky-600 bg-sky-50" : "text-muted-foreground hover:bg-muted",
            )}
            title={bn ? "কাটিং লাইন" : "Cut lines"}
          ><Scissors className="h-3.5 w-3.5" /></button>
          <button
            onClick={() => toggleLayer("meas")}
            className={cn(
              "grid h-7 w-7 place-items-center rounded transition",
              layers.meas ? "text-emerald-600 bg-emerald-50" : "text-muted-foreground hover:bg-muted",
            )}
            title={bn ? "পরিমাপ" : "Measurements"}
          ><Ruler className="h-3.5 w-3.5" /></button>
          <div className="h-5 w-px bg-border mx-1" />
          <div className="text-[11px] text-muted-foreground font-mono">
            {sheet.w}×{sheet.h}″ · {state.placements.length} {bn ? "পিস" : "pcs"} · {utilPct}%
          </div>
          {!cuttingResult.ok && state.placements.length > 1 && (
            <div className="flex items-center gap-1 rounded bg-amber-100 text-amber-800 px-1.5 py-0.5 text-[10px] font-semibold ml-1">
              <AlertTriangle className="h-3 w-3" />
              {bn ? "গিলোটিন কাট কঠিন" : "Non-guillotine cut"}
            </div>
          )}
          <div className="ml-auto flex items-center gap-1 flex-wrap">
            <QuickActionsBar
              selectedCount={selectedIds.length}
              onFillRow={fillRowFromSelected}
              onFillCol={fillColFromSelected}
              onMirror={mirrorSelected}
              onDistribute={distributeSelected}
              bn={bn}
            />
            <ZoomControls
              zoom={zoom}
              onZoomIn={() => setZoom((z) => Math.min(5, +(z * 1.25).toFixed(2)))}
              onZoomOut={() => setZoom((z) => Math.max(0.25, +(z / 1.25).toFixed(2)))}
              onFit={() => setZoom(1)}
              bn={bn}
            />
            <TemplateMenu
              state={state}
              sheetW={sheet.w}
              sheetH={sheet.h}
              gripper={gripper}
              bn={bn}
              onLoad={(t) => {
                commit({ products: t.products, placements: t.placements });
                setSelectedIdsState([]);
              }}
            />
            <button
              type="button"
              onClick={() => {
                const s = suggestArrangement({ state, sheetW: sheet.w, sheetH: sheet.h, gripper });
                setSuggestion(s);
                setSuggestOpen(true);
              }}
              disabled={state.products.filter((p) => p.qtyNeeded > 0).length === 0}
              className="flex items-center gap-1 h-7 px-2 rounded text-amber-700 hover:text-amber-900 hover:bg-amber-50 text-[11px] font-medium disabled:opacity-40 transition"
              title={bn ? "অটো-সাজেশন" : "Auto-arrange suggestion"}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span className="hidden md:inline">{bn ? "সাজেশন" : "Suggest"}</span>
            </button>
            <button
              type="button"
              onClick={() => exportCutPlanPdf({
                state, sheetW: sheet.w, sheetH: sheet.h, gripper,
                paperLabel: sheet.label,
              })}
              disabled={state.placements.length === 0}
              className="flex items-center gap-1 h-7 px-2 rounded text-muted-foreground hover:text-foreground hover:bg-muted text-[11px] font-medium disabled:opacity-40 transition"
              title={bn ? "PDF এক্সপোর্ট" : "Export PDF"}
            >
              <FileDown className="h-3.5 w-3.5" />
              <span className="hidden md:inline">PDF</span>
            </button>
            <button
              type="button"
              onClick={() => setHelpOpen(true)}
              className="grid h-7 w-7 place-items-center rounded text-muted-foreground hover:text-foreground hover:bg-muted transition"
              title={bn ? "শর্টকাট (?)" : "Shortcuts (?)"}
            >
              <HelpCircle className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>


        {/* canvas */}
        <div ref={wrapRef} className="rounded-lg border border-border bg-card/40 p-2 overflow-auto max-h-[70vh]">
          {state.placements.length === 0 && state.products.length === 0 && (
            <div className="absolute pointer-events-none flex items-center justify-center w-full h-full text-center" style={{ minHeight: 80 }}>
            </div>
          )}
          <svg
            width={canvasW}
            height={canvasH}
            viewBox={`0 0 ${canvasW} ${canvasH}`}
            className="block bg-white touch-none select-none"
            style={{ touchAction: "none" }}
            onPointerDown={(e) => {
              // start rubber-band marquee on empty area
              const target = e.target as Element;
              if (target.tagName !== "svg" && target.tagName !== "rect") return;
              // only the sheet background rect or the svg itself triggers marquee
              if (target.tagName === "rect" && (target as SVGRectElement).getAttribute("fill") !== "#ffffff") return;
              const svg = e.currentTarget;
              const rect = svg.getBoundingClientRect();
              const sx = (e.clientX - rect.left) / pxPerIn;
              const sy = (e.clientY - rect.top) / pxPerIn;
              marqueeRef.current = { x0: sx, y0: sy, pointerId: e.pointerId, additive: e.shiftKey };
              svg.setPointerCapture(e.pointerId);
              if (!e.shiftKey) setSelectedIdsState([]);
              setMarquee({ x0: sx, y0: sy, x1: sx, y1: sy });
            }}
            onPointerMove={(e) => {
              const m = marqueeRef.current;
              if (!m) return;
              const rect = e.currentTarget.getBoundingClientRect();
              const x1 = (e.clientX - rect.left) / pxPerIn;
              const y1 = (e.clientY - rect.top) / pxPerIn;
              setMarquee({ x0: m.x0, y0: m.y0, x1, y1 });
            }}
            onPointerUp={(e) => {
              const m = marqueeRef.current;
              if (!m) {
                // simple tap on empty area → clear selection
                if (!e.shiftKey) setSelectedIdsState([]);
                return;
              }
              const cur = marquee;
              marqueeRef.current = null;
              setMarquee(null);
              try { e.currentTarget.releasePointerCapture(m.pointerId); } catch {}
              if (!cur) return;
              const x0 = Math.min(cur.x0, cur.x1), x1 = Math.max(cur.x0, cur.x1);
              const y0 = Math.min(cur.y0, cur.y1), y1 = Math.max(cur.y0, cur.y1);
              if ((x1 - x0) < 0.1 && (y1 - y0) < 0.1) return; // treat as click
              const hits = state.placements
                .filter((pl) => {
                  const prod = state.products.find((p) => p.id === pl.productId);
                  if (!prod) return false;
                  const sz = placementSize(prod, pl.rotation, 0);
                  return pl.x < x1 && pl.x + sz.w > x0 && pl.y < y1 && pl.y + sz.h > y0;
                })
                .map((pl) => pl.id);
              setSelectedIdsState((prev) => m.additive ? Array.from(new Set([...prev, ...hits])) : hits);
            }}
          >
            {/* sheet */}
            <rect x={0} y={0} width={canvasW} height={canvasH} fill="#ffffff" stroke="#94a3b8" strokeWidth={1} />

            {/* gripper zone */}
            {gripper > 0 && (
              <g>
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
              <marker id="arr" viewBox="0 0 8 8" refX="4" refY="4" markerWidth="5" markerHeight="5" orient="auto">
                <path d="M0,0 L8,4 L0,8 Z" fill="#22c55e" />
              </marker>
            </defs>

            {/* phase 2: empty-space hints (behind placements) */}
            {layers.hints && (
              <EmptySpaceHints
                hints={fitHints}
                products={state.products}
                pxPerIn={pxPerIn}
                bn={bn}
                onPlace={(h, fillAll) => {
                  const prod = state.products.find((p) => p.id === h.productId);
                  if (!prod) return;
                  const adds: Placement[] = [];
                  const target = fillAll ? h.count : 1;
                  let made = 0;
                  outer: for (let r = 0; r < h.rows; r++) {
                    for (let c = 0; c < h.cols; c++) {
                      if (made >= target) break outer;
                      const x = snap(h.rect.x + c * h.pieceW);
                      const y = snap(h.rect.y + r * h.pieceH);
                      const cand = { x, y, w: h.pieceW, h: h.pieceH };
                      const chk = checkPlacement(cand, null, [...state.placements, ...adds], state.products, sheet.w, sheet.h, gripper);
                      if (!chk.ok) continue;
                      adds.push({
                        id: `pl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}-${adds.length}`,
                        productId: prod.id, x, y, rotation: h.rotation,
                      });
                      made++;
                    }
                  }
                  if (adds.length) commit({ ...state, placements: [...state.placements, ...adds] });
                }}
              />
            )}

            {/* placements */}
            {state.placements.map((pl) => {
              const prod = state.products.find((p) => p.id === pl.productId);
              if (!prod) return null;
              const sz = placementSize(prod, pl.rotation, 0);
              const isSelected = selectedIds.includes(pl.id);
              const isObstacle = obstacleSet.has(pl.id);
              const isDragging = dragPos?.id === pl.id;
              const showX = isDragging ? dragPos!.x : pl.x;
              const showY = isDragging ? dragPos!.y : pl.y;
              const invalid = isDragging && !dragPos!.ok;
              const strokeColor = invalid
                ? "#ef4444"
                : isSelected
                  ? "#1e40af"
                  : isObstacle
                    ? "#f59e0b"
                    : "#1f2937";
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
                    strokeWidth={isSelected || invalid || isObstacle ? 2 : 1}
                    strokeDasharray={isObstacle && !isSelected && !invalid ? "4 3" : undefined}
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
                  {pl.locked && (
                    <g pointerEvents="none">
                      <circle
                        cx={(showX + sz.w) * pxPerIn - 7}
                        cy={showY * pxPerIn + 7}
                        r={6}
                        fill="#f59e0b"
                      />
                      <text
                        x={(showX + sz.w) * pxPerIn - 7}
                        y={showY * pxPerIn + 10}
                        fontSize={8}
                        fontWeight={800}
                        textAnchor="middle"
                        fill="#fff"
                      >L</text>
                    </g>
                  )}
                </g>
              );
            })}

            {/* phase 2: cutting overlay */}
            {layers.cuts && cuttingResult.ok && <CuttingOverlay cuts={cutsToShow} pxPerIn={pxPerIn} />}

            {/* phase 2: measurement overlay */}
            {layers.meas && selectedRect && (
              <MeasurementOverlay
                selected={selectedRect}
                others={otherRects}
                sheetW={sheet.w}
                sheetH={sheet.h}
                gripper={gripper}
                pxPerIn={pxPerIn}
              />
            )}

            {/* phase 2: snap lines while dragging */}
            {dragPos && dragPos.snapLines.map((sl, i) => (
              sl.orientation === "v" ? (
                <line key={`sl${i}`} x1={sl.pos * pxPerIn} y1={sl.from * pxPerIn} x2={sl.pos * pxPerIn} y2={sl.to * pxPerIn}
                  stroke="#06b6d4" strokeWidth={1} strokeDasharray="3 3" />
              ) : (
                <line key={`sl${i}`} x1={sl.from * pxPerIn} y1={sl.pos * pxPerIn} x2={sl.to * pxPerIn} y2={sl.pos * pxPerIn}
                  stroke="#06b6d4" strokeWidth={1} strokeDasharray="3 3" />
              )
            ))}

            {/* phase 3: rubber-band marquee */}
            {marquee && (
              <rect
                x={Math.min(marquee.x0, marquee.x1) * pxPerIn}
                y={Math.min(marquee.y0, marquee.y1) * pxPerIn}
                width={Math.abs(marquee.x1 - marquee.x0) * pxPerIn}
                height={Math.abs(marquee.y1 - marquee.y0) * pxPerIn}
                fill="#06b6d4" fillOpacity={0.1}
                stroke="#0891b2" strokeWidth={1} strokeDasharray="4 3"
                pointerEvents="none"
              />
            )}
          </svg>


          {state.products.length === 0 && (
            <div className="mt-2 text-center text-xs text-muted-foreground">
              <Move className="h-4 w-4 inline mr-1" />
              {bn ? "বাঁ দিকের পণ্য কার্ডে ক্লিক করে শিটে যোগ করুন" : "Click a product on the left to add it to the sheet"}
            </div>
          )}
        </div>
      </section>

      {/* ── RIGHT: products list (qty + meta) ─────────────────────── */}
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
                      onClick={() => {
                        const slot = findFreeSlot(p, state, sheet.w, sheet.h, gripper, 0, 0);
                        if (!slot) return;
                        const np: Placement = {
                          id: `pl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
                          productId: p.id, x: slot.x, y: slot.y, rotation: slot.rotation,
                        };
                        commit({ ...state, placements: [...state.placements, np] });
                        setSelectedId(np.id);
                      }}
                      className="grid h-5 w-5 place-items-center rounded text-muted-foreground hover:text-primary hover:bg-primary/10"
                      title={bn ? "আরেকটা বসান" : "Place one more"}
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

      <SuggestionPreview
        open={suggestOpen}
        onClose={() => setSuggestOpen(false)}
        current={state}
        suggestion={suggestion}
        sheetW={sheet.w}
        sheetH={sheet.h}
        gripper={gripper}
        currentUtilPct={utilizationOf(state, sheet.w, sheet.h)}
        currentSheets={currentSheetsNeeded(state)}
        onApply={(next) => commit(next)}
        bn={bn}
      />

      <ShortcutHelp open={helpOpen} onClose={() => setHelpOpen(false)} bn={bn} />
    </div>
  );
}
