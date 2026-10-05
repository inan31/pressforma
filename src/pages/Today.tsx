import { useI18n } from "@/lib/i18n";
import TodayPanel from "@/components/orders/TodayPanel";

export default function Today() {
  const { lang } = useI18n();
  return <TodayPanel bn={lang === "bn"} full />;
}
