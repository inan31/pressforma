import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import InfoPageShell from "@/components/info/InfoPageShell";
import { useSitePage } from "@/lib/sitePages/useSitePage";
import RefundPolicy from "./RefundPolicy";

export default function TermsPrivacy() {
  const { hash } = useLocation();
  const page = useSitePage("terms");
  useEffect(() => {
    if (hash !== "#refund") return;
    const frame = requestAnimationFrame(() => document.getElementById("refund")?.scrollIntoView());
    return () => cancelAnimationFrame(frame);
  }, [hash]);
  return <><InfoPageShell page={page} /><RefundPolicy id="refund" /></>;
}
