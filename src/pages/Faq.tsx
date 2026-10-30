import { Helmet } from "react-helmet-async";
import { useI18n } from "@/lib/i18n";
import InfoPageShell from "@/components/info/InfoPageShell";
import { useSitePage } from "@/lib/sitePages/useSitePage";
import { SITE_URL } from "@/lib/seo";

/** Public FAQ page: wording comes from the editable "faq" site page. */
export default function Faq() {
  const { lang } = useI18n();
  const bn = lang !== "en";
  const page = useSitePage("faq");
  const ld = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: page.sections.map((s) => ({
      "@type": "Question",
      name: (bn ? s.title_bn : s.title_en).replace(/^\d+\.\s*/, ""),
      acceptedAnswer: { "@type": "Answer", text: bn ? s.body_bn : s.body_en },
    })),
  };
  return (
    <>
      <Helmet>
        <script type="application/ld+json">{JSON.stringify({ ...ld, url: SITE_URL + "/faq" })}</script>
      </Helmet>
      <InfoPageShell page={page} />
    </>
  );
}
