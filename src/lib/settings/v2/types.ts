// Stage 2 — Simplified Settings v2 types.
// Independent of legacy Rates shape. Migration maps old → new (one-way).

export type PaperRow = {
  id: string;
  nameBn: string;
  nameEn: string;
  gsm: number;
  /** ৳ per rim (500 sheets at 23×36 reference) */
  pricePerRim: number;
};

export type BoardRow = {
  id: string;
  nameBn: string;
  nameEn: string;
  gsm: number;
  wIn: number;
  hIn: number;
  /** ৳ per single sheet */
  pricePerSheet: number;
};

export type MachineId = "gto" | "demai" | "double-demai" | string;

export type Machine = {
  id: MachineId;
  nameBn: string;
  nameEn: string;
  /** Max paper sheet that fits the machine (inches) */
  maxWIn: number;
  maxHIn: number;
  /** Plate size (inches) */
  plateWIn: number;
  plateHIn: number;
  /** ৳ per plate */
  platePrice: number;
  /** ৳ per 1000 impressions */
  per1000Impression: number;
  /** ৳ minimum charge per run */
  minRunCharge: number;
};

export type MiscSettings = {
  cuttingPerCut: number;
  laminationMattePerSqft: number;
  laminationGlossPerSqft: number;
  makereadyWastage: number;   // sheets wasted at setup
  runWastagePct: number;      // fraction (0.03 = 3%)
  defaultProfitPct: number;
  defaultVatPct: number;
  carrying: number;           // ৳ per job
};

export type AppSettingsV2 = {
  version: 2;
  papers: PaperRow[];
  boards: BoardRow[];
  machines: Machine[]; // variable length (typically 3: GTO, Demai, Double Demai)
  misc: MiscSettings;
};
