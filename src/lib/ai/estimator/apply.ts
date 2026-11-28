// Bridge from AI Smart Estimator -> PressForma's existing Single Job or Box calculator.
// Never alters costing math; only seeds editable SegmentState / BoxState inputs.
import { newId, newSegment, type SegmentState } from "@/lib/press/segment";
import { emptyBox, type BoxLayer, type BoxState } from "@/lib/box/compute";
import type { DielineResult } from "./dielines";
import type { JobSpec } from "./schema";
import type { SheetFitRow } from "./sheetFit";

export const AI_BRIDGE_KEY = "pf-open-ai-job";

export type AiJobBridge = {
  targetMode: "single" | "box";
  jobName: string;
  qty: string;
  flatW: string;
  flatH: string;
  colorsFront: string;
  colorsBack: string;
  printMode: "single" | "b2b";
  sheetW?: string;
  sheetH?: string;
  sheetPrice?: string;
  machineW?: string;
  machineH?: string;
  minW?: string;
  minH?: string;
  plateRate?: string;
  printRate?: string;
};

export function buildAiBridge(
  spec: JobSpec,
  dieline: DielineResult,
  targetMode: "single" | "box",
  pickedSheet?: SheetFitRow | null,
): AiJobBridge {
  const baseQty = spec.qty && spec.qty > 0 ? spec.qty : 1000;
  const calcQty = targetMode === "single" ? baseQty * dieline.partsPerProduct : baseQty;
  const cf = spec.colorsFront != null ? String(spec.colorsFront) : "4";
  const cb = spec.sides === "double" ? String(spec.colorsBack ?? spec.colorsFront ?? 4) : "0";

  return {
    targetMode,
    jobName: spec.productName || (dieline.productType === "shopping_bag" ? "Shopping Bag" : dieline.productType === "flat_print" ? "Print Job" : "Packaging Box"),
    qty: String(calcQty),
    flatW: String(dieline.flatW),
    flatH: String(dieline.flatH),
    colorsFront: cf,
    colorsBack: cb,
    printMode: spec.sides === "double" ? "b2b" : "single",
    ...(pickedSheet ? {
      sheetW: String(pickedSheet.sheetW),
      sheetH: String(pickedSheet.sheetH),
      sheetPrice: pickedSheet.sheetPrice || "",
      machineW: String(pickedSheet.machine.w),
      machineH: String(pickedSheet.machine.h),
      minW: pickedSheet.machine.minW ? String(pickedSheet.machine.minW) : "",
      minH: pickedSheet.machine.minH ? String(pickedSheet.machine.minH) : "",
      plateRate: pickedSheet.machine.plateRate || "",
      printRate: pickedSheet.machine.printRate || "",
    } : {}),
  };
}

export function stashAiBridge(payload: AiJobBridge) {
  sessionStorage.setItem(AI_BRIDGE_KEY, JSON.stringify(payload));
}

export function consumeAiBridge(): AiJobBridge | null {
  const raw = sessionStorage.getItem(AI_BRIDGE_KEY);
  if (!raw) return null;
  sessionStorage.removeItem(AI_BRIDGE_KEY);
  try {
    return JSON.parse(raw) as AiJobBridge;
  } catch {
    return null;
  }
}

/** Build a ready-to-edit Single Job print segment from a bridge payload. */
export function segmentFromBridge(b: AiJobBridge): SegmentState {
  const seg = newSegment(b.jobName, undefined, "print", true);
  return {
    ...seg,
    name: b.jobName,
    qty: b.qty,
    prodW: b.flatW,
    prodH: b.flatH,
    colorsFront: b.colorsFront,
    colorsBack: b.colorsBack,
    printMode: b.printMode,
    ...(b.sheetW ? { sheetW: b.sheetW } : {}),
    ...(b.sheetH ? { sheetH: b.sheetH } : {}),
    ...(b.sheetPrice ? { sheetPrice: b.sheetPrice } : {}),
    ...(b.machineW ? { machineW: b.machineW } : {}),
    ...(b.machineH ? { machineH: b.machineH } : {}),
    ...(b.minW ? { minW: b.minW } : {}),
    ...(b.minH ? { minH: b.minH } : {}),
    ...(b.plateRate ? { plateRate: b.plateRate } : {}),
    ...(b.printRate ? { printRate: b.printRate } : {}),
  };
}

/** Build a ready-to-edit Box segment (printed top board layer prefilled with open size). */
export function boxSegmentFromBridge(b: AiJobBridge): SegmentState {
  const base = newSegment(b.jobName, undefined, "box", false);
  const topSeg = segmentFromBridge(b);
  const topLayer: BoxLayer = {
    id: newId(),
    name: "Printed Board",
    printed: true,
    makeCost: "",
    seg: topSeg,
  };
  const box: BoxState = {
    ...emptyBox(),
    qty: b.qty,
    w: b.flatW,
    h: b.flatH,
    layers: [topLayer],
    activeLayer: topLayer.id,
  };
  return { ...base, name: b.jobName, qty: b.qty, box };
}