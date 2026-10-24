import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import InfoPageShell from "@/components/info/InfoPageShell";
import { useSitePage } from "@/lib/sitePages/useSitePage";

/** One combined page: terms, privacy and refund sections live in the single "terms" site page. */
export default function TermsPrivacy() {
  const { hash } = useLocation();
  const page = useSitePage("terms");
  useEffect(() => {
    if (hash !== "#refund") return;
    const i = page.sections.findIndex(s => /রিফান্ড|ফেরত|refund/i.test(`${s.title_bn} ${s.title_en}`));
    if (i < 0) return;
    const frame = requestAnimationFrame(() => document.getElementById(`s${i}`)?.scrollIntoView());
    return () => cancelAnimationFrame(frame);
  }, [hash, page]);
  return <InfoPageShell page={page} />;
}
