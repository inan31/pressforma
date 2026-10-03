// Stage 5 — /job → /quotation bridge.
// Builds quotation lines from a JobCostResult + draft labels.
import type { QuotationLine } from "./index";
import type { JobCostResult } from "@/lib/job/cost";

export type JobBridgePayload = {
  source: "job";
  jobName: string;
  paperLabel: string;
  variantLabel: string;
  lines: QuotationLine[];
  customer?: {
    name?: string;
    phone?: string;
  };
};

export type JobBridgeMode = "single" | "multi";

export function quotationLinesFromJob(args: {
  mode: JobBridgeMode;
  cost: JobCostResult;
  paperLabel: string;
  jobName?: string;
  colorsLabel?: string;
  pieceLabel?: string;
}): QuotationLine[] {
  const { mode, cost, paperLabel, jobName, colorsLabel, pieceLabel } = args;
  if (mode === "single") {
    const j = cost.perJob[0];
    if (!j) return [];
    const parts = [
      jobName || j.name,
      colorsLabel,
      paperLabel,
      pieceLabel,
    ].filter(Boolean);
    return [
      {
        id: crypto.randomUUID(),
        description: parts.join(" — "),
        qty: j.qty,
        unitPrice: round2(j.perPiece),
      },
    ];
  }
  return cost.perJob.map((j) => {
    const parts = [j.name, colorsLabel, paperLabel].filter(Boolean);
    return {
      id: crypto.randomUUID(),
      description: parts.join(" — "),
      qty: j.qty,
      unitPrice: round2(j.perPiece),
    };
  });
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

// ── localStorage handoff ────────────────────────────────────────────────────
const BRIDGE_KEY = "pf.quotation.fromJob";

export function stashJobBridge(payload: JobBridgePayload) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(BRIDGE_KEY, JSON.stringify(payload));
  } catch {
    /* ignore */
  }
}

export function consumeJobBridge(): JobBridgePayload | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(BRIDGE_KEY);
    if (!raw) return null;
    localStorage.removeItem(BRIDGE_KEY);
    return JSON.parse(raw) as JobBridgePayload;
  } catch {
    return null;
  }
}

/** Gang part → one quotation line per job, priced by that job's share of the gang total. */
export function quotationLinesFromGang(r: import("@/lib/gang/compute").GangResult): QuotationLine[] {
  return r.cost.shares.filter((sh) => sh.pieces > 0).map((sh) => ({
    id: crypto.randomUUID(),
    description: sh.name || "—",
    qty: sh.pieces,
    unitPrice: round2(sh.perPiece),
  }));
}
