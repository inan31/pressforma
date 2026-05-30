// Build numbered bilingual instruction steps from a Brain Scenario.
// Each step carries optional cost contribution for transparency.

import type { Scenario } from "@/lib/brain/scenarios";
import type { PlanJob } from "./types";
import { PAPER_LABEL } from "@/lib/brain/rates";

export type InstructionStep = {
  kind: "buy" | "cut" | "plate" | "print" | "finish" | "note";
  bn: string;
  en: string;
  costDelta?: number;
};

function bnNum(n: number): string {
  return new Intl.NumberFormat("en-US").format(Math.round(n));
}

export function buildInstruction(scenario: Scenario, job: PlanJob): InstructionStep[] {
  const steps: InstructionStep[] = [];
  const sheets = scenario.cost.fullSheetsNeeded;
  const paperLabel = PAPER_LABEL[job.paper];
  const cutFromFull = scenario.sheet.key !== "23x36";

  // 1. Buy paper
  steps.push({
    kind: "buy",
    bn: `${paperLabel.bn} — 23×36 ইঞ্চি ${bnNum(sheets)} শিট কিনুন`,
    en: `Buy ${bnNum(sheets)} sheets of ${paperLabel.en} (23×36 in)`,
    costDelta: scenario.cost.paperCost,
  });

  // 2. Cut (if pre-cut)
  if (cutFromFull) {
    const cutsPerFull = Math.max(1, Math.floor((23 * 36) / (scenario.sheet.wIn * scenario.sheet.hIn)));
    steps.push({
      kind: "cut",
      bn: `প্রতি শিট ${cutsPerFull} টুকরা (${scenario.sheet.label}) করুন`,
      en: `Cut each sheet into ${cutsPerFull} pieces (${scenario.sheet.label})`,
      costDelta: scenario.cost.cuttingCost,
    });
  }

  // 3. Plates
  const platesLine = scenario.workAndTurn
    ? `${scenario.cost.plates} plate তৈরি করুন (Work & Turn — দুই পাশ এক plate-এ)`
    : `${scenario.cost.plates} plate তৈরি করুন (${job.colors})`;
  const platesLineEn = scenario.workAndTurn
    ? `Make ${scenario.cost.plates} plate(s) — Work & Turn (one plate, both sides)`
    : `Make ${scenario.cost.plates} plate(s) for ${job.colors}`;
  steps.push({
    kind: "plate",
    bn: platesLine,
    en: platesLineEn,
    costDelta: scenario.cost.plateCost,
  });

  // 4. Print
  const press = scenario.sheet.press === "big" ? "বড় প্রেস" : "ছোট প্রেস";
  const pressEn = scenario.sheet.press === "big" ? "big press" : "small press";
  steps.push({
    kind: "print",
    bn: `${press}-এ ${bnNum(scenario.cost.totalImpressions)} impression চালান (${scenario.ups} ups/sheet${scenario.rotated ? ", rotated" : ""})`,
    en: `Run ${bnNum(scenario.cost.totalImpressions)} impressions on ${pressEn} (${scenario.ups} ups/sheet${scenario.rotated ? ", rotated" : ""})`,
    costDelta: scenario.cost.impressionCost,
  });

  // 5. Finishing placeholder (Phase 5 will price these)
  const f = job.finishing;
  if (f) {
    const bits: string[] = [];
    const bitsEn: string[] = [];
    if (f.binding && f.binding !== "none") {
      const map: Record<string, [string, string]> = {
        stitched: ["সেলাই বাঁধাই", "stitched binding"],
        perfect: ["পারফেক্ট বাঁধাই", "perfect binding"],
        spiral: ["স্পাইরাল বাঁধাই", "spiral binding"],
        "cashmemo-book": [`ক্যাশমেমো বই (${f.perBook ?? 50} পাতা/বই)`, `cash-memo book (${f.perBook ?? 50}/book)`],
      };
      const [b, e] = map[f.binding] ?? [f.binding, f.binding];
      bits.push(b);
      bitsEn.push(e);
    }
    if (f.lamination && f.lamination !== "none") {
      bits.push(f.lamination === "matte" ? "ম্যাট লেমিনেশন" : "গ্লস লেমিনেশন");
      bitsEn.push(`${f.lamination} lamination`);
    }
    if (f.spotUV) { bits.push("স্পট UV"); bitsEn.push("spot UV"); }
    if (f.foil) { bits.push("ফয়েল"); bitsEn.push("foil"); }
    if (bits.length > 0) {
      steps.push({
        kind: "finish",
        bn: `ফিনিশিং: ${bits.join(", ")}`,
        en: `Finishing: ${bitsEn.join(", ")}`,
      });
    }
  }

  return steps;
}
