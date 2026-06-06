// Stage 2 — Migrate legacy localStorage (v1 Rates) into v2 settings.
// One-time, idempotent, with backup for rollback.

import type { AppSettingsV2, PaperRow, BoardRow } from "./types";
import { DEFAULT_SETTINGS_V2 } from "./defaults";
import { V2_KEY, saveV2 } from "./store";

const V1_RATES_KEY = "pf.rates";
const V1_BACKUP_KEY = "pf.settings.v1.backup";
const MIGRATION_FLAG = "pf.settings.v2.migrated";

const newId = (p: string) => `${p}-${Math.random().toString(36).slice(2, 7)}`;

// Heuristic Bengali label for migrated paper families
function bnName(family: string): string {
  const map: Record<string, string> = {
    offset: "অফসেট",
    "art-paper": "আর্ট পেপার",
    "art-card": "আর্ট কার্ড",
    "glossy-matt": "গ্লসি ম্যাট",
    sticker: "স্টিকার",
    "color-paper": "কালার পেপার",
    leadger: "লেজার পেপার",
    carbon: "কার্বন",
    "solid-card": "সলিড কার্ড",
    "amboss-card": "এম্বস কার্ড",
    newsprint: "নিউজপ্রিন্ট",
  };
  return map[family] ?? family;
}

const BOARD_FAMILY_IDS = new Set(["duplex-board", "swedish-board", "linar-paper"]);

function migrateFromV1(v1: any): AppSettingsV2 {
  const papers: PaperRow[] = [];
  const boards: BoardRow[] = [];

  // Papers / boards from customPaperCatalog with prices grid
  const catalog: any[] = Array.isArray(v1?.customPaperCatalog) ? v1.customPaperCatalog : [];
  for (const fam of catalog) {
    const isBoard = BOARD_FAMILY_IDS.has(fam.id);
    const gsmList: number[] = Array.isArray(fam.gsm) ? fam.gsm : [];
    const sizes: any[] = Array.isArray(fam.sizes) ? fam.sizes : [];

    if (isBoard) {
      for (const sz of sizes) {
        const wIn = Number(sz.wIn) || 0;
        const hIn = Number(sz.hIn) || 0;
        if (!wIn || !hIn) continue;
        for (const gsm of gsmList) {
          const price = Number(sz?.prices?.[gsm]) || 0;
          if (price <= 0) continue;
          boards.push({
            id: newId("b"),
            nameBn: fam.name_bn || bnName(fam.id),
            nameEn: fam.name_en || fam.id,
            gsm,
            wIn,
            hIn,
            pricePerSheet: price,
          });
        }
      }
    } else {
      // Paper: one row per gsm (use the per-rim equivalent from any size)
      // Heuristic: take first size's price for gsm, convert sheet-price → per-rim if needed.
      // Old `customPaperCatalog[sz].prices[gsm]` is per-sheet at that size.
      for (const gsm of gsmList) {
        let perSheet = 0;
        for (const sz of sizes) {
          const p = Number(sz?.prices?.[gsm]) || 0;
          if (p > 0) { perSheet = p; break; }
        }
        if (perSheet <= 0) continue;
        papers.push({
          id: newId("p"),
          nameBn: fam.name_bn || bnName(fam.id),
          nameEn: fam.name_en || fam.id,
          gsm,
          pricePerRim: Math.round(perSheet * 500), // sheet → rim (500 sheets)
        });
      }
    }
  }

  // Fallback: hardcoded v1.paper map (8 fixed keys) — only used if catalog gave nothing
  if (papers.length === 0 && v1?.paper) {
    const map: Record<string, { bn: string; en: string; gsm: number }> = {
      "offset-80":    { bn: "অফসেট", en: "Offset", gsm: 80 },
      "art-100":      { bn: "আর্ট পেপার", en: "Art Paper", gsm: 100 },
      "art-120":      { bn: "আর্ট পেপার", en: "Art Paper", gsm: 120 },
      "art-card-230": { bn: "আর্ট কার্ড", en: "Art Card", gsm: 230 },
      "art-card-250": { bn: "আর্ট কার্ড", en: "Art Card", gsm: 250 },
      "art-card-300": { bn: "আর্ট কার্ড", en: "Art Card", gsm: 300 },
    };
    for (const [k, v] of Object.entries(v1.paper)) {
      const m = map[k];
      if (!m) continue;
      const perSheet = Number(v) || 0;
      if (perSheet <= 0) continue;
      papers.push({
        id: newId("p"),
        nameBn: m.bn, nameEn: m.en, gsm: m.gsm,
        pricePerRim: Math.round(perSheet * 500),
      });
    }
  }

  // Machines: map customTiers onto 4 fixed slots
  const tiers: any[] = Array.isArray(v1?.customTiers) ? v1.customTiers : [];
  const seed = DEFAULT_SETTINGS_V2.machines;
  const matched = seed.map((m) => {
    const found = tiers.find((t) => {
      const id = String(t?.id || "").toLowerCase();
      if (m.id === "gto" && id === "gto") return true;
      if (m.id === "short-demai" && (id === "short-demai" || id === "dc")) return true;
      if (m.id === "demai" && id === "demai") return true;
      if (m.id === "double-demai" && (id === "double-demai" || id === "double_demai")) return true;
      return false;
    });
    if (!found) return m;
    return {
      ...m,
      platePrice: Number(found.platePrice) || m.platePrice,
      per1000Impression: Number(found.printPer1000) || m.per1000Impression,
      maxWIn: Number(found.maxWIn) || m.maxWIn,
      maxHIn: Number(found.maxHIn) || m.maxHIn,
    };
  }) as AppSettingsV2["machines"];

  return {
    version: 2,
    papers: papers.length ? papers : DEFAULT_SETTINGS_V2.papers,
    boards: boards.length ? boards : DEFAULT_SETTINGS_V2.boards,
    machines: matched,
    misc: {
      ...DEFAULT_SETTINGS_V2.misc,
      cuttingPerCut: Number(v1?.cutting) || DEFAULT_SETTINGS_V2.misc.cuttingPerCut,
      laminationMattePerSqft: Number(v1?.finishing?.laminationMatte) || DEFAULT_SETTINGS_V2.misc.laminationMattePerSqft,
      laminationGlossPerSqft: Number(v1?.finishing?.laminationGloss) || DEFAULT_SETTINGS_V2.misc.laminationGlossPerSqft,
      makereadyWastage: Number(v1?.makereadyWastage) || DEFAULT_SETTINGS_V2.misc.makereadyWastage,
      runWastagePct: Number(v1?.runWastagePct) || DEFAULT_SETTINGS_V2.misc.runWastagePct,
      defaultProfitPct: Number(v1?.margins?.defaultProfitPct) || DEFAULT_SETTINGS_V2.misc.defaultProfitPct,
      defaultVatPct: Number(v1?.margins?.defaultVatPct) || DEFAULT_SETTINGS_V2.misc.defaultVatPct,
      carrying: Number(v1?.finishing?.carrying) || DEFAULT_SETTINGS_V2.misc.carrying,
    },
  };
}

/** Run once at boot. Safe to call multiple times. */
export function runMigrationV2(): void {
  if (typeof window === "undefined") return;
  try {
    if (localStorage.getItem(MIGRATION_FLAG) === "done") return;
    if (localStorage.getItem(V2_KEY)) {
      localStorage.setItem(MIGRATION_FLAG, "done");
      return;
    }
    const rawV1 = localStorage.getItem(V1_RATES_KEY);
    if (rawV1) {
      // Always backup before transforming
      if (!localStorage.getItem(V1_BACKUP_KEY)) {
        localStorage.setItem(V1_BACKUP_KEY, rawV1);
      }
      try {
        const v1 = JSON.parse(rawV1);
        const next = migrateFromV1(v1);
        saveV2(next);
      } catch {
        saveV2(DEFAULT_SETTINGS_V2);
      }
    } else {
      saveV2(DEFAULT_SETTINGS_V2);
    }
    localStorage.setItem(MIGRATION_FLAG, "done");
  } catch {
    /* migration is best-effort */
  }
}

/** True if a v1 backup is sitting in storage (Restore button visible). */
export function hasV1Backup(): boolean {
  if (typeof window === "undefined") return false;
  return !!localStorage.getItem(V1_BACKUP_KEY);
}

/** Restore: wipe v2, copy backup back to pf.rates, clear migration flag. */
export function restoreV1Backup(): void {
  if (typeof window === "undefined") return;
  const backup = localStorage.getItem(V1_BACKUP_KEY);
  if (!backup) return;
  localStorage.setItem(V1_RATES_KEY, backup);
  localStorage.removeItem(V2_KEY);
  localStorage.removeItem(MIGRATION_FLAG);
  window.dispatchEvent(new CustomEvent("pf:settings-v2-changed"));
}

export { V1_BACKUP_KEY, V1_RATES_KEY, MIGRATION_FLAG };
