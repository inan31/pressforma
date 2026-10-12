import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight, BookOpen, Box, BriefcaseBusiness, Calculator, CheckCircle2,
  FileText, History, Inbox, Layers3, LayoutGrid, MessageCircle,
  NotebookTabs, PackageCheck, Printer, ReceiptText, Scissors, ShieldCheck,
  Sparkles, Store, Tags, TimerReset, UsersRound, WalletCards, Zap,
} from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import {
  Accordion, AccordionContent, AccordionItem, AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Carousel, CarouselApi, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious,
} from "@/components/ui/carousel";
import { cn } from "@/lib/utils";

const tools = [
  { icon: Inbox, to: "/job?mode=single", bn: "একক জব", en: "Single Job", tone: "bg-primary/10 text-primary" },
  { icon: Layers3, to: "/job?mode=many", bn: "এক শিটে অনেক কাজ", en: "Many Jobs", tone: "bg-accent/10 text-accent" },
  { icon: LayoutGrid, to: "/job?mode=auto", bn: "অটো গ্যাং", en: "Auto Gang", tone: "bg-success/10 text-success" },
  { icon: BookOpen, to: "/job?mode=magazine", bn: "ম্যাগাজিন ও বই", en: "Magazine & Book", tone: "bg-warning/10 text-warning" },
  { icon: NotebookTabs, to: "/job?mode=diary", bn: "নোটবুক ও ডায়েরি", en: "Notebook & Diary", tone: "bg-piece/10 text-piece" },
  { icon: Box, to: "/job?mode=box", bn: "বক্স ও কার্টন", en: "Box & Carton", tone: "bg-combo/10 text-combo" },
  { icon: Scissors, to: "/cutting", bn: "পেপার কাটিং", en: "Paper Cutting", tone: "bg-rough/10 text-rough" },
  { icon: ReceiptText, to: "/quotation", bn: "কোটেশন ও PDF", en: "Quotation & PDF", tone: "bg-primary/10 text-primary" },
  { icon: History, to: "/quotes", bn: "সেভড হিসাব", en: "Saved Work", tone: "bg-accent/10 text-accent" },
  { icon: WalletCards, to: "/orders", bn: "টাকার খাতা", en: "Work Ledger", tone: "bg-success/10 text-success" },
];

const banners = [
  { icon: Calculator, kickerBn: "দ্রুত ও পরিষ্কার হিসাব", kickerEn: "Clear costing", titleBn: "কাগজ থেকে লাভ—পুরো জবের হিসাব", titleEn: "From paper to profit — complete job costing", bodyBn: "কাগজ, প্লেট, প্রিন্ট, কাটিং, পেস্টিং ও বাড়তি খরচ একসঙ্গে দেখুন।", bodyEn: "Paper, plate, print, cutting, pasting and extra costs in one place.", to: "/job", ctaBn: "হিসাব শুরু করুন", ctaEn: "Start calculating" },
  { icon: LayoutGrid, kickerBn: "একই শিটে বেশি কাজ", kickerEn: "Plan more on one sheet", titleBn: "Auto Gang নিজেই সাশ্রয়ী প্ল্যান খুঁজবে", titleEn: "Auto Gang finds an efficient print plan", bodyBn: "কাজের সাইজ ও সংখ্যা দিন—শিট, মেশিন এবং ভাগ করা খরচ পরিষ্কারভাবে দেখুন।", bodyEn: "Enter sizes and quantities to compare sheets, machines and shared costs.", to: "/job?mode=auto", ctaBn: "Auto Gang খুলুন", ctaEn: "Open Auto Gang" },
  { icon: BookOpen, kickerBn: "পৃষ্ঠা থেকে ফর্মা", kickerEn: "Pages to formas", titleBn: "ম্যাগাজিন, বই ও নোটবুকের পূর্ণ লে-আউট", titleEn: "Complete layouts for magazines, books and notebooks", bodyBn: "B2B ও Jury তুলনা, মেশিন নির্বাচন, পৃষ্ঠা বসানো, কাটিং নির্দেশনা ও PDF।", bodyEn: "Compare B2B and Jury, machines, page placement, cutting and PDF output.", to: "/job?mode=magazine", ctaBn: "বইয়ের হিসাব করুন", ctaEn: "Calculate a book" },
  { icon: FileText, kickerBn: "দাম দিন আত্মবিশ্বাসে", kickerEn: "Quote with confidence", titleBn: "হিসাব থেকে সুন্দর কোটেশন ও PDF", titleEn: "Turn your costing into a clear quotation", bodyBn: "গ্রাহকের তথ্য, কাজের বিবরণ, বিক্রয়মূল্য ও শর্ত সাজিয়ে WhatsApp-এ শেয়ার করুন।", bodyEn: "Organise customer details, descriptions, selling prices and terms for sharing.", to: "/quotation", ctaBn: "কোটেশন বানান", ctaEn: "Build a quotation" },
];

const benefits = [
  { icon: TimerReset, bn: "সময় বাঁচান", en: "Save time", bodyBn: "বারবার হাতে হিসাব না করে একই জায়গায় তুলনা ও ফল দেখুন।", bodyEn: "Compare plans and results without repeating manual calculations." },
  { icon: ShieldCheck, bn: "ভুল ও অপচয় কমান", en: "Reduce mistakes", bodyBn: "মেশিন ফিট, কাটিং, শিট ও প্লেটের পরিষ্কার ধাপ দেখে সিদ্ধান্ত নিন।", bodyEn: "Use clear machine-fit, cutting, sheet and plate steps." },
  { icon: Store, bn: "দোকান গুছিয়ে রাখুন", en: "Keep the shop organised", bodyBn: "কোটেশন, সেভড হিসাব, কাজের খাতা, নোট ও ইতিহাস সহজে খুঁজুন।", bodyEn: "Find quotations, saved costs, ledgers, notes and history." },
];

const customerGroups = [
  { icon: BriefcaseBusiness, bn: "কর্পোরেট প্রতিষ্ঠান", en: "Corporate" },
  { icon: PackageCheck, bn: "প্যাকেজিং ব্যবসা", en: "Packaging" },
  { icon: BookOpen, bn: "প্রকাশনা ও শিক্ষা", en: "Publishing" },
  { icon: Tags, bn: "রিটেইল ও ব্র্যান্ড", en: "Retail brands" },
  { icon: UsersRound, bn: "ইভেন্ট ও সংগঠন", en: "Events" },
  { icon: Printer, bn: "প্রিন্টিং অংশীদার", en: "Print partners" },
];

const faqs = [
  { bn: "PressForma কী?", en: "What is PressForma?", answerBn: "বাংলাদেশের প্রিন্টিং দোকানের বাস্তব কাজ মাথায় রেখে তৈরি জব হিসাব, কাটিং, কোটেশন ও কাজ গুছিয়ে রাখার সফটওয়্যার।", answerEn: "A practical job-costing, cutting, quotation and work-organising tool built for printing shops in Bangladesh." },
  { bn: "কোন কোন কাজের হিসাব করা যায়?", en: "Which jobs can I calculate?", answerBn: "একক জব, এক শিটে অনেক কাজ, Auto Gang, Magazine/Book, Notebook/Diary, Calendar, Box/Carton, blank rough ও cutting করা যায়।", answerEn: "Single jobs, many jobs per sheet, Auto Gang, magazines, books, notebooks, diaries, calendars, boxes, rough blanks and cutting." },
  { bn: "কোটেশন ও PDF বানানো যায়?", en: "Can it create quotations and PDFs?", answerBn: "হ্যাঁ। হিসাব সেভ করে গ্রাহকের জন্য আলাদা বিক্রয়মূল্যসহ কোটেশন ও PDF তৈরি করা যায়।", answerEn: "Yes. Save the costing and prepare customer-facing quotations and PDFs with separate selling prices." },
  { bn: "মোবাইলে ব্যবহার করা যায়?", en: "Does it work on mobile?", answerBn: "হ্যাঁ। দোকান বা প্রেসে ফোন থেকে সহজে কাজ করার জন্য ইনপুট, ধাপ ও নিচের মেনু সাজানো হয়েছে।", answerEn: "Yes. Inputs, steps and the bottom menu are designed for shop-floor mobile use." },
  { bn: "সাবস্ক্রিপশন কবে আসবে?", en: "When will subscriptions launch?", answerBn: "সাবস্ক্রিপশন ধাপে ধাপে চালু হবে। প্যাকেজ ও কেনার বিস্তারিত প্রস্তুত হলে অ্যাপেই জানানো হবে।", answerEn: "Subscriptions will launch in phases. Package and purchase details will be announced in the app." },
  { bn: "পুরোনো হিসাব আবার পাওয়া যাবে?", en: "Can I reopen old calculations?", answerBn: "হ্যাঁ। সেভ করা কাজ খুলে নতুন অর্ডার হিসেবে ব্যবহার করা যায়, আর আগের সেভ অক্ষত থাকে।", answerEn: "Yes. Reopen saved work as a new order while keeping the original save intact." },
];

function SectionHeading({ eyebrow, title, body }: { eyebrow: string; title: string; body: string }) {
  return <div className="mx-auto mb-8 max-w-2xl text-center"><p className="mb-2 text-xs font-bold uppercase text-primary">{eyebrow}</p><h2 className="text-2xl font-bold md:text-4xl">{title}</h2><p className="mt-3 text-sm leading-7 text-muted-foreground md:text-base">{body}</p></div>;
}

function PromoCarousel({ bn }: { bn: boolean }) {
  const [api, setApi] = useState<CarouselApi>();
  const [selected, setSelected] = useState(0);

  useEffect(() => {
    if (!api) return;
    const select = () => setSelected(api.selectedScrollSnap());
    select();
    api.on("select", select);
    const timer = window.setInterval(() => api.scrollNext(), 6500);
    return () => { window.clearInterval(timer); api.off("select", select); };
  }, [api]);

  return (
    <Carousel setApi={setApi} opts={{ loop: true }} className="group">
      <CarouselContent>
        {banners.map((banner, index) => (
          <CarouselItem key={banner.titleEn}>
            <div className={cn("relative min-h-[300px] overflow-hidden border-y border-primary/20 px-5 py-9 md:min-h-[320px] md:px-16 md:py-12", index % 2 ? "bg-accent/10" : "bg-primary/10")}>
              <div className="absolute inset-0 bg-grid opacity-30 [mask-image:linear-gradient(to_right,black,transparent)]" />
              <div className="container relative flex min-h-[220px] items-center">
                <div className="max-w-3xl">
                  <div className="mb-4 inline-flex items-center gap-2 rounded-md border border-primary/20 bg-surface/80 px-3 py-1.5 text-xs font-semibold text-primary"><banner.icon className="h-4 w-4" />{bn ? banner.kickerBn : banner.kickerEn}</div>
                  <h3 className="text-3xl font-bold leading-tight md:text-5xl">{bn ? banner.titleBn : banner.titleEn}</h3>
                  <p className="mt-4 max-w-2xl text-sm leading-7 text-muted-foreground md:text-base">{bn ? banner.bodyBn : banner.bodyEn}</p>
                  <Button asChild variant="premium" size="lg" className="mt-6"><Link to={banner.to}>{bn ? banner.ctaBn : banner.ctaEn}<ArrowRight /></Link></Button>
                </div>
                <div className="ml-auto hidden h-40 w-40 place-items-center rounded-full border-2 border-primary/20 bg-surface/70 text-primary shadow-[var(--shadow-card)] lg:grid"><banner.icon className="h-20 w-20" /></div>
              </div>
            </div>
          </CarouselItem>
        ))}
      </CarouselContent>
      <CarouselPrevious className="left-4 hidden border-primary/30 bg-surface md:inline-flex" />
      <CarouselNext className="right-4 hidden border-primary/30 bg-surface md:inline-flex" />
      <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-2" aria-label={bn ? "ব্যানার নির্বাচন" : "Choose banner"}>
        {banners.map((banner, index) => <Button key={banner.titleEn} variant="ghost" size="icon" onClick={() => api?.scrollTo(index)} aria-label={`${bn ? "ব্যানার" : "Banner"} ${index + 1}`} className={cn("h-3 min-h-0 w-3 rounded-full border border-primary p-0", selected === index ? "bg-primary" : "bg-surface/80")} />)}
      </div>
    </Carousel>
  );
}

export default function Home() {
  const { lang } = useI18n();
  const bn = lang === "bn";
  return (
    <div className={bn ? "font-bn" : ""}>
      <section className="relative overflow-hidden bg-hero text-primary-foreground">
        <div className="absolute inset-0 opacity-30 [background:radial-gradient(ellipse_at_30%_20%,hsl(var(--primary)/0.35)_0%,transparent_50%),radial-gradient(ellipse_at_70%_80%,hsl(var(--accent)/0.25)_0%,transparent_50%)]" />
        <div className="container relative flex min-h-[460px] flex-col items-center justify-center py-14 text-center md:min-h-[520px] md:py-20">
          <img src="/favicon.png" alt="PressForma" className="mb-5 h-20 w-20 object-contain drop-shadow-lg md:h-24 md:w-24" />
          <p className="mb-3 text-sm font-semibold opacity-85">Sun Printing & Packaging presents</p>
          <h1 className="max-w-5xl text-4xl font-bold leading-tight md:text-6xl lg:text-7xl">PressForma</h1>
          <p className="mt-4 max-w-3xl bg-gradient-accent bg-clip-text text-xl font-bold leading-relaxed text-transparent md:text-3xl">{bn ? "প্রেসের হিসাব, কাটিং, কোটেশন ও কাজের খাতা—সব এক জায়গায়" : "Costing, cutting, quotations and work ledgers — all in one place"}</p>
          <p className="mt-4 max-w-2xl text-sm leading-7 opacity-85 md:text-base">{bn ? "বাংলাদেশের প্রেস মালিক, দোকানদার ও অপারেটরের বাস্তব কাজ সহজ, দ্রুত ও পরিষ্কার করার সফটওয়্যার।" : "Practical software helping Bangladesh's press owners, shops and operators work faster and with clarity."}</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button asChild variant="accent" size="lg"><Link to="/job"><Zap />{bn ? "নতুন জব শুরু করুন" : "Start a new job"}</Link></Button>
            <Button asChild variant="outline" size="lg" className="border-primary-foreground/60 text-primary-foreground hover:bg-primary-foreground hover:text-primary"><Link to="/quotation"><ReceiptText />{bn ? "কোটেশন বানান" : "Build quotation"}</Link></Button>
            <Button asChild variant="ghost" size="lg" className="text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"><Link to="/quotes"><History />{bn ? "আগের সেভ খুলুন" : "Open saved work"}</Link></Button>
          </div>
          <div className="mt-10 grid w-full max-w-3xl grid-cols-3 gap-2 border-t border-primary-foreground/20 pt-6 text-xs md:text-sm">
            <span><CheckCircle2 className="mx-auto mb-1 h-4 w-4" />{bn ? "দোকানবান্ধব" : "Shop-friendly"}</span>
            <span><CheckCircle2 className="mx-auto mb-1 h-4 w-4" />{bn ? "মোবাইলে সহজ" : "Mobile-ready"}</span>
            <span><CheckCircle2 className="mx-auto mb-1 h-4 w-4" />{bn ? "বাংলা ও English" : "Bangla & English"}</span>
          </div>
        </div>
      </section>

      <section className="bg-muted/40"><div className="container flex flex-wrap items-center justify-center gap-x-10 gap-y-2 py-3 lg:py-4">{[
        { icon: Zap, c: "text-primary", bn: "দ্রুত হিসাব", en: "Fast costing" },
        { icon: CheckCircle2, c: "text-success", bn: "নির্ভুল কাটিং", en: "Accurate cutting" },
        { icon: ReceiptText, c: "text-navbar-active", bn: "এক ক্লিকে PDF", en: "One-click PDF" },
        { icon: History, c: "text-accent", bn: "সব হিসাব সেভ", en: "Everything saved" },
      ].map((b) => <span key={b.en} className="flex items-center gap-2 text-xs font-semibold lg:text-sm"><b.icon className={cn("h-5 w-5", b.c)} />{bn ? b.bn : b.en}</span>)}</div></section>

      <a href="https://wa.me/8801349241386" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" className="fixed bottom-20 right-4 z-30 grid h-14 w-14 place-items-center rounded-full bg-success text-primary-foreground shadow-lg transition hover:scale-105 lg:bottom-6"><MessageCircle className="h-7 w-7" /></a>

      <section aria-label={bn ? "প্রচার ব্যানার" : "Promotional banners"}><PromoCarousel bn={bn} /></section>

      <section className="bg-surface-2 py-14 md:py-20">
        <div className="container">
          <SectionHeading eyebrow={bn ? "এক সফটওয়্যারে পুরো প্রেস" : "Your press in one app"} title={bn ? "PressForma দিয়ে যা যা করতে পারবেন" : "Everything you can do with PressForma"} body={bn ? "হিসাবের ধরন বেছে সরাসরি কাজে যান। প্রতিটি অংশ বাস্তব প্রেসের কাজ অনুযায়ী সাজানো।" : "Choose a work type and get started. Every section follows real print-shop workflows."} />
          <div className="grid grid-cols-2 gap-3 md:grid-cols-5 md:gap-4">
            {tools.map((tool) => <Link key={tool.en} to={tool.to} className="group flex min-h-[150px] flex-col items-center justify-center border-2 border-border bg-surface p-4 text-center shadow-[var(--shadow-card)] transition hover:-translate-y-1 hover:border-primary/60"><span className={cn("mb-3 grid h-12 w-12 place-items-center rounded-full", tool.tone)}><tool.icon className="h-6 w-6" /></span><strong className="text-sm md:text-base">{bn ? tool.bn : tool.en}</strong><span className="mt-1 text-xs text-muted-foreground">{bn ? tool.en : tool.bn}</span></Link>)}
          </div>
        </div>
      </section>

      <section className="py-14 md:py-20">
        <div className="container">
          <SectionHeading eyebrow={bn ? "দোকানের কাজে তৈরি" : "Made for the shop floor"} title={bn ? "হিসাব বুঝুন, সিদ্ধান্ত নিন, কাজ গুছিয়ে রাখুন" : "Understand costs, decide clearly, stay organised"} body={bn ? "সংখ্যা শুধু দেখাবে না—কোন কাগজ, কোন মেশিন, কত প্লেট ও কেন সেই ফল, ধাপে ধাপে বুঝতে সাহায্য করবে।" : "More than totals: understand the paper, machine, plates and the steps behind each result."} />
          <div className="grid gap-4 md:grid-cols-3">{benefits.map((item) => <article key={item.en} className="border-t-4 border-primary bg-surface p-6 shadow-[var(--shadow-card)]"><item.icon className="mb-5 h-8 w-8 text-primary" /><h3 className="text-xl font-bold">{bn ? item.bn : item.en}</h3><p className="mt-2 text-sm leading-7 text-muted-foreground">{bn ? item.bodyBn : item.bodyEn}</p></article>)}</div>
          <div className="mt-8 grid gap-0 overflow-hidden border-2 border-border bg-surface md:grid-cols-4">
            {[{ icon: Printer, bn: "কাগজ · প্লেট · ছাপা", en: "Paper · plate · print" }, { icon: Scissors, bn: "কাটিং · পেস্টিং", en: "Cutting · pasting" }, { icon: Calculator, bn: "লাভ · VAT · বিক্রয়মূল্য", en: "Profit · VAT · selling" }, { icon: FileText, bn: "সেভ · PDF · ইতিহাস", en: "Save · PDF · history" }].map((item) => <div key={item.en} className="flex items-center gap-3 border-b border-border p-5 last:border-b-0 md:border-b-0 md:border-r md:last:border-r-0"><item.icon className="h-6 w-6 shrink-0 text-accent" /><span className="font-semibold">{bn ? item.bn : item.en}</span></div>)}
          </div>
        </div>
      </section>

      <section className="border-y border-border bg-primary/10 py-14 md:py-20">
        <div className="container">
          <SectionHeading eyebrow={bn ? "বিশ্বাস ও সম্পর্ক" : "Trust and relationships"} title={bn ? "যারা আমাদের সেবা নিয়েছেন" : "People we have served"} body={bn ? "বিভিন্ন ধরনের প্রতিষ্ঠানের প্রিন্টিং ও প্যাকেজিং কাজের বাস্তব অভিজ্ঞতাই PressForma তৈরির ভিত্তি। অনুমতি নিয়ে নির্দিষ্ট কাস্টমার লোগো পরে যোগ করা হবে।" : "Real printing and packaging experience across different organisations is the foundation of PressForma. Approved customer logos will be added later."} />
          <Carousel opts={{ align: "start", loop: true }}>
            <CarouselContent>{customerGroups.map((group) => <CarouselItem key={group.en} className="basis-1/2 md:basis-1/3 lg:basis-1/6"><div className="grid aspect-square place-items-center border-2 border-border bg-surface p-4 text-center shadow-[var(--shadow-card)]"><div><group.icon className="mx-auto mb-3 h-9 w-9 text-primary" /><strong className="block text-sm">{bn ? group.bn : group.en}</strong><span className="mt-1 block text-xs text-muted-foreground">{bn ? group.en : group.bn}</span></div></div></CarouselItem>)}</CarouselContent>
            <CarouselPrevious className="left-1 bg-surface" /><CarouselNext className="right-1 bg-surface" />
          </Carousel>
        </div>
      </section>

      <section className="py-14 md:py-20">
        <div className="container grid items-start gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <div><p className="mb-2 text-xs font-bold uppercase text-primary">{bn ? "সাধারণ প্রশ্ন" : "Common questions"}</p><h2 className="text-3xl font-bold md:text-4xl">{bn ? "PressForma সম্পর্কে জানতে চান?" : "Want to know more about PressForma?"}</h2><p className="mt-4 text-sm leading-7 text-muted-foreground">{bn ? "প্রথমবার ব্যবহার করার আগে প্রয়োজনীয় উত্তরগুলো এখানে পাবেন।" : "Find the essential answers before starting your first job."}</p><Button asChild variant="outline" className="mt-6"><Link to="/contact"><MessageCircle />{bn ? "আরও সাহায্য নিন" : "Get more help"}</Link></Button></div>
          <Accordion type="single" collapsible className="overflow-hidden border-2 border-border bg-surface px-5 shadow-[var(--shadow-card)]">{faqs.map((faq, index) => <AccordionItem key={faq.en} value={`faq-${index}`}><AccordionTrigger className="text-left text-base hover:no-underline">{bn ? faq.bn : faq.en}</AccordionTrigger><AccordionContent className="leading-7 text-muted-foreground">{bn ? faq.answerBn : faq.answerEn}</AccordionContent></AccordionItem>)}</Accordion>
        </div>
      </section>

      <section className="border-y border-primary/20 bg-gradient-primary text-primary-foreground">
        <div className="container py-14 text-center md:py-20"><Sparkles className="mx-auto mb-4 h-10 w-10" /><h2 className="text-3xl font-bold md:text-5xl">{bn ? "প্রিন্টিং হিসাব শুরু করুন" : "Start your print costing"}</h2><p className="mx-auto mt-4 max-w-2xl text-sm leading-7 opacity-85 md:text-base">{bn ? "নতুন জব খুলুন, অথবা প্রয়োজনে Sun Printing & Packaging-এর সঙ্গে কথা বলুন।" : "Open a new job, or contact Sun Printing & Packaging when you need help."}</p><div className="mt-7 flex flex-wrap justify-center gap-3"><Button asChild variant="accent" size="lg"><Link to="/job"><Inbox />{bn ? "নতুন জব" : "New job"}</Link></Button><Button asChild variant="outline" size="lg" className="border-primary-foreground/60 text-primary-foreground hover:bg-primary-foreground hover:text-primary"><a href="https://wa.me/8801349241386" target="_blank" rel="noreferrer"><MessageCircle />WhatsApp</a></Button><Button asChild variant="ghost" size="lg" className="text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"><a href="tel:+8801349241386">+8801349241386</a></Button></div></div>
      </section>
    </div>
  );
}