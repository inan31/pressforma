import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight, BookOpen, Box, Calculator, CheckCircle2, CirclePlay, FileText,
  Globe2, History, Inbox, Layers3, LayoutGrid, MessageCircle, NotebookTabs,
  PackageCheck, Printer, ReceiptText, Scissors, ShieldCheck, Sparkles, Store,
  TimerReset, Truck, WalletCards, Zap,
} from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Carousel, CarouselApi, CarouselContent, CarouselItem } from "@/components/ui/carousel";
import { WhatsAppIcon } from "@/components/icons/SocialIcons";
import { cn } from "@/lib/utils";
import bannerCosting from "@/assets/home-banner-costing.jpg";
import bannerGang from "@/assets/home-banner-gang.jpg";
import bannerBook from "@/assets/home-banner-book.jpg";
import bannerQuote from "@/assets/home-banner-quote.jpg";

const tools = [
  { icon: Inbox, to: "/job?mode=single", bn: "একক জব", en: "Single Job", tone: "bg-primary text-primary-foreground" },
  { icon: Layers3, to: "/job?mode=many", bn: "এক শিটে অনেক কাজ", en: "Many Jobs", tone: "bg-accent text-accent-foreground" },
  { icon: LayoutGrid, to: "/job?mode=auto", bn: "অটো গ্যাং", en: "Auto Gang", tone: "bg-success text-primary-foreground" },
  { icon: BookOpen, to: "/job?mode=magazine", bn: "ম্যাগাজিন ও বই", en: "Magazine & Book", tone: "bg-warning text-accent-foreground" },
  { icon: NotebookTabs, to: "/job?mode=diary", bn: "নোটবুক ও ডায়েরি", en: "Notebook & Diary", tone: "bg-piece text-primary-foreground" },
  { icon: Box, to: "/job?mode=box", bn: "বক্স ও কার্টন", en: "Box & Carton", tone: "bg-combo text-primary-foreground" },
  { icon: Scissors, to: "/cutting", bn: "পেপার কাটিং", en: "Paper Cutting", tone: "bg-rough text-primary-foreground" },
  { icon: ReceiptText, to: "/quotation", bn: "কোটেশন ও PDF", en: "Quotation & PDF", tone: "bg-navbar-active text-navbar-foreground" },
  { icon: History, to: "/quotes", bn: "সেভড হিসাব", en: "Saved Work", tone: "bg-navbar text-navbar-foreground" },
  { icon: WalletCards, to: "/orders", bn: "টাকার খাতা", en: "Work Ledger", tone: "bg-primary text-primary-foreground" },
];

const banners = [
  { image: bannerCosting, titleBn: "প্রেসের পুরো হিসাব এক জায়গায়", titleEn: "Complete print costing in one place", bodyBn: "কাগজ, প্লেট, ছাপা, কাটিং ও লাভের পরিষ্কার হিসাব", bodyEn: "Paper, plate, print, cutting and profit — clearly calculated", to: "/job" },
  { image: bannerGang, titleBn: "এক শিটে বেশি কাজ, কম অপচয়", titleEn: "More jobs per sheet, less waste", bodyBn: "Auto Gang নিজেই সাশ্রয়ী মেশিন ও প্ল্যান খুঁজবে", bodyEn: "Auto Gang finds an efficient machine and print plan", to: "/job?mode=auto" },
  { image: bannerBook, titleBn: "বই, ম্যাগাজিন ও নোটবুকের ফর্মা", titleEn: "Formas for books, magazines and notebooks", bodyBn: "পৃষ্ঠা বসানো, B2B/Jury তুলনা ও কাটিং নির্দেশনা", bodyEn: "Page placement, B2B/Jury comparison and cutting guidance", to: "/job?mode=magazine" },
  { image: bannerQuote, titleBn: "হিসাব থেকে কোটেশন ও PDF", titleEn: "From costing to quotation and PDF", bodyBn: "গ্রাহকের জন্য সুন্দর দামপত্র তৈরি ও শেয়ার করুন", bodyEn: "Create and share polished customer quotations", to: "/quotation" },
];

const benefits = [
  { icon: TimerReset, tone: "border-primary text-primary", bn: "সময় বাঁচান", en: "Save time", bodyBn: "বারবার হাতে হিসাব নয়—এক জায়গায় প্ল্যান তুলনা ও ফল দেখুন।", bodyEn: "Compare plans and results without repeating manual calculations." },
  { icon: ShieldCheck, tone: "border-success text-success", bn: "ভুল ও অপচয় কমান", en: "Reduce mistakes", bodyBn: "মেশিন ফিট, কাটিং, শিট ও প্লেটের ধাপ দেখে সিদ্ধান্ত নিন।", bodyEn: "Decide using clear machine-fit, cutting, sheet and plate steps." },
  { icon: Store, tone: "border-warning text-warning", bn: "দোকান গুছিয়ে রাখুন", en: "Stay organised", bodyBn: "কোটেশন, হিসাব, কাজের খাতা, নোট ও ইতিহাস সহজে খুঁজুন।", bodyEn: "Find quotations, costs, ledgers, notes and history quickly." },
];

const customers = ["Alimento", "Diplomats Bazaar", "Shohoker Gari", "ONZOO", "Corporate Press", "Bangla Brand"];

const faqs = [
  { bn: "PressForma কী?", en: "What is PressForma?", answerBn: "বাংলাদেশের প্রিন্টিং দোকানের বাস্তব কাজ অনুযায়ী তৈরি জব হিসাব, কাটিং, কোটেশন ও কাজ গুছিয়ে রাখার সফটওয়্যার।", answerEn: "Practical costing, cutting, quotation and work-organising software built for printing shops in Bangladesh." },
  { bn: "কোন কোন কাজের হিসাব করা যায়?", en: "Which jobs can I calculate?", answerBn: "একক জব, এক শিটে অনেক কাজ, Auto Gang, Magazine/Book, Notebook/Diary, Calendar, Box/Carton, rough blank ও cutting করা যায়।", answerEn: "Single jobs, many jobs per sheet, Auto Gang, magazines, books, notebooks, diaries, calendars, boxes, rough blanks and cutting." },
  { bn: "কোটেশন ও PDF বানানো যায়?", en: "Can it create quotations and PDFs?", answerBn: "হ্যাঁ। হিসাব সেভ করে গ্রাহকের জন্য আলাদা বিক্রয়মূল্যসহ কোটেশন ও PDF তৈরি করা যায়।", answerEn: "Yes. Save costing and prepare customer quotations and PDFs with separate selling prices." },
  { bn: "মোবাইলে ব্যবহার করা যায়?", en: "Does it work on mobile?", answerBn: "হ্যাঁ। দোকান বা প্রেসে ফোন থেকে সহজে কাজ করার জন্য প্রতিটি ধাপ সাজানো।", answerEn: "Yes. Every step is designed for easy shop-floor use on a phone." },
  { bn: "সাবস্ক্রিপশন কবে আসবে?", en: "When will subscriptions launch?", answerBn: "সাবস্ক্রিপশন ধাপে ধাপে চালু হবে। প্যাকেজ প্রস্তুত হলে অ্যাপেই জানানো হবে।", answerEn: "Subscriptions will launch in phases and package details will be announced in the app." },
  { bn: "পুরোনো হিসাব আবার পাওয়া যাবে?", en: "Can I reopen old calculations?", answerBn: "হ্যাঁ। সেভ করা কাজ নতুন অর্ডার হিসেবে খুললেও আগের সেভ অক্ষত থাকে।", answerEn: "Yes. Reopen saved work as a new order while keeping the original intact." },
];

function SectionHeading({ eyebrow, title, body }: { eyebrow: string; title: string; body: string }) {
  return <div className="mx-auto mb-8 max-w-2xl text-center"><p className="mb-1 text-xs font-semibold text-muted-foreground">{eyebrow}</p><h2 className="text-2xl font-bold md:text-3xl">{title}</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">{body}</p></div>;
}

function PromoCarousel({ bn }: { bn: boolean }) {
  const [api, setApi] = useState<CarouselApi>();
  const [selected, setSelected] = useState(0);
  useEffect(() => {
    if (!api) return;
    const select = () => setSelected(api.selectedScrollSnap());
    select(); api.on("select", select);
    const timer = window.setInterval(() => api.scrollNext(), 4000);
    return () => { window.clearInterval(timer); api.off("select", select); };
  }, [api]);
  return (
    <section className="bg-background py-7" aria-label={bn ? "প্রচার ব্যানার" : "Promotional banners"}>
      <div className="mx-auto max-w-[1400px] px-4 lg:px-8">
        <Carousel setApi={setApi} opts={{ align: "start", loop: true }}>
          <CarouselContent className="-ml-3">{banners.map((banner) => (
            <CarouselItem key={banner.titleEn} className="basis-full pl-3 lg:basis-1/2">
              <Link to={banner.to} className="group relative block aspect-[2.75/1] overflow-hidden rounded-2xl border border-border shadow-[var(--shadow-card)]">
                <img src={banner.image} alt="" loading="lazy" width={1408} height={512} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                <span className="absolute inset-0 bg-gradient-to-r from-navbar/95 via-navbar/65 to-transparent" />
                <span className="absolute inset-y-0 left-0 flex w-[68%] flex-col justify-center p-5 text-navbar-foreground md:p-7">
                  <strong className="text-xl leading-tight md:text-2xl">{bn ? banner.titleBn : banner.titleEn}</strong>
                  <span className="mt-2 hidden text-sm leading-5 text-navbar-foreground/80 sm:block">{bn ? banner.bodyBn : banner.bodyEn}</span>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-accent">{bn ? "এখনই শুরু করুন" : "Start now"}<ArrowRight className="h-3.5 w-3.5" /></span>
                </span>
              </Link>
            </CarouselItem>
          ))}</CarouselContent>
        </Carousel>
        <div className="mt-3 flex justify-center gap-1.5">{banners.map((banner, index) => <Button key={banner.titleEn} type="button" variant="ghost" size="icon" onClick={() => api?.scrollTo(index)} aria-label={`${bn ? "ব্যানার" : "Banner"} ${index + 1}`} className={cn("h-1.5 min-h-0 rounded-full p-0 transition-all", selected === index ? "w-8 bg-primary" : "w-2 bg-muted-foreground/40")} />)}</div>
      </div>
    </section>
  );
}

export default function Home() {
  const { lang } = useI18n();
  const bn = lang === "bn";
  const whatsappMessage = encodeURIComponent(bn ? "PressForma ব্যবহার সম্পর্কে সহায়তা চাই।" : "I need help using PressForma.");
  return (
    <div className={bn ? "font-bn" : ""}>
      <section className="relative overflow-hidden bg-hero text-primary-foreground">
        <div className="absolute inset-0 bg-grid opacity-10" />
        <div className="container relative flex min-h-[430px] flex-col items-center justify-center py-12 text-center md:min-h-[500px]">
          <img src="/favicon.png" alt="PressForma" className="mb-4 h-20 w-20 object-contain drop-shadow-lg" />
          <p className="mb-2 text-sm font-semibold opacity-80">Sun Printing & Packaging presents</p>
          <h1 className="text-4xl font-bold md:text-6xl">PressForma</h1>
          <p className="mt-3 max-w-3xl text-xl font-bold text-accent md:text-3xl">{bn ? "প্রেসের হিসাব, কাটিং, কোটেশন ও কাজের খাতা—সব এক জায়গায়" : "Costing, cutting, quotations and work ledgers — all in one place"}</p>
          <p className="mt-3 max-w-2xl text-sm leading-7 opacity-80 md:text-base">{bn ? "বাংলাদেশের প্রেস মালিক, দোকানদার ও অপারেটরের বাস্তব কাজ সহজ, দ্রুত ও পরিষ্কার করার সফটওয়্যার।" : "Practical software helping Bangladesh's press owners, shops and operators work faster with clarity."}</p>
          <div className="mt-7 flex flex-wrap justify-center gap-3"><Button asChild variant="accent" size="lg"><Link to="/job"><Zap />{bn ? "নতুন জব শুরু করুন" : "Start a new job"}</Link></Button><Button asChild variant="outline" size="lg" className="border-primary-foreground/60 bg-primary-foreground/5 text-primary-foreground hover:bg-primary-foreground hover:text-primary"><Link to="/quotation"><ReceiptText />{bn ? "কোটেশন বানান" : "Build quotation"}</Link></Button></div>
        </div>
      </section>

      <section className="bg-muted/40"><div className="container flex flex-wrap items-center justify-center gap-x-10 gap-y-2 py-3">{[
        { icon: Zap, c: "text-primary", bn: "দ্রুত হিসাব", en: "Fast costing" }, { icon: CheckCircle2, c: "text-success", bn: "নির্ভুল কাটিং", en: "Accurate cutting" }, { icon: ReceiptText, c: "text-navbar-active", bn: "এক ক্লিকে PDF", en: "One-click PDF" }, { icon: History, c: "text-accent", bn: "সব হিসাব সেভ", en: "Everything saved" },
      ].map((item) => <span key={item.en} className="flex items-center gap-2 text-xs font-semibold lg:text-sm"><item.icon className={cn("h-5 w-5", item.c)} />{bn ? item.bn : item.en}</span>)}</div></section>

      <PromoCarousel bn={bn} />

      <section className="bg-surface-2 py-12 md:py-16"><div className="mx-auto max-w-[1400px] px-4 lg:px-8">
        <SectionHeading eyebrow={bn ? "এক সফটওয়্যারে পুরো প্রেস" : "Your press in one app"} title={bn ? "PressForma দিয়ে যা যা করতে পারবেন" : "Everything you can do with PressForma"} body={bn ? "হিসাবের ধরন বেছে সরাসরি কাজে যান। প্রতিটি অংশ বাস্তব প্রেসের কাজ অনুযায়ী সাজানো।" : "Choose a work type and get started. Every section follows real print-shop workflows."} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">{tools.map((tool) => <Link key={tool.en} to={tool.to} className="group flex min-h-[128px] flex-col items-center justify-center rounded-xl border border-border bg-surface p-4 text-center shadow-sm transition hover:-translate-y-1 hover:shadow-[var(--shadow-card)]"><span className={cn("mb-3 grid h-11 w-11 place-items-center rounded-full", tool.tone)}><tool.icon className="h-5 w-5" /></span><strong className="text-sm">{bn ? tool.bn : tool.en}</strong><span className="mt-1 text-xs text-muted-foreground">{bn ? tool.en : tool.bn}</span></Link>)}</div>
      </div></section>

      <section className="bg-home-feature py-12 md:py-16"><div className="mx-auto max-w-[1200px] px-4 lg:px-8">
        <SectionHeading eyebrow={bn ? "দোকানের কাজে তৈরি" : "Made for the shop floor"} title={bn ? "হিসাব বুঝুন, সিদ্ধান্ত নিন, কাজ গুছিয়ে রাখুন" : "Understand costs, decide clearly, stay organised"} body={bn ? "কোন কাগজ, কোন মেশিন, কত প্লেট ও কেন সেই ফল—ধাপে ধাপে বুঝুন।" : "Understand the paper, machine, plates and the reasoning behind each result."} />
        <div className="grid gap-4 md:grid-cols-3">{benefits.map((item) => <article key={item.en} className={cn("rounded-xl border-t-4 bg-surface p-7 text-center shadow-[var(--shadow-card)]", item.tone)}><span className="mx-auto mb-5 grid h-12 w-12 place-items-center rounded-full bg-muted"><item.icon className="h-6 w-6" /></span><h3 className="text-lg font-bold text-foreground">{bn ? item.bn : item.en}</h3><p className="mt-2 text-sm leading-6 text-muted-foreground">{bn ? item.bodyBn : item.bodyEn}</p></article>)}</div>
      </div></section>

      <section className="bg-customer-showcase py-12 md:py-16"><div className="mx-auto max-w-[1200px] px-4 lg:px-8">
        <SectionHeading eyebrow={bn ? "বিশ্বাস ও সম্পর্ক" : "Trust and relationships"} title={bn ? "যারা আমাদের সেবা নিয়েছে" : "People we have served"} body={bn ? "আমাদের সম্মানিত কাস্টমারদের একটি তালিকা যারা নিয়মিত আমাদের প্রিন্টিং সেবা গ্রহণ করছে বা করেছিল।" : "A selection of customers who use or have used our printing services."} />
        <Carousel opts={{ align: "start", loop: true }}><CarouselContent>{customers.map((customer, index) => <CarouselItem key={customer} className="basis-1/2 sm:basis-1/3 lg:basis-1/6"><div className="flex aspect-square items-center justify-center rounded-xl border border-border bg-surface p-4 shadow-sm"><div className="text-center"><span className={cn("mx-auto mb-3 grid h-12 w-12 place-items-center rounded-lg text-lg font-black text-primary-foreground", index % 3 === 0 ? "bg-primary" : index % 3 === 1 ? "bg-success" : "bg-navbar-active")}>{customer.slice(0, 1)}</span><strong className="block text-sm text-foreground">{customer}</strong></div></div></CarouselItem>)}</CarouselContent></Carousel>
        <div className="mt-5 flex justify-center gap-1.5">{customers.map((customer, index) => <span key={customer} className={cn("h-1.5 rounded-full", index === 0 ? "w-8 bg-navbar" : "w-4 bg-muted-foreground/40")} />)}</div>
      </div></section>

      <section className="bg-surface-2 py-12 md:py-16"><div className="mx-auto max-w-[1200px] px-4 lg:px-8">
        <SectionHeading eyebrow={bn ? "সাহায্য ও শেখা" : "Help and learning"} title={bn ? "কীভাবে ব্যবহার করবেন? ও সচরাচর জিজ্ঞাসা" : "How to use it & frequently asked questions"} body={bn ? "ভিডিও দেখুন এবং সাধারণ প্রশ্নের উত্তর জানুন" : "Watch the guide and find answers to common questions"} />
        <div className="grid items-start gap-8 lg:grid-cols-2">
          <a href="https://www.youtube.com/@printingsunbd" target="_blank" rel="noreferrer" className="group block" aria-label={bn ? "YouTube-এ PressForma ভিডিও দেখুন" : "Watch PressForma videos on YouTube"}><div className="relative aspect-video overflow-hidden rounded-xl border border-border bg-navbar shadow-[var(--shadow-card)]"><img src={bannerBook} alt={bn ? "PressForma শেখার ভিডিও" : "PressForma tutorial video"} loading="lazy" width={1408} height={512} className="h-full w-full object-cover opacity-70 transition group-hover:scale-105" /><span className="absolute inset-0 grid place-items-center"><span className="grid h-20 w-20 place-items-center rounded-full bg-primary text-primary-foreground shadow-lg transition group-hover:scale-110"><CirclePlay className="h-10 w-10" /></span></span></div><p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground"><CirclePlay className="h-4 w-4" />{bn ? "PressForma-এর ভিডিও গাইড দেখুন" : "Watch the PressForma video guide"}</p></a>
          <Accordion type="single" collapsible className="space-y-2">{faqs.map((faq, index) => <AccordionItem key={faq.en} value={`faq-${index}`} className="rounded-xl border border-border bg-surface px-5 shadow-sm"><AccordionTrigger className="gap-3 text-left text-sm font-semibold hover:no-underline"><span className="mr-auto flex items-center gap-3"><span className="h-2 w-2 shrink-0 rounded-full bg-primary" />{bn ? faq.bn : faq.en}</span></AccordionTrigger><AccordionContent className="pl-5 leading-7 text-muted-foreground">{bn ? faq.answerBn : faq.answerEn}</AccordionContent></AccordionItem>)}</Accordion>
        </div>
      </div></section>

      <section className="bg-gradient-primary text-primary-foreground"><div className="container py-12 text-center"><Sparkles className="mx-auto mb-4 h-9 w-9" /><h2 className="text-3xl font-bold">{bn ? "প্রিন্টিং হিসাব শুরু করুন" : "Start your print costing"}</h2><p className="mx-auto mt-3 max-w-2xl text-sm leading-7 opacity-85">{bn ? "নতুন জব খুলুন, অথবা প্রয়োজনে Sun Printing & Packaging-এর সঙ্গে কথা বলুন।" : "Open a new job, or contact Sun Printing & Packaging when you need help."}</p><div className="mt-6 flex flex-wrap justify-center gap-3"><Button asChild variant="accent" size="lg"><Link to="/job"><Inbox />{bn ? "নতুন জব" : "New job"}</Link></Button><Button asChild variant="outline" size="lg" className="border-primary-foreground/60 bg-primary-foreground/5 text-primary-foreground hover:bg-primary-foreground hover:text-primary"><a href={`https://wa.me/8801349241386?text=${whatsappMessage}`} target="_blank" rel="noreferrer"><MessageCircle />WhatsApp</a></Button></div></div></section>

      <a href={`https://wa.me/8801349241386?text=${whatsappMessage}`} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" className="whatsapp-float fixed bottom-20 right-4 z-30 grid h-14 w-14 place-items-center rounded-full bg-whatsapp text-social-foreground shadow-lg lg:bottom-8 lg:right-8"><WhatsAppIcon size={30} /></a>
    </div>
  );
}