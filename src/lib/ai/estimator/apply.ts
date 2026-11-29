// Bridges from AI Smart Estimator -> PressForma's existing calculators
// (Single Job, Auto Gang, Magazine, Diary, Calendar, Digital Print, Colour Laser).
// Never alters costing math; only seeds editable calculator inputs.
import { newSegment, type SegmentState } from "@/lib/press/segment";
import { emptyCalendar, emptyDiary } from "@/lib/diary/compute";
import { newOrderItem, normalizeAutoState, type AutoState } from "@/lib/gang/autoplan";
import { toInches } from "./normalize";
import type { DielineResult } from "./dielines";
import type { JobSpec } from "./schema";
import type { SheetFitRow } from "./sheetFit";

export const AI_BRIDGE_KEY = "pf-open-ai-job";
export const AI_GANG_BRIDGE_KEY = "pf-open-ai-auto";
export const AI_MAG_BRIDGE_KEY = "pf-open-ai-mag";
export const AI_DIARY_BRIDGE_KEY = "pf-open-ai-diary";
export const AI_DIGITAL_BRIDGE_KEY = "pf-open-ai-digital";
export const AI_LASER_BRIDGE_KEY = "pf-open-ai-laser";
export const ALL_AI_BRIDGE_KEYS = [
  AI_BRIDGE_KEY,
  AI_GANG_BRIDGE_KEY,
  AI_MAG_BRIDGE_KEY,
  AI_DIARY_BRIDGE_KEY,
  AI_DIGITAL_BRIDGE_KEY,
  AI_LASER_BRIDGE_KEY,
] as const;

export type AiJobBridge = {
  targetMode: "single";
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
  targetMode: "single" = "single",
  pickedSheet?: SheetFitRow | null,
): AiJobBridge {
  const baseQty = spec.qty && spec.qty > 0 ? spec.qty : 1000;
  const calcQty = baseQty * dieline.partsPerProduct;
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

// ---------------- Auto Gang bridge (multiple flat designs -> /job?mode=auto) ----------------

export type AiAutoGangItem = {
  name: string;
  w: string;
  h: string;
  qty: string;
  colors: string;
  back: string;
  sides: "1" | "2";
};

export type AiAutoGangBridge = {
  jobName: string;
  items: AiAutoGangItem[];
  sheetW?: string;
  sheetH?: string;
  paperPrice?: string;
};

const r2 = (n: number) => Math.round(n * 100) / 100;

export function buildAiAutoGangBridge(
  specs: JobSpec[],
  pickedSheet?: SheetFitRow | null,
): AiAutoGangBridge {
  const items: AiAutoGangItem[] = specs
    .filter((s) => s.supported && s.dim1 && s.dim2)
    .map((s, idx) => {
      const w = String(r2(toInches(s.dim1!, s.unit)));
      const h = String(r2(toInches(s.dim2!, s.unit)));
      const sides: "1" | "2" = s.sides === "double" ? "2" : "1";
      const cf = s.colorsFront != null && s.colorsFront > 0 ? String(s.colorsFront) : "4";
      const cb = sides === "2" ? String(s.colorsBack ?? s.colorsFront ?? 4) : "";
      return {
        name: s.productName || `Design ${idx + 1}`,
        w,
        h,
        qty: s.qty && s.qty > 0 ? String(s.qty) : "1000",
        colors: cf,
        back: cb,
        sides,
      };
    });

  const firstTitle = specs[0]?.productName?.replace(/\s*\d+$/, "").trim() || "Multi-Design Order";
  return {
    jobName: `${firstTitle} (${items.length} designs)`,
    items,
    ...(pickedSheet ? {
      sheetW: String(pickedSheet.sheetW),
      sheetH: String(pickedSheet.sheetH),
      paperPrice: pickedSheet.sheetPrice || "",
    } : {}),
  };
}

export function stashAiAutoGangBridge(payload: AiAutoGangBridge) {
  sessionStorage.setItem(AI_GANG_BRIDGE_KEY, JSON.stringify(payload));
}

export function consumeAiAutoGangBridge(): AiAutoGangBridge | null {
  const raw = sessionStorage.getItem(AI_GANG_BRIDGE_KEY);
  if (!raw) return null;
  sessionStorage.removeItem(AI_GANG_BRIDGE_KEY);
  try {
    return JSON.parse(raw) as AiAutoGangBridge;
  } catch {
    return null;
  }
}

export function autoStateFromBridge(b: AiAutoGangBridge, base: AutoState): AutoState {
  const items = b.items.length
    ? b.items.map((it) => ({
        ...newOrderItem(),
        name: it.name,
        size: "",
        w: it.w,
        h: it.h,
        qty: it.qty,
        colors: it.colors,
        back: it.back,
        sides: it.sides,
      }))
    : base.items;

  return normalizeAutoState({
    ...base,
    name: b.jobName,
    items,
    ...(b.sheetW ? { sheetW: b.sheetW } : {}),
    ...(b.sheetH ? { sheetH: b.sheetH } : {}),
    ...(b.paperPrice ? { paperPrice: b.paperPrice } : {}),
  });
}

// ---------------- Magazine bridge (/job?mode=magazine) ----------------

export type AiMagazineBridge = {
  jobName: string;
  copies: string;
  pages: string;
  pageW: string;
  pageH: string;
  front: string;
  back: string;
};

export function buildAiMagazineBridge(spec: JobSpec): AiMagazineBridge {
  const w = spec.dim1 ? String(r2(toInches(spec.dim1, spec.unit))) : "";
  const h = spec.dim2 ? String(r2(toInches(spec.dim2, spec.unit))) : "";
  const cf = spec.colorsFront != null && spec.colorsFront > 0 ? String(spec.colorsFront) : "4";
  const cb = spec.colorsBack != null && spec.colorsBack > 0 ? String(spec.colorsBack) : cf;
  return {
    jobName: spec.productName || "Magazine",
    copies: spec.qty ? String(spec.qty) : "",
    pages: spec.pages ? String(spec.pages) : "",
    pageW: w,
    pageH: h,
    front: cf,
    back: cb,
  };
}

export function stashAiMagazineBridge(payload: AiMagazineBridge) {
  sessionStorage.setItem(AI_MAG_BRIDGE_KEY, JSON.stringify(payload));
}

export function consumeAiMagazineBridge(): AiMagazineBridge | null {
  const raw = sessionStorage.getItem(AI_MAG_BRIDGE_KEY);
  if (!raw) return null;
  sessionStorage.removeItem(AI_MAG_BRIDGE_KEY);
  try {
    return JSON.parse(raw) as AiMagazineBridge;
  } catch {
    return null;
  }
}

// ---------------- Diary & Calendar bridge (/job?mode=diary|calendar) ----------------

export type AiDiaryBridge = {
  targetMode: "diary" | "calendar";
  jobName: string;
  copies: string;
  pageW: string;
  pageH: string;
  total: string;
  front: string;
  back: string;
  sides: "one" | "both";
  calendarKind: "wall" | "desk";
};

export function buildAiDiaryBridge(spec: JobSpec): AiDiaryBridge {
  const isCal = spec.productType === "calendar";
  const w = spec.dim1 ? String(r2(toInches(spec.dim1, spec.unit))) : "";
  const h = spec.dim2 ? String(r2(toInches(spec.dim2, spec.unit))) : "";
  const cf = spec.colorsFront != null && spec.colorsFront > 0 ? String(spec.colorsFront) : "4";
  const isDouble = spec.sides === "double";
  const cb = isCal
    ? (isDouble ? String(spec.colorsBack ?? spec.colorsFront ?? 4) : "0")
    : String(spec.colorsBack ?? spec.colorsFront ?? 1);
  return {
    targetMode: isCal ? "calendar" : "diary",
    jobName: spec.productName || (isCal ? "Calendar" : "Diary / Notebook"),
    copies: spec.qty ? String(spec.qty) : "",
    pageW: w,
    pageH: h,
    total: spec.pages ? String(spec.pages) : "",
    front: cf,
    back: cb,
    sides: isDouble ? "both" : "one",
    calendarKind: spec.calendarKind ?? "wall",
  };
}

export function stashAiDiaryBridge(payload: AiDiaryBridge) {
  sessionStorage.setItem(AI_DIARY_BRIDGE_KEY, JSON.stringify(payload));
}

export function consumeAiDiaryBridge(): AiDiaryBridge | null {
  const raw = sessionStorage.getItem(AI_DIARY_BRIDGE_KEY);
  if (!raw) return null;
  sessionStorage.removeItem(AI_DIARY_BRIDGE_KEY);
  try {
    return JSON.parse(raw) as AiDiaryBridge;
  } catch {
    return null;
  }
}

export function diarySegmentFromBridge(b: AiDiaryBridge): SegmentState {
  const seg = newSegment(b.jobName, undefined, "diary");
  const d = { ...emptyDiary(), ...(seg.diary ?? {}) };
  d.copies = b.copies;
  d.pageW = b.pageW;
  d.pageH = b.pageH;
  if (b.targetMode === "calendar") {
    d.calendar = {
      ...emptyCalendar(),
      kind: b.calendarKind,
      leaves: b.total,
      sides: b.sides,
      top: "none",
    };
    d.uniFront = b.front;
    d.uniBack = b.sides === "both" ? (b.back || b.front) : "0";
  } else {
    d.total = b.total;
    d.innerFront = b.front;
    d.innerBack = b.back;
  }
  return { ...seg, name: b.jobName, qty: b.copies, diary: d };
}

// ---------------- Digital Print bridge (/job?mode=digital) ----------------

export type AiDigitalBridge = {
  jobName: string;
  w: string;
  h: string;
  unit: "ft" | "in";
  qty: string;
};

export function buildAiDigitalBridge(spec: JobSpec): AiDigitalBridge {
  const useFt = spec.unit === "ft";
  const w = spec.dim1 ? String(useFt ? r2(spec.dim1) : r2(toInches(spec.dim1, spec.unit))) : "";
  const h = spec.dim2 ? String(useFt ? r2(spec.dim2) : r2(toInches(spec.dim2, spec.unit))) : "";
  return {
    jobName: spec.productName || "Digital Banner",
    w,
    h,
    unit: useFt ? "ft" : "in",
    qty: spec.qty ? String(spec.qty) : "1",
  };
}

export function stashAiDigitalBridge(payload: AiDigitalBridge) {
  sessionStorage.setItem(AI_DIGITAL_BRIDGE_KEY, JSON.stringify(payload));
}

export function consumeAiDigitalBridge(): AiDigitalBridge | null {
  const raw = sessionStorage.getItem(AI_DIGITAL_BRIDGE_KEY);
  if (!raw) return null;
  sessionStorage.removeItem(AI_DIGITAL_BRIDGE_KEY);
  try {
    return JSON.parse(raw) as AiDigitalBridge;
  } catch {
    return null;
  }
}

// ---------------- Colour Laser bridge (/job?mode=laser) ----------------

export type AiLaserBridge = {
  jobName: string;
  kind: "sheet" | "book";
  w: string;
  h: string;
  qty: string;
  pages: string;
  sides: "1" | "2";
};

export function buildAiLaserBridge(spec: JobSpec): AiLaserBridge {
  const w = spec.dim1 ? String(r2(toInches(spec.dim1, spec.unit))) : "";
  const h = spec.dim2 ? String(r2(toInches(spec.dim2, spec.unit))) : "";
  const isBook = Boolean(spec.pages && spec.pages > 1);
  return {
    jobName: spec.productName || "Colour Laser Print",
    kind: isBook ? "book" : "sheet",
    w,
    h,
    qty: spec.qty ? String(spec.qty) : "",
    pages: spec.pages ? String(spec.pages) : "",
    sides: spec.sides === "double" ? "2" : "1",
  };
}

export function stashAiLaserBridge(payload: AiLaserBridge) {
  sessionStorage.setItem(AI_LASER_BRIDGE_KEY, JSON.stringify(payload));
}

export function consumeAiLaserBridge(): AiLaserBridge | null {
  const raw = sessionStorage.getItem(AI_LASER_BRIDGE_KEY);
  if (!raw) return null;
  sessionStorage.removeItem(AI_LASER_BRIDGE_KEY);
  try {
    return JSON.parse(raw) as AiLaserBridge;
  } catch {
    return null;
  }
}