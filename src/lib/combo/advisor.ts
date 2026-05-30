// Rule-based Bangla/English advice generator for the Press Tray.
// Reads ComboResult + fill suggestions, returns a friendly human sentence.

import type { ComboResult, ComboJob } from "./index";
import type { FillSuggestion } from "./suggest";
import type { CompareResult } from "./suggest";

export type Advice = {
  tone: "good" | "info" | "warn" | "error";
  title: string;
  body: string;
};

export function buildAdvice(args: {
  jobs: ComboJob[];
  result: ComboResult | null;
  fills: FillSuggestion[];
  compare: CompareResult | null;
  bn: boolean;
}): Advice {
  const { jobs, result, fills, compare, bn } = args;

  if (jobs.length === 0) {
    return {
      tone: "info",
      title: bn ? "শুরু করুন" : "Get started",
      body: bn
        ? "বাঁ পাশ থেকে একটা পণ্য টেনে এনে কাগজে ছাড়ুন, অথবা কার্ডে ট্যাপ করুন।"
        : "Drag a product from the left onto the sheet, or just tap a card.",
    };
  }

  if (!result) {
    return { tone: "info", title: "...", body: "..." };
  }

  if (result.unfitted.length > 0) {
    const names = result.unfitted.map((u) => u.jobName).join(", ");
    return {
      tone: "error",
      title: bn ? "জায়গা হচ্ছে না" : "Won't fit",
      body: bn
        ? `${names} — এই কাগজে আঁটছে না। বড় কাগজ (২৩×৩৬) ব্যবহার করুন অথবা সাইজ কমান।`
        : `${names} doesn't fit on this sheet. Pick a bigger paper (23×36) or reduce size.`,
    };
  }

  const savingPct = compare?.savingsPct ?? 0;
  const utilPct = result.utilizationPct ?? 0;

  // If there's a clear leftover that could fit another job — suggest it
  const top = fills[0];
  if (top && top.fitsPerSheet >= 1) {
    return {
      tone: "info",
      title: bn ? "আরো বাঁচানো যায়" : "Save even more",
      body: bn
        ? `এই একই ${result.totalSheets} শিটে আরো ${Math.round(top.totalFits)} টি ${top.job.name} ঢোকানো যাবে (প্রায় ${top.fitsPerSheet.toFixed(top.fitsPerSheet >= 1 ? 0 : 1)} টি/শিট)।`
        : `You can still add about ${Math.round(top.totalFits)} more ${top.job.name} on these ${result.totalSheets} sheets (~${top.fitsPerSheet.toFixed(top.fitsPerSheet >= 1 ? 0 : 1)}/sheet).`,
    };
  }

  if (savingPct >= 20) {
    return {
      tone: "good",
      title: bn ? "চমৎকার!" : "Excellent!",
      body: bn
        ? `এই combination-এ ${savingPct.toFixed(0)}% খরচ বাঁচছে। ${result.totalSheets} শিট লাগবে, কাগজ ব্যবহার ${utilPct.toFixed(0)}%।`
        : `This combo saves ${savingPct.toFixed(0)}%. Needs ${result.totalSheets} sheets, paper used ${utilPct.toFixed(0)}%.`,
    };
  }

  if (utilPct >= 75) {
    return {
      tone: "good",
      title: bn ? "ভালো হয়েছে" : "Looks good",
      body: bn
        ? `কাগজ ব্যবহার ${utilPct.toFixed(0)}% — ভালো। ${result.totalSheets} শিট লাগবে।`
        : `Paper usage ${utilPct.toFixed(0)}% — solid. ${result.totalSheets} sheets needed.`,
    };
  }

  return {
    tone: "warn",
    title: bn ? "আরো কাজ যোগ করুন" : "Add more jobs",
    body: bn
      ? `কাগজ ব্যবহার মাত্র ${utilPct.toFixed(0)}% — অনেক জায়গা ফাঁকা। আরেকটা পণ্য যোগ করলে খরচ কমবে।`
      : `Only ${utilPct.toFixed(0)}% paper used — lots of empty space. Add another product to cut cost.`,
  };
}
