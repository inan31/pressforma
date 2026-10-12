import { CircleHelp, ClipboardCheck, MessageCircle, WalletCards } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import pressformaLogo from "@/assets/pressforma-round-logo.png.asset.json";

const sections = [
  { icon: CircleHelp, titleBn: "সমস্যা জানান", titleEn: "Tell us what happened", bodyBn: "সমস্যার বিস্তারিত, ব্যবহৃত ই-মেইল এবং প্রয়োজনীয় প্রমাণ দিয়ে যোগাযোগ করুন।", bodyEn: "Contact us with the issue details, your account email and any relevant evidence." },
  { icon: ClipboardCheck, titleBn: "আলাদা যাচাই", titleEn: "Individual review", bodyBn: "প্রতিটি আবেদন ব্যবহারের অবস্থা, সমস্যার ধরন এবং সেবা পাওয়া গেছে কি না—এসব দেখে যাচাই করা হবে।", bodyEn: "Each request is reviewed according to service usage, the nature of the issue and whether the service was delivered." },
  { icon: WalletCards, titleBn: "ফেরতের সিদ্ধান্ত", titleEn: "Refund decision", bodyBn: "যাচাই শেষে প্রযোজ্য হলে রিফান্ড বা উপযুক্ত সমাধান জানানো হবে। নির্দিষ্ট ফল বা সময়ের আগাম নিশ্চয়তা দেওয়া হচ্ছে না।", bodyEn: "After review, we will communicate any applicable refund or suitable resolution. No outcome or processing time is guaranteed in advance." },
  { icon: MessageCircle, titleBn: "সহায়তা", titleEn: "Support", bodyBn: "দ্রুত সহায়তার জন্য +8801349241386 নম্বরে WhatsApp করুন অথবা info@printingsun.com-এ লিখুন।", bodyEn: "For support, WhatsApp +8801349241386 or email info@printingsun.com." },
];

export default function RefundPolicy() {
  const { lang } = useI18n();
  const bn = lang === "bn";
  return <div className="info-dark-page text-info-foreground">
    <section className="info-policy-hero"><div className="mx-auto max-w-5xl px-4 py-12 text-center md:py-16">
      <img src={pressformaLogo.url} alt="PressForma" className="mx-auto h-24 w-24 rounded-full object-contain shadow-xl" />
      <p className="mt-4 text-sm font-semibold text-accent">Sun Printing & Packaging</p>
      <h1 className="mt-1 text-3xl font-bold md:text-5xl">{bn ? "রিফান্ড নীতি" : "Refund Policy"}</h1>
      <p className="mx-auto mt-4 max-w-3xl leading-7 text-info-muted">{bn ? "সাবস্ক্রিপশন বা ডিজিটাল সেবায় কোনো সমস্যা হলে আমাদের জানান। আমরা প্রতিটি আবেদন ন্যায্যভাবে আলাদাভাবে যাচাই করব।" : "If you experience a problem with a subscription or digital service, contact us. Each request will be reviewed fairly on its own circumstances."}</p>
    </div></section>
    <div className="mx-auto max-w-5xl px-4 py-8 md:py-12"><div className="grid gap-5 md:grid-cols-2">{sections.map((section) => <section key={section.titleEn} className="info-dark-card">
      <div className="flex items-center gap-3"><span className="info-icon-box"><section.icon /></span><div><h2 className="text-xl font-bold">{bn ? section.titleBn : section.titleEn}</h2><p className="text-xs text-info-muted">{bn ? section.titleEn : section.titleBn}</p></div></div>
      <p className="mt-4 leading-8 text-info-muted">{bn ? section.bodyBn : section.bodyEn}</p>
    </section>)}</div></div>
  </div>;
}