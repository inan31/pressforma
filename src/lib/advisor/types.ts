// Smart Press Advisor — types.
// All sheet/piece dimensions in INCHES (industry standard locally).

import type { PaperKey } from "@/lib/brain/rates";
import type { Colors, Sides } from "@/lib/brain/scenarios";

export type AdvisorInput = {
  productId: string;       // preset id (cash-memo, visiting-card, custom, ...)
  variantId?: string;      // optional — if preset has multiple sizes
  paper: PaperKey;
  pieceWIn?: number;       // overrides variant when productId="custom"
  pieceHIn?: number;
  qty: number;
  colors: Colors;
  sides: Sides;
  bleedIn?: number;        // default 0.12" (~3mm)
};

export type CandidateStage = {
  kind: "buy" | "cut" | "print" | "finalcut";
  bn: string;
  en: string;
};

export type CandidatePlan = {
  id: string;

  // Input echo
  variantLabel: string;
  pieceWIn: number;
  pieceHIn: number;

  // Decisions
  fullSheetWIn: number;
  fullSheetHIn: number;
  fullSheetLabel: string;

  pressSheetWIn: number;
  pressSheetHIn: number;
  cutsFromFull: number;       // 1, 2, 4, 8 …

  tierId: string;
  tierNameBn: string;
  tierNameEn: string;

  ups: number;
  rotated: boolean;
  plates: number;

  // Counts
  sheetsToRun: number;
  fullSheetsBought: number;
  wastageSheets: number;

  // Cost components (BDT)
  paperCost: number;
  plateCost: number;
  impressionCost: number;
  cuttingCost: number;
  total: number;
  perPiece: number;

  // Narrative
  stages: CandidateStage[];
  notes: string[];
  warnings: string[];
};

export type AdvisorResult = {
  input: AdvisorInput;
  best: CandidatePlan | null;
  alternatives: CandidatePlan[]; // up to 3, sorted by total asc, excludes best
  rejected: number;              // candidates that didn't fit any tier
  reasoning: string;
};
