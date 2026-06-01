// WhatsApp quote export — turns a combo plan into a Bangla-formatted message.

import type { ComboResult } from "@/lib/combo";
import { PAPER_LABEL, type PaperKey } from "@/lib/brain/rates";

const CONTACT = "8801349241386";

const tk = (n: number) => `৳${Math.round(n).toLocaleString("en-US")}`;

export function buildComboWhatsAppText(opts: {
  result: ComboResult;
  paperKey: PaperKey;
  bn: boolean;
}): string {
  const { result, paperKey, bn } = opts;
  const paperName = PAPER_LABEL[paperKey][bn ? "bn" : "en"];
  const stockLabel = result.chosenStock.label ||
    `${result.chosenStock.w}×${result.chosenStock.h}″`;

  const lines: string[] = [];
  lines.push(bn ? "🖨️ কম্বো প্লেট কোটেশন" : "🖨️ Combo Plate Quote");
  lines.push(bn ? `কাগজ: ${paperName} · ${stockLabel}` : `Paper: ${paperName} · ${stockLabel}`);
  lines.push(bn ? `মোট জব: ${result.perJob.length}` : `Total jobs: ${result.perJob.length}`);
  lines.push("");

  result.perJob.forEach((pj, i) => {
    const sizeLabel = `${pj.job.pieceW}×${pj.job.pieceH}″`;
    const num = bn ? `${i + 1}.` : `${i + 1}.`;
    lines.push(`${num} ${pj.job.name} — ${sizeLabel} × ${pj.job.qty} pcs`);
    if (pj.unitCost > 0) {
      lines.push(
        bn
          ? `   প্রতি পিস: ${tk(pj.unitCost * 100) === "৳0" ? `৳${pj.unitCost.toFixed(2)}` : `৳${pj.unitCost.toFixed(2)}`}`
          : `   Per piece: ৳${pj.unitCost.toFixed(2)}`
      );
    }
    lines.push("");
  });

  if (result.totalRunCost) {
    lines.push(
      bn ? `মোট খরচ: ${tk(result.totalRunCost)}` : `Total cost: ${tk(result.totalRunCost)}`
    );
  }
  lines.push(bn ? `যোগাযোগ: +${CONTACT}` : `Contact: +${CONTACT}`);

  return lines.join("\n");
}

export function openWhatsApp(text: string) {
  const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
  window.open(url, "_blank", "noopener");
}
