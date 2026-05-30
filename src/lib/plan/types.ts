// Smart Job Planner — unified canonical job type.
// One shape that covers Brain (single), Combo (multi), and Press Tray (layout).
// All dimensions in millimetres (mm) to stay consistent with Brain.

import type { PaperKey } from "@/lib/brain/rates";
import type { Colors, Sides } from "@/lib/brain/scenarios";

/** Optional finishing add-ons — costed in Phase 5. */
export type Finishing = {
  binding?: "none" | "stitched" | "perfect" | "spiral" | "cashmemo-book";
  /** For cash-memo / khata books: pieces per book. */
  perBook?: number;
  lamination?: "none" | "matte" | "gloss";
  spotUV?: boolean;
  foil?: boolean;
};

/** Canonical job used across Plan, Brain, Combo, and Tray. */
export type PlanJob = {
  id: string;
  name: string;
  /** Optional preset key — "cash-memo", "visiting-card", etc. */
  presetKey?: string;
  pieceW: number; // mm
  pieceH: number; // mm
  qty: number;
  bleed: number; // mm
  paper: PaperKey;
  colors: Colors;
  sides: Sides;
  rotate: boolean;
  finishing?: Finishing;
  /** When this job was added to the inbox. */
  savedAt: number;
};

/** A job in the planner inbox — same shape, added timestamp tracked. */
export type InboxJob = PlanJob;

export const DEFAULT_FINISHING: Finishing = {
  binding: "none",
  lamination: "none",
  spotUV: false,
  foil: false,
};
