import { useLocation } from "react-router-dom";
import { HelpCircle } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { openAskAi } from "@/lib/ai/askAiBus";
import { placeFor } from "@/lib/tutorials";

type Props = {
  /** Short tip text in English */
  en: string;
  /** Short tip text in Bangla */
  bn: string;
  /** Optional section anchor on /manual (e.g. "two-sided", "gripper-margin") */
  anchor?: string;
  /** Optional compact button label */
  labelEn?: string;
  labelBn?: string;
};

function promptForTip(anchor: string | undefined, isBn: boolean, fallbackEn: string, fallbackBn: string): string {
  if (anchor === "two-sided") {
    return isBn
      ? "দুই পাশ ছাপার Sheetwise, Work-and-Turn আর Work-and-Tumble (2-Gripper) সহজভাবে ছবিসহ বুঝিয়ে দাও"
      : "Explain Sheetwise, Work-and-Turn, and Work-and-Tumble (2-Gripper) simply with diagrams";
  }
  if (anchor === "gripper-margin") {
    return isBn
      ? "গ্রিপার, ব্লিড, সেফটি মার্জিন ও ডাই-কাটিং গ্যাপ সহজভাবে ছবিসহ বুঝিয়ে দাও"
      : "Explain gripper margin, bleed, safety zone, and die-cutting gap with a diagram";
  }
  if (anchor === "gang-run") {
    return isBn
      ? "এক শিটে অনেক কাজ (Auto Layout / Gang-Run)-এ দুই পাশ ছাপা কীভাবে কাজ করে?"
      : "How does two-sided printing work in Auto Layout / Gang-Run?";
  }
  if (anchor === "book-forma") {
    return isBn
      ? "বই ও ম্যাগাজিনের ফর্মা (4/8/16/32 পৃষ্ঠা) ও Page Creep সহজভাবে বুঝিয়ে দাও"
      : "Explain book & magazine signatures (formas) and page creep simply";
  }
  if (anchor === "cutting-grain") {
    return isBn
      ? "কাগজ কাটিং, শিট সাইজ ও গ্রেইন ডিরেকশন (Grain Direction) সহজভাবে বুঝিয়ে দাও"
      : "Explain sheet cutting and paper grain direction simply";
  }
  if (anchor === "costing") {
    return isBn
      ? "অফসেট প্রিন্টিংয়ে প্লেট ও ছাপার (হাজার) হিসাব কীভাবে হয়?"
      : "How are CTP plate and offset printing (per 1,000) charges calculated?";
  }
  return isBn ? `এই বিষয়টি সহজভাবে বুঝিয়ে দাও: ${fallbackBn}` : `Explain this clearly: ${fallbackEn}`;
}

/** Compact press tip button that opens PressForma AI directly with an illustrated explanation. */
export default function LayoutTip({ en, bn, anchor, labelEn = "Tip", labelBn = "টিপস" }: Props) {
  const { lang } = useI18n();
  const isBn = lang === "bn";
  const loc = useLocation();
  const pageContext = placeFor(loc.pathname, loc.search) ?? undefined;

  return (
    <button
      type="button"
      data-ro-ok
      onClick={() =>
        openAskAi({
          pageContext,
          initialPrompt: promptForTip(anchor, isBn, en, bn),
          autoSend: true,
        })
      }
      className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/5 px-2 py-0.5 text-[11px] font-semibold text-primary hover:bg-primary/10 transition-colors align-middle"
      title={isBn ? "এআই থেকে সহজ ব্যাখ্যা দেখুন" : "Ask AI for a clear explanation"}
    >
      <HelpCircle className="h-3 w-3 shrink-0" />
      <span>{isBn ? labelBn : labelEn}</span>
    </button>
  );
}