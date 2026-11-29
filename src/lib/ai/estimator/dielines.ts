// Deterministic packaging & flat-print open flat size formulas (all outputs in inches).
// Shopping Bag & Carton parts match PressForma Handbook Ch. 10.10–10.12.
import type { DimUnit, JobSpec, ProductType } from "./schema";
import { toInches } from "./normalize";

export type PackagingType = "shopping_bag" | "tuck_box" | "autolock_box";

export function isPackagingType(t: ProductType): t is PackagingType {
  return t === "shopping_bag" || t === "tuck_box" || t === "autolock_box";
}

export type DielineAllowances = {
  /** Side pasting / glue flap (inches). Default 0.5" */
  glueFlap: number;
  /** Shopping bag top inward fold for handle reinforcement (inches). Default 1.0" */
  topFold: number;
  /** Shopping bag bottom overlap added to half-gusset (inches). Default 0.25" */
  bottomOverlap: number;
  /** Box tuck-in tongue flap (inches). Default 0.6" (~15mm) */
  tuckFlap: number;
  /** Auto-lock bottom flap ratio of box width/depth (default 0.75; editable override in inches) */
  autoLockBottomOverride?: number | null;
  /** Shopping bag split into 2 equal printed parts for large bags */
  bagParts: 1 | 2;
};

export const DEFAULT_ALLOWANCES: DielineAllowances = {
  glueFlap: 0.5,
  topFold: 1.0,
  bottomOverlap: 0.25,
  tuckFlap: 0.6,
  autoLockBottomOverride: null,
  bagParts: 1,
};

export type AllowanceItem = {
  key: "topFold" | "glueFlap" | "bottomOverlap" | "bottomLock" | "tuckFlap" | "dustFlap";
  label: string;
  valueIn: number;
  note?: string;
};

export type DielineResult = {
  productType: Exclude<ProductType, "unsupported" | "digital_banner" | "colour_laser">;
  /** Open flat width in inches (one cut piece) */
  flatW: number;
  /** Open flat height in inches (one cut piece) */
  flatH: number;
  /** Number of printed cut parts needed per finished product (2 for 2-part shopping bag, else 1) */
  partsPerProduct: 1 | 2;
  /** Human-readable formula breakdown */
  widthFormula: string;
  heightFormula: string;
  /** Explicit step-by-step allowance values used in inches */
  allowanceList: AllowanceItem[];
  /** Dimensions in inches for SVG diagram rendering */
  panels: {
    d1: number;
    d2: number;
    d3: number;
    glueFlap: number;
    topBand: number;
    bottomBand: number;
    dustFlap: number;
    tuckFlap: number;
  };
  notes: string[];
};

const r2 = (n: number) => Math.round(n * 100) / 100;
const clampAllow = (v: number, fallback: number, min = 0, max = 6) =>
  Number.isFinite(v) && v >= min && v <= max ? v : fallback;

/** Extract any user-overridden packaging allowances from a JobSpec (converted to inches). */
export function allowancesFromSpec(spec: JobSpec, bagParts?: 1 | 2): Partial<DielineAllowances> {
  const conv = (v: number | null | undefined) => (v && v > 0 ? toInches(v, spec.unit) : undefined);
  const out: Partial<DielineAllowances> = {};
  if (bagParts) out.bagParts = bagParts;
  const g = conv(spec.glueFlap);
  if (g !== undefined) out.glueFlap = g;
  const tf = conv(spec.topFold);
  if (tf !== undefined) out.topFold = tf;
  const bo = conv(spec.bottomOverlap);
  if (bo !== undefined) out.bottomOverlap = bo;
  const tk = conv(spec.tuckFlap);
  if (tk !== undefined) out.tuckFlap = tk;
  const al = conv(spec.autoLockBottom);
  if (al !== undefined) out.autoLockBottomOverride = al;
  return out;
}
export function calcDieline(args: {
  productType: ProductType;
  dim1: number | null;
  dim2: number | null;
  dim3: number | null;
  unit: DimUnit;
  allowances?: Partial<DielineAllowances>;
}): DielineResult | null {
  if (args.productType === "unsupported" || args.productType === "digital_banner" || args.productType === "colour_laser") return null;
  if (!args.dim1 || !args.dim2 || args.dim1 <= 0 || args.dim2 <= 0) return null;

  const a: DielineAllowances = {
    glueFlap: clampAllow(args.allowances?.glueFlap ?? DEFAULT_ALLOWANCES.glueFlap, 0.5),
    topFold: clampAllow(args.allowances?.topFold ?? DEFAULT_ALLOWANCES.topFold, 1.0),
    bottomOverlap: clampAllow(args.allowances?.bottomOverlap ?? DEFAULT_ALLOWANCES.bottomOverlap, 0.25),
    tuckFlap: clampAllow(args.allowances?.tuckFlap ?? DEFAULT_ALLOWANCES.tuckFlap, 0.6),
    autoLockBottomOverride: args.allowances?.autoLockBottomOverride ?? null,
    bagParts: args.allowances?.bagParts === 2 ? 2 : 1,
  };

  const d1 = toInches(args.dim1, args.unit);
  const d2 = toInches(args.dim2, args.unit);
  const d3 = args.dim3 ? toInches(args.dim3, args.unit) : 0;

  if (args.productType === "flat_print") {
    return {
      productType: "flat_print",
      flatW: r2(d1),
      flatH: r2(d2),
      partsPerProduct: 1,
      widthFormula: `Finished width = ${r2(d1)}"`,
      heightFormula: `Finished height = ${r2(d2)}"`,
      allowanceList: [],
      panels: { d1: r2(d1), d2: r2(d2), d3: 0, glueFlap: 0, topBand: 0, bottomBand: 0, dustFlap: 0, tuckFlap: 0 },
      notes: ["Flat print item — open size equals finished trim size. Add bleed & gap in the press layout."],
    };
  }

  if (args.productType === "magazine" || args.productType === "diary" || args.productType === "calendar") {
    return {
      productType: args.productType,
      flatW: r2(d1),
      flatH: r2(d2),
      partsPerProduct: 1,
      widthFormula: `Page width = ${r2(d1)}"`,
      heightFormula: `Page height = ${r2(d2)}"`,
      allowanceList: [],
      panels: { d1: r2(d1), d2: r2(d2), d3: 0, glueFlap: 0, topBand: 0, bottomBand: 0, dustFlap: 0, tuckFlap: 0 },
      notes: [],
    };
  }

  if (d3 <= 0) return null;

  if (args.productType === "shopping_bag") {
    // Bag: d1 = Width, d2 = Height, d3 = Gusset
    const bottomLock = r2(d3 / 2 + a.bottomOverlap);
    const flatH = r2(a.topFold + d2 + bottomLock);
    const bagAllowances: AllowanceItem[] = [
      { key: "topFold", label: "Top Fold", valueIn: r2(a.topFold) },
      { key: "glueFlap", label: "Side Pasting", valueIn: r2(a.glueFlap) },
      { key: "bottomLock", label: "Bottom Lock", valueIn: bottomLock, note: `${r2(d3)}÷2 + ${r2(a.bottomOverlap)}` },
    ];
    if (a.bagParts === 2) {
      const flatW = r2(d1 + d3 + a.glueFlap);
      return {
        productType: "shopping_bag",
        flatW,
        flatH,
        partsPerProduct: 2,
        widthFormula: `${r2(d1)} (Body) + ${r2(d3)} (Gusset) + ${r2(a.glueFlap)} (Pasting) = ${flatW}" (×2 parts)`,
        heightFormula: `${r2(a.topFold)} (Top Fold) + ${r2(d2)} (Height) + ${bottomLock} (Bottom Lock: ${r2(d3)}÷2 + ${r2(a.bottomOverlap)}) = ${flatH}"`,
        allowanceList: bagAllowances,
        panels: { d1: r2(d1), d2: r2(d2), d3: r2(d3), glueFlap: r2(a.glueFlap), topBand: r2(a.topFold), bottomBand: bottomLock, dustFlap: 0, tuckFlap: 0 },
        notes: [
          "2-part bag: 2 printed pieces are glued together per finished bag (calculator quantity = 2 × bags).",
          "Place the bottom lock edge towards the press gripper (unprinted zone).",
        ],
      };
    }
    const flatW = r2(2 * d1 + 2 * d3 + a.glueFlap);
    return {
      productType: "shopping_bag",
      flatW,
      flatH,
      partsPerProduct: 1,
      widthFormula: `${r2(d1)} + ${r2(d3)} + ${r2(d1)} + ${r2(d3)} + ${r2(a.glueFlap)} (Pasting) = ${flatW}"`,
      heightFormula: `${r2(a.topFold)} (Top Fold) + ${r2(d2)} (Height) + ${bottomLock} (Bottom Lock: ${r2(d3)}÷2 + ${r2(a.bottomOverlap)}) = ${flatH}"`,
      allowanceList: bagAllowances,
      panels: { d1: r2(d1), d2: r2(d2), d3: r2(d3), glueFlap: r2(a.glueFlap), topBand: r2(a.topFold), bottomBand: bottomLock, dustFlap: 0, tuckFlap: 0 },
      notes: [
        "1-part bag: single sheet wraps all four sides with one side glue flap.",
        "Place the bottom lock edge towards the press gripper (unprinted zone).",
      ],
    };
  }

  if (args.productType === "tuck_box") {
    // Box: d1 = Length (front), d2 = Width (depth), d3 = Height
    const flatW = r2(2 * d1 + 2 * d2 + a.glueFlap);
    const topBand = r2(d2 + a.tuckFlap);
    const bottomBand = r2(d2 + a.tuckFlap);
    const dustFlap = r2(d2 * 0.65);
    const flatH = r2(d3 + topBand + bottomBand);
    return {
      productType: "tuck_box",
      flatW,
      flatH,
      partsPerProduct: 1,
      widthFormula: `${r2(d1)} (Front) + ${r2(d2)} (Side) + ${r2(d1)} (Back) + ${r2(d2)} (Side) + ${r2(a.glueFlap)} (Pasting) = ${flatW}"`,
      heightFormula: `${r2(a.tuckFlap)} (Top Lip) + ${r2(d2)} (Top Lid) + ${r2(d3)} (Body H) + ${r2(d2)} (Bottom Lid) + ${r2(a.tuckFlap)} (Bottom Lip) = ${flatH}"`,
      allowanceList: [
        { key: "tuckFlap", label: "Top & Bottom Lip", valueIn: r2(a.tuckFlap) },
        { key: "glueFlap", label: "Side Pasting", valueIn: r2(a.glueFlap) },
        { key: "dustFlap", label: "Dust Flap", valueIn: dustFlap },
      ],
      panels: { d1: r2(d1), d2: r2(d2), d3: r2(d3), glueFlap: r2(a.glueFlap), topBand, bottomBand, dustFlap, tuckFlap: r2(a.tuckFlap) },
      notes: [
        "Bounding flat size for Straight / Reverse Tuck-End carton.",
        "For Reverse Tuck-End on large runs, 180-degree interlocking nesting can save 10–12% board height.",
      ],
    };
  }

  // autolock_box: d1 = Length, d2 = Width (depth), d3 = Height
  const flatW = r2(2 * d1 + 2 * d2 + a.glueFlap);
  const topBand = r2(d2 + a.tuckFlap);
  const dustFlap = r2(d2 * 0.65);
  const bottomLock =
    a.autoLockBottomOverride && a.autoLockBottomOverride > 0
      ? r2(a.autoLockBottomOverride)
      : r2(d2 * 0.75 + 0.15);
  const flatH = r2(topBand + d3 + bottomLock);
  return {
    productType: "autolock_box",
    flatW,
    flatH,
    partsPerProduct: 1,
    widthFormula: `${r2(d1)} (Front) + ${r2(d2)} (Side) + ${r2(d1)} (Back) + ${r2(d2)} (Side) + ${r2(a.glueFlap)} (Pasting) = ${flatW}"`,
    heightFormula: `${r2(a.tuckFlap)} (Top Lip) + ${r2(d2)} (Top Lid) + ${r2(d3)} (Body H) + ${bottomLock} (Auto-Lock Base) = ${flatH}"`,
    allowanceList: [
      { key: "tuckFlap", label: "Top Tuck Lip", valueIn: r2(a.tuckFlap) },
      { key: "glueFlap", label: "Side Pasting", valueIn: r2(a.glueFlap) },
      { key: "bottomLock", label: "Auto-Lock Base", valueIn: bottomLock, note: a.autoLockBottomOverride ? "custom" : "0.75×W + 0.15" },
      { key: "dustFlap", label: "Dust Flap", valueIn: dustFlap },
    ],
    panels: { d1: r2(d1), d2: r2(d2), d3: r2(d3), glueFlap: r2(a.glueFlap), topBand, bottomBand: bottomLock, dustFlap, tuckFlap: r2(a.tuckFlap) },
    notes: [
      "Auto-lock (crash-lock) bottom pre-glued at 45 degrees — base folds shut automatically.",
      "Place the unprinted auto-lock bottom towards the press gripper; pair 180-degree nesting can save ~14% height.",
    ],
  };
}