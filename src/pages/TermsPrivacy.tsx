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
  const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  return <>
    <nav className="sticky top-14 z-20 border-y-2 border-border bg-background/95 backdrop-blur"><div className="mx-auto flex max-w-5xl flex-wrap justify-center gap-2 px-4 py-2">
      {[["terms-top", "শর্তাবলি"], ["privacy", "গোপনীয়তা"], ["refund", "রিফান্ড নীতি"]].map(([id, t]) => <button key={id} type="button" onClick={() => id === "terms-top" ? window.scrollTo({ top: 0, behavior: "smooth" }) : id === "privacy" ? (Array.from(document.querySelectorAll("section")).find(el => /গোপনীয়|Privacy/i.test(el.querySelector("h2,h3")?.textContent ?? ""))?.scrollIntoView({ behavior: "smooth" })) : go(id)} className="rounded-full border-2 border-navbar/30 px-4 py-1.5 text-sm font-bold hover:border-navbar hover:bg-navbar/5">{t}</button>)}
    </div></nav>
    <InfoPageShell page={page} /><RefundPolicy id="refund" />
  </>;
}
