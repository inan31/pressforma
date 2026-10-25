import InfoPageShell from "@/components/info/InfoPageShell";
import { useSitePage } from "@/lib/sitePages/useSitePage";
import { useBusinessInfo } from "@/lib/businessInfo";

/** Phone / email / address cards always come from the admin "business-info" box, so every surface matches. */
export default function Contact() {
  const page = useSitePage("contact");
  const biz = useBusinessInfo();
  const list = (a: unknown, one: string) => (Array.isArray(a) && a.length ? (a as string[]) : [one]).filter(Boolean).join("\n");
  const phones = [...new Set([...(Array.isArray(biz.phones) ? biz.phones : [biz.phone]), ...(Array.isArray(biz.whatsapps) ? biz.whatsapps : [biz.whatsapp])].filter(Boolean))].join("\n");
  const fill: Record<string, string> = { Phone: phones, Mail: list(biz.emails, biz.email), MapPin: list(biz.addresses, biz.address) };
  const sections = page.sections.map((s) => (fill[s.icon] ? { ...s, body_bn: fill[s.icon], body_en: fill[s.icon] } : s));
  return <InfoPageShell page={{ ...page, sections }} />;
}
