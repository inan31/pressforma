// Phase 5 — Finishing cost calculator.
// Pure function: rates + finishing selection + sheet count → itemized cost.

import type { Finishing } from "./types";
import type { Rates } from "@/lib/brain/rates";

export type FinishingLine = {
  kind: "lamination" | "spotUV" | "foil" | "binding" | "packaging" | "carrying";
  bn: string;
  en: string;
  cost: number;
};

export type FinishingCost = {
  total: number;
  lines: FinishingLine[];
};

export type BindingRates = {
  stitched: number;
  perfect: number;
  spiral: number;
  cashmemoBook: number;
};

export const DEFAULT_BINDING_RATES: BindingRates = {
  stitched: 200,
  perfect: 12,
  spiral: 15,
  cashmemoBook: 5,
};

function fmt(n: number): string {
  return Math.round(n).toLocaleString("en-US");
}

export function calcFinishingCost(args: {
  finishing: Finishing | undefined;
  qty: number;
  sheetsToRun: number;
  rates: Rates;
  skipOperational?: boolean;
}): FinishingCost {
  const { finishing, qty, sheetsToRun, rates, skipOperational } = args;
  const f = finishing ?? {};
  const fin = rates.finishing;
  const binding = (rates as Rates & { bindingRates?: BindingRates }).bindingRates ?? DEFAULT_BINDING_RATES;
  const lines: FinishingLine[] = [];

  // Lamination
  if (f.lamination === "matte") {
    const cost = sheetsToRun * fin.laminationMatte;
    lines.push({
      kind: "lamination",
      bn: `ম্যাট লেমিনেশন (${fmt(sheetsToRun)} শিট × ৳${fin.laminationMatte})`,
      en: `Matte lamination (${fmt(sheetsToRun)} sheets × ৳${fin.laminationMatte})`,
      cost,
    });
  } else if (f.lamination === "gloss") {
    const cost = sheetsToRun * fin.laminationGloss;
    lines.push({
      kind: "lamination",
      bn: `গ্লস লেমিনেশন (${fmt(sheetsToRun)} শিট × ৳${fin.laminationGloss})`,
      en: `Gloss lamination (${fmt(sheetsToRun)} sheets × ৳${fin.laminationGloss})`,
      cost,
    });
  }

  // Spot UV
  if (f.spotUV) {
    const cost = fin.spotUvSetup + sheetsToRun * fin.spotUv;
    lines.push({
      kind: "spotUV",
      bn: `স্পট UV (সেটআপ ৳${fmt(fin.spotUvSetup)} + ${fmt(sheetsToRun)} শিট × ৳${fin.spotUv})`,
      en: `Spot UV (setup ৳${fmt(fin.spotUvSetup)} + ${fmt(sheetsToRun)} sheets × ৳${fin.spotUv})`,
      cost,
    });
  }

  // Foil
  if (f.foil) {
    const cost = fin.foilSetup + sheetsToRun * fin.foil;
    lines.push({
      kind: "foil",
      bn: `ফয়েল (সেটআপ ৳${fmt(fin.foilSetup)} + ${fmt(sheetsToRun)} শিট × ৳${fin.foil})`,
      en: `Foil (setup ৳${fmt(fin.foilSetup)} + ${fmt(sheetsToRun)} sheets × ৳${fin.foil})`,
      cost,
    });
  }

  // Binding
  if (f.binding && f.binding !== "none") {
    const perBook = Math.max(1, f.perBook ?? 50);
    const books = Math.ceil(qty / perBook);
    if (f.binding === "stitched") {
      lines.push({
        kind: "binding",
        bn: `সেলাই বাঁধাই (flat)`,
        en: `Stitched binding (flat)`,
        cost: binding.stitched,
      });
    } else if (f.binding === "perfect") {
      lines.push({
        kind: "binding",
        bn: `পারফেক্ট বাঁধাই (${fmt(books)} বই × ৳${binding.perfect})`,
        en: `Perfect binding (${fmt(books)} books × ৳${binding.perfect})`,
        cost: books * binding.perfect,
      });
    } else if (f.binding === "spiral") {
      lines.push({
        kind: "binding",
        bn: `স্পাইরাল বাঁধাই (${fmt(books)} বই × ৳${binding.spiral})`,
        en: `Spiral binding (${fmt(books)} books × ৳${binding.spiral})`,
        cost: books * binding.spiral,
      });
    } else if (f.binding === "cashmemo-book") {
      lines.push({
        kind: "binding",
        bn: `ক্যাশমেমো বই (${fmt(books)} বই × ৳${binding.cashmemoBook}, ${perBook} পাতা/বই)`,
        en: `Cash-memo book (${fmt(books)} books × ৳${binding.cashmemoBook}, ${perBook}/book)`,
        cost: books * binding.cashmemoBook,
      });
    }
  }

  // Operational (always)
  if (!skipOperational) {
    const packs = Math.ceil(qty / 100);
    const packCost = packs * fin.packagingPer100;
    lines.push({
      kind: "packaging",
      bn: `প্যাকেজিং (${fmt(packs)} × ১০০ পিস)`,
      en: `Packaging (${fmt(packs)} × 100 pcs)`,
      cost: packCost,
    });
    lines.push({
      kind: "carrying",
      bn: `ক্যারিয়িং`,
      en: `Carrying`,
      cost: fin.carrying,
    });
  }

  const total = lines.reduce((s, l) => s + l.cost, 0);
  return { total, lines };
}
