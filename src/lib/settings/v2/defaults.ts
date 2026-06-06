// Stage 2 — Seed defaults for v2 settings.

import type { AppSettingsV2, Machine, PaperRow, BoardRow, MiscSettings } from "./types";

const newId = (p: string) => `${p}-${Math.random().toString(36).slice(2, 7)}`;

export const DEFAULT_PAPERS: PaperRow[] = [
  { id: newId("p"), nameBn: "অফসেট", nameEn: "Offset", gsm: 60, pricePerRim: 650 },
  { id: newId("p"), nameBn: "অফসেট", nameEn: "Offset", gsm: 70, pricePerRim: 750 },
  { id: newId("p"), nameBn: "অফসেট", nameEn: "Offset", gsm: 80, pricePerRim: 850 },
  { id: newId("p"), nameBn: "অফসেট", nameEn: "Offset", gsm: 100, pricePerRim: 1050 },
  { id: newId("p"), nameBn: "অফসেট", nameEn: "Offset", gsm: 120, pricePerRim: 1250 },
  { id: newId("p"), nameBn: "আর্ট পেপার", nameEn: "Art Paper", gsm: 80, pricePerRim: 1150 },
  { id: newId("p"), nameBn: "আর্ট পেপার", nameEn: "Art Paper", gsm: 100, pricePerRim: 1350 },
  { id: newId("p"), nameBn: "আর্ট পেপার", nameEn: "Art Paper", gsm: 120, pricePerRim: 1550 },
  { id: newId("p"), nameBn: "আর্ট পেপার", nameEn: "Art Paper", gsm: 150, pricePerRim: 1850 },
  { id: newId("p"), nameBn: "আর্ট কার্ড", nameEn: "Art Card", gsm: 230, pricePerRim: 2650 },
  { id: newId("p"), nameBn: "আর্ট কার্ড", nameEn: "Art Card", gsm: 250, pricePerRim: 2900 },
  { id: newId("p"), nameBn: "আর্ট কার্ড", nameEn: "Art Card", gsm: 300, pricePerRim: 3400 },
  { id: newId("p"), nameBn: "আর্ট কার্ড", nameEn: "Art Card", gsm: 350, pricePerRim: 3950 },
  { id: newId("p"), nameBn: "নিউজপ্রিন্ট", nameEn: "Newsprint", gsm: 45, pricePerRim: 480 },
  { id: newId("p"), nameBn: "নিউজপ্রিন্ট", nameEn: "Newsprint", gsm: 55, pricePerRim: 580 },
];

export const DEFAULT_BOARDS: BoardRow[] = [
  { id: newId("b"), nameBn: "ডুপ্লেক্স বোর্ড", nameEn: "Duplex Board", gsm: 250, wIn: 31.5, hIn: 41.5, pricePerSheet: 14 },
  { id: newId("b"), nameBn: "ডুপ্লেক্স বোর্ড", nameEn: "Duplex Board", gsm: 300, wIn: 31.5, hIn: 41.5, pricePerSheet: 18 },
  { id: newId("b"), nameBn: "ডুপ্লেক্স বোর্ড", nameEn: "Duplex Board", gsm: 350, wIn: 31.5, hIn: 41.5, pricePerSheet: 22 },
  { id: newId("b"), nameBn: "ডুপ্লেক্স বোর্ড", nameEn: "Duplex Board", gsm: 300, wIn: 29, hIn: 41, pricePerSheet: 16 },
  { id: newId("b"), nameBn: "সুইডিশ বোর্ড", nameEn: "Swedish Board", gsm: 250, wIn: 28, hIn: 44, pricePerSheet: 28 },
  { id: newId("b"), nameBn: "সুইডিশ বোর্ড", nameEn: "Swedish Board", gsm: 300, wIn: 28, hIn: 44, pricePerSheet: 34 },
];

export const DEFAULT_MACHINES: [Machine, Machine, Machine, Machine] = [
  { id: "gto",          nameBn: "জিটিও",          nameEn: "GTO",           maxWIn: 14, maxHIn: 20, plateWIn: 13.5, plateHIn: 19.5, platePrice: 180, per1000Impression: 250, minRunCharge: 500 },
  { id: "short-demai",  nameBn: "শর্ট ডিমাই",     nameEn: "Short Demai",   maxWIn: 15, maxHIn: 21, plateWIn: 14.5, plateHIn: 20.5, platePrice: 200, per1000Impression: 280, minRunCharge: 600 },
  { id: "demai",        nameBn: "ডিমাই",          nameEn: "Demai",         maxWIn: 18, maxHIn: 23, plateWIn: 17.5, plateHIn: 22.5, platePrice: 220, per1000Impression: 300, minRunCharge: 700 },
  { id: "double-demai", nameBn: "ডাবল ডিমাই",     nameEn: "Double Demai",  maxWIn: 23, maxHIn: 36, plateWIn: 22.5, plateHIn: 35.5, platePrice: 380, per1000Impression: 600, minRunCharge: 1000 },
];

export const DEFAULT_MISC: MiscSettings = {
  cuttingPerCut: 50,
  laminationMattePerSqft: 2.0,
  laminationGlossPerSqft: 1.5,
  makereadyWastage: 100,
  runWastagePct: 0.03,
  defaultProfitPct: 20,
  defaultVatPct: 0,
  carrying: 300,
};

export const DEFAULT_SETTINGS_V2: AppSettingsV2 = {
  version: 2,
  papers: DEFAULT_PAPERS,
  boards: DEFAULT_BOARDS,
  machines: DEFAULT_MACHINES,
  misc: DEFAULT_MISC,
};
