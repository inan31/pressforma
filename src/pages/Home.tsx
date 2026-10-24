import { SHOW_CUSTOMERS } from "@/lib/features";
import { jobTypes } from "@/lib/workTypes";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ChevronLeft, ChevronRight, ArrowRight, BookOpen, Users, CheckCircle2, CirclePlay,
  History, Inbox, Layers3, LayoutGrid, NotebookTabs,
  ReceiptText, Scissors, ShieldCheck, Store, NotebookPen,
  TimerReset, WalletCards, Zap, Printer, ScrollText, Calculator, FileText,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { youtubeId, type HomeContent } from "@/lib/admin";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Carousel, CarouselApi, CarouselContent, CarouselItem } from "@/components/ui/carousel";
import { WhatsAppIcon } from "@/components/icons/SocialIcons";
import { cn } from "@/lib/utils";
import pressformaLogo from "@/assets/brand-logo.png";
import HomeDisclaimer from '@/components/home/HomeDisclaimer';

const homeIconTones: Record<string, string> = {
  cutting: "home-icon-red", single: "home-icon-violet", many: "home-icon-pink",
  auto: "home-icon-blue", magazine: "home-icon-green", diary: "home-icon-orange",
  calendar: "home-icon-red", laser: "home-icon-cyan", digital: "home-icon-pink",
  spine: "home-icon-violet", blank: "home-icon-green",
};

const benefits = [
  { icon: TimerReset, tone: "border-primary text-primary", bn: "সময় বাঁচান", en: "Save time", bodyBn: "বারবার হাতে হিসাব নয়—এক জায়গায় প্ল্যান তুলনা ও ফল দেখুন।", bodyEn: "Compare plans and results without repeating manual calculations." },
  { icon: ShieldCheck, tone: "border-success text-success", bn: "ভুল ও অপচয় কমান", en: "Reduce mistakes", bodyBn: "মেশিন ফিট, কাটিং, শিট ও প্লেটের ধাপ দেখে সিদ্ধান্ত নিন।", bodyEn: "Decide using clear machine-fit, cutting, sheet and plate steps." },
  { icon: Store, tone: "border-warning text-warning", bn: "দোকান গুছিয়ে রাখুন", en: "Stay organised", bodyBn: "কোটেশন, হিসাব, কাজের খাতা, নোট ও ইতিহাস সহজে খুঁজুন।", bodyEn: "Find quotations, costs, ledgers, notes and history quickly." },
];

function SectionHeading({ eyebrow, title, body }: { eyebrow?: string; title: string; body: string }) {
  return <div className="mx-auto mb-8 max-w-2xl text-center">{eyebrow && <p className="mb-1 text-xs font-semibold text-muted-foreground">{eyebrow}</p>}<h2 className="text-2xl font-bold md:text-3xl">{title}</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">{body}</p></div>;
}

function PromoCarousel({ bn, banners }: { bn: boolean; banners: HomeContent[] }) {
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
    <section className="bg-background py-8 md:py-10" aria-label={bn ? "প্রচার ব্যানার" : "Promotional banners"}>
      <div className="mx-auto max-w-[1500px] px-3 sm:px-5 lg:px-6">
        <Carousel setApi={setApi} opts={{ align: "start", loop: true }}>
          <CarouselContent className="-ml-3">{banners.map((banner) => (
            <CarouselItem key={banner.title_en} className="basis-full pl-3 lg:basis-1/2">
              <div className="group relative block aspect-[2.55/1] overflow-hidden rounded-2xl border border-border shadow-[var(--shadow-card)]">
                {banner.mode === 'image' ? <picture>{banner.mobile_image_url && <source media="(max-width: 639px)" srcSet={banner.mobile_image_url}/>}<img src={banner.image_url} alt={banner.title_bn} loading="lazy" width={1408} height={512} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" /></picture> : <span className="absolute inset-0 bg-navbar"><Zap className="absolute right-8 top-1/4 h-20 w-20 text-accent"/></span>}
                
                {banner.mode === 'text' && <span className="absolute inset-y-0 left-0 flex w-[68%] flex-col justify-center p-5 text-navbar-foreground md:p-7">
                  <strong className="text-xl leading-tight md:text-2xl">{bn ? banner.title_bn : banner.title_en}</strong>
                  <span className="mt-2 hidden text-sm leading-5 text-navbar-foreground/80 sm:block">{bn ? banner.body_bn : banner.body_en}</span>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-accent">{bn ? "এখনই শুরু করুন" : "Start now"}<ArrowRight className="h-3.5 w-3.5" /></span>
                </span>}
              </div>
            </CarouselItem>
          ))}</CarouselContent>
        </Carousel>
        <div className="mt-3 flex justify-center gap-1.5">{banners.map((banner, index) => <Button key={banner.title_en} type="button" variant="ghost" size="icon" onClick={() => api?.scrollTo(index)} aria-label={`${bn ? "ব্যানার" : "Banner"} ${index + 1}`} className={cn("h-1.5 min-h-0 rounded-full p-0 transition-all", selected === index ? "w-8 bg-primary" : "w-2 bg-muted-foreground/40")} />)}</div>
      </div>
    </section>
  );
}

export default function Home() {
  const { lang } = useI18n();
  const bn = lang === "bn";
  const tools = jobTypes(bn).map(t => ({ icon: t.icon, to: `/job?mode=${t.k}`, bn: jobTypes(true).find(x => x.k === t.k)?.l ?? t.l, en: jobTypes(false).find(x => x.k === t.k)?.l ?? t.l, tone: homeIconTones[t.k] }));
  const [content, setContent] = useState<HomeContent[]>([]);
  const [contentError, setContentError] = useState(false);
  const [videoIndex, setVideoIndex] = useState(0);
  useEffect(() => { let alive = true; async function load() { const {data,error} = await supabase.functions.invoke('home-content'); if (alive) { setContentError(Boolean(error)); if (!error) setContent(data.rows); } } void load(); const timer = window.setInterval(load, 30 * 60 * 1000); return () => { alive=false;clearInterval(timer); }; }, []);
  const banners = content.filter(r=>r.kind==='banner');
  const customers = content.filter(r=>r.kind==='customer');
  const faqs = content.filter(r=>r.kind==='faq');
  const videos = content.filter(r=>r.kind==='video');
  const video = videos[videoIndex % Math.max(1,videos.length)];
  const whatsappMessage = encodeURIComponent(bn ? "PressForma ব্যবহার সম্পর্কে সহায়তা চাই।" : "I need help using PressForma.");
  return (
    <div className={bn ? "font-bn" : ""}>
      <HomeDisclaimer />
      <section className="relative overflow-hidden bg-hero">
        <div className="absolute inset-0 bg-grid opacity-40" />
        <div className="container relative grid items-center gap-10 py-12 md:py-16 lg:grid-cols-[1.1fr_0.9fr] lg:py-20">
          <div className="text-center lg:text-left">
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-surface px-3 py-1 text-xs font-semibold text-primary"><span className="h-1.5 w-1.5 rounded-full bg-accent" />{bn ? "প্রেসের জন্য হিসাবের সফটওয়্যার" : "Costing software for print shops"}</span>
            <h1 className="mt-5 text-3xl font-extrabold leading-tight tracking-tight text-foreground md:text-5xl">{bn ? <>প্রেসের হিসাব, কাটিং ও কোটেশন — <span className="text-primary">মিনিটেই</span></> : <>Print costing, cutting and quotations — <span className="text-primary">in minutes</span></>}</h1>
            <p className="mx-auto mt-4 max-w-xl text-base leading-7 text-muted-foreground lg:mx-0">{bn ? "কাগজ, প্লেট, ছাপা ও কাটিংয়ের খরচ এক জায়গায় হিসাব করুন, পরিষ্কার PDF বানান, আর সব কাজ গুছিয়ে রাখুন।" : "Calculate paper, plate, printing and cutting costs in one place, create clean PDFs and keep every job organised."}</p>
            <div className="mt-7 flex flex-wrap justify-center gap-3 lg:justify-start"><Button asChild size="lg" className="rounded-full"><Link to="/job"><Zap />{bn ? "নতুন জব শুরু করুন" : "Start a new job"}</Link></Button><Button asChild variant="outline" size="lg" className="rounded-full bg-surface"><Link to="/quotation"><ReceiptText />{bn ? "বিল / মেমো বানান" : "Make a bill"}</Link></Button></div>
            <p className="mt-5 text-xs text-muted-foreground">{bn ? "বাংলাদেশের বাইরে থেকে? " : "Outside Bangladesh? "}<Link to="/plans" className="font-semibold text-primary underline-offset-4 hover:underline">{bn ? "International plans দেখুন" : "See international plans"}</Link></p>
          </div>
          <div className="mx-auto w-full max-w-md rounded-3xl border border-border bg-surface p-5 shadow-[var(--shadow-card)]">
            <div className="flex items-center justify-between"><strong className="text-sm">{bn ? "নমুনা হিসাব" : "Sample estimate"}</strong><span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary">PDF</span></div>
            <div className="mt-4 space-y-2.5 text-sm">{[[bn?"কাগজ":"Paper","62%"],[bn?"প্লেট":"Plates","18%"],[bn?"ছাপা":"Printing","14%"],[bn?"কাটিং ও অন্যান্য":"Cutting & other","6%"]].map(([l,w],i)=><div key={l}><div className="flex justify-between text-xs text-muted-foreground"><span>{l}</span><span>{w}</span></div><div className="mt-1 h-2 rounded-full bg-muted"><div className={cn("h-2 rounded-full", i===0?"bg-primary":i===1?"bg-accent":i===2?"bg-navbar-amber":"bg-muted-foreground")} style={{width:w}} /></div></div>)}</div>
            <div className="mt-5 grid grid-cols-3 gap-2 text-center">{[[Zap,bn?"দ্রুত":"Fast"],[CheckCircle2,bn?"নির্ভুল":"Accurate"],[History,bn?"সব সেভ":"Saved"]].map(([I,l]) => { const Icon = I as typeof Zap; return <span key={l as string} className="rounded-xl bg-surface-2 py-3 text-xs font-semibold"><Icon className="mx-auto mb-1 h-4 w-4 text-primary" />{l as string}</span>; })}</div>
          </div>
        </div>
      </section>



      {banners.length > 0 && <PromoCarousel bn={bn} banners={banners} />}{contentError && <p className="container py-3 text-sm text-muted-foreground">ব্যানার ও অন্যান্য বিষয়বস্তু এখন লোড হয়নি।</p>}

      <section className="bg-surface-2 py-12 md:py-16"><div className="mx-auto max-w-[1400px] px-4 lg:px-8">
        <SectionHeading title={bn ? "PressForma দিয়ে যা যা করতে পারবেন" : "Everything you can do with PressForma"} body={bn ? "হিসাবের ধরন বেছে সরাসরি কাজে যান। প্রতিটি অংশ বাস্তব প্রেসের কাজ অনুযায়ী সাজানো।" : "Choose a work type and get started. Every section follows real print-shop workflows."} />
        <div className="grid grid-cols-3 gap-2 lg:grid-cols-5 lg:gap-3">{tools.map((tool) => <Link key={tool.en} to={tool.to} className="group flex min-h-[156px] min-w-0 flex-col items-center justify-start rounded-2xl border border-border bg-surface px-1.5 py-4 text-center transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-[var(--shadow-card)] sm:px-3"><span className={cn("home-work-icon mb-3 grid h-11 w-11 shrink-0 place-items-center rounded-2xl", tool.tone)}><tool.icon className="h-5 w-5" /></span><strong className="w-full break-words text-xs leading-5 sm:text-sm">{bn ? tool.bn : tool.en}</strong><span className="mt-1 w-full break-words text-[11px] leading-4 text-muted-foreground sm:text-xs">{bn ? tool.en : tool.bn}</span></Link>)}</div>
        <div className="mt-6 flex justify-center"><Button asChild variant="ghost" size="lg" className="home-job-button h-11 max-w-full rounded-full px-6 text-sm motion-reduce:transition-none"><Link to="/job">{bn ? "পুরো জব পাতা দেখুন" : "View all job types"}<ArrowRight className="h-4 w-4" /></Link></Button></div>
      </div></section>

      <section className="bg-home-feature py-12 md:py-16"><div className="mx-auto max-w-[1200px] px-4 lg:px-8">
        <SectionHeading eyebrow={bn ? "দোকানের কাজে তৈরি" : "Made for the shop floor"} title={bn ? "হিসাব বুঝুন, সিদ্ধান্ত নিন, কাজ গুছিয়ে রাখুন" : "Understand costs, decide clearly, stay organised"} body={bn ? "কোন কাগজ, কোন মেশিন, কত প্লেট ও কেন সেই ফল—ধাপে ধাপে বুঝুন।" : "Understand the paper, machine, plates and the reasoning behind each result."} />
        <div className="grid grid-cols-3 gap-2 md:gap-4">{benefits.map((item) => <article key={item.en} className={cn("rounded-2xl border border-border bg-surface px-2 py-4 text-center shadow-[var(--shadow-card)] md:rounded-xl md:p-7", item.tone)}><span className="mx-auto mb-3 grid h-9 w-9 place-items-center rounded-xl bg-muted md:mb-5 md:h-12 md:w-12"><item.icon className="h-5 w-5 md:h-6 md:w-6" /></span><h3 className="text-sm font-bold leading-5 text-foreground md:text-lg">{bn ? item.bn : item.en}</h3><p className="mt-2 text-[11px] leading-4 text-muted-foreground md:text-sm md:leading-6">{bn ? item.bodyBn : item.bodyEn}</p></article>)}</div>
      </div></section>

      <section className="border-y border-border bg-surface py-14 md:py-20"><div className="mx-auto max-w-[1150px] px-4 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-block rounded-full border border-primary/30 bg-primary/10 px-4 py-1 text-xs font-bold tracking-wide text-primary">PressForma</span>
          <h2 className="mt-4 text-2xl font-extrabold leading-tight md:text-4xl">Printing Press Cost Calculator &amp; Quotation Software</h2>
          <p className="mt-2 text-lg font-bold text-primary md:text-xl" lang="bn">প্রেসের খরচ ও কোটেশন ক্যালকুলেটর</p>
          
        </div>
        <div className="mt-8 grid gap-6 rounded-2xl border border-border bg-surface-2 p-5 md:grid-cols-2 md:gap-0 md:p-8">
          <p className="text-sm leading-7 text-muted-foreground md:pr-8" lang="bn">PressForma দিয়ে প্রিন্টিং প্রেসের কাগজ, প্লেট, ছাপা ও কাটিংয়ের খরচ মিনিটেই হিসাব করুন। ইম্পোজিশন ও লেআউট, বই ছাপার খরচ, বক্স ছাপার খরচ, প্যাকেজিং ও লিফলেটের হিসাব করে এক ক্লিকে কোটেশন PDF বানান।</p>
          <p className="border-t border-border pt-6 text-sm leading-7 text-muted-foreground md:border-l md:border-t-0 md:pl-8 md:pt-0" lang="en">PressForma is a printing press cost calculator and printing shop quotation software. Calculate paper, plate, printing and cutting costs, plan imposition layouts, estimate book and box printing costs, and generate professional quotations for printing and packaging work in Bangladesh.</p>
        </div>
        <div className="mt-8 grid gap-4 md:grid-cols-3">{[
          { t: "Printing Job Costing", icon: Calculator, bar: "bg-accent", tone: "text-accent", bn: "কাগজ, প্লেট, ছাপা ও বাড়তি খরচ মিলিয়ে সঠিক দাম।", en: "Accurate offset printing job costing in one place." },
          { t: "Paper Cutting & Imposition", icon: Scissors, bar: "bg-primary", tone: "text-primary", bn: "কাগজ কাটিং হিসাব ও শিট লেআউট সহজে।", en: "Paper cutting calculator and printing imposition layout." },
          { t: "Quotation Generator", icon: FileText, bar: "bg-navbar-amber", tone: "text-primary", bn: "হিসাব থেকে সরাসরি প্রিন্টিং কোটেশন ও PDF।", en: "Turn costs into ready-to-send printing quotations." },
        ].map(c => <article key={c.t} className="overflow-hidden rounded-2xl border border-border bg-surface text-foreground shadow-[var(--shadow-card)] transition-transform duration-200 hover:-translate-y-1"><span className={cn("block h-1.5", c.bar)} /><div className="p-5"><span className={cn("grid h-11 w-11 place-items-center rounded-full bg-muted", c.tone)}><c.icon className="h-5 w-5" /></span><h3 className="mt-3 text-lg font-bold">{c.t}</h3><p className="mt-2 text-sm leading-6 text-muted-foreground" lang="bn">{c.bn}</p><p className="mt-1 text-sm leading-6 text-muted-foreground" lang="en">{c.en}</p></div></article>)}</div>
        <div className="mt-8 flex flex-wrap justify-center gap-2">{["Offset Printing", "Book Printing Cost", "Box Printing Cost", "Paper Cutting", "Imposition", "Packaging"].map(k => <span key={k} className="rounded-full border border-border bg-surface-2 px-3 py-1 text-xs font-semibold">{k}</span>)}</div>
      </div></section>

      {SHOW_CUSTOMERS && customers.length > 0 && <section className="bg-customer-showcase py-12 md:py-16"><div className="mx-auto max-w-[1200px] px-4 lg:px-8">
        <SectionHeading eyebrow={bn ? "বিশ্বাস ও সম্পর্ক" : "Trust and relationships"} title={bn ? "যারা আমাদের সেবা নিয়েছে" : "People we have served"} body={bn ? "আমাদের সম্মানিত কাস্টমারদের একটি তালিকা যারা নিয়মিত আমাদের প্রিন্টিং সেবা গ্রহণ করছে বা করেছিল।" : "A selection of customers who use or have used our printing services."} />
        <Carousel opts={{ align: "start", loop: true }}><CarouselContent>{customers.map((customer, index) => <CarouselItem key={customer.id} className="basis-1/2 sm:basis-1/3 lg:basis-1/6"><div className="flex aspect-square items-center justify-center rounded-xl border border-border bg-surface p-4 shadow-sm"><div className="text-center"><span className="mx-auto mb-3 grid h-20 w-20 place-items-center text-primary">{customer.image_url ? <img src={customer.image_url} alt={customer.title_bn} className="h-full w-full object-contain"/> : customer.title_bn.slice(0, 1)}</span><strong className="block text-sm text-foreground">{customer.title_bn}</strong></div></div></CarouselItem>)}</CarouselContent></Carousel>
        <div className="mt-6 text-center"><Link to="/our-customers" className="inline-flex items-center gap-1 rounded-md bg-navbar px-5 py-2.5 text-sm font-bold text-navbar-foreground">{bn ? "সব কাস্টমার দেখুন" : "View all customers"}<ArrowRight className="h-4 w-4" /></Link></div>
        <div className="mt-5 flex justify-center gap-1.5">{customers.map((customer, index) => <span key={customer.id} className={cn("h-1.5 rounded-full", index === 0 ? "w-8 bg-navbar" : "w-4 bg-muted-foreground/40")} />)}</div>
      </div></section>}

      {(videos.length > 0 || faqs.length > 0) && <section className="bg-surface-2 py-12 md:py-16"><div className="mx-auto max-w-[1200px] px-4 lg:px-8">
        <SectionHeading eyebrow={bn ? "সাহায্য ও শেখা" : "Help and learning"} title={bn ? "কীভাবে ব্যবহার করবেন? ও সচরাচর জিজ্ঞাসা" : "How to use it & frequently asked questions"} body={bn ? "ভিডিও দেখুন এবং সাধারণ প্রশ্নের উত্তর জানুন" : "Watch the guide and find answers to common questions"} />
        <div className="grid items-start gap-8 lg:grid-cols-2">
          {video && <div className="space-y-3"><div className="aspect-video overflow-hidden rounded-lg bg-navbar border border-border"><iframe key={video.id} title={video.title_bn} src={`https://www.youtube-nocookie.com/embed/${youtubeId(video.link)}`} className="w-full h-full" allow="encrypted-media; picture-in-picture" allowFullScreen /></div><div className="flex items-center justify-between gap-3"><strong>{bn ? video.title_bn : video.title_en || video.title_bn}</strong>{videos.length > 1 && <div className="flex gap-2"><Button variant="outline" size="icon" aria-label="আগের ভিডিও" onClick={()=>setVideoIndex((videoIndex-1+videos.length)%videos.length)}><ChevronLeft/></Button><Button variant="outline" size="icon" aria-label="পরের ভিডিও" onClick={()=>setVideoIndex((videoIndex+1)%videos.length)}><ChevronRight/></Button></div>}</div></div>}
          <Accordion type="single" collapsible className="space-y-2">{faqs.map((faq, index) => <AccordionItem key={faq.title_en} value={`faq-${index}`} className="rounded-xl border border-border bg-surface px-5 shadow-sm"><AccordionTrigger className="gap-3 text-left text-sm font-semibold hover:no-underline"><span className="mr-auto flex items-center gap-3"><span className="h-2 w-2 shrink-0 rounded-full bg-primary" />{bn ? faq.title_bn : faq.title_en}</span></AccordionTrigger><AccordionContent className="pl-5 leading-7 text-muted-foreground">{bn ? faq.body_bn : faq.body_en}</AccordionContent></AccordionItem>)}</Accordion>
        </div>
      </div></section>}

      <a href={`https://wa.me/8801850880083?text=${whatsappMessage}`} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" className="whatsapp-float fixed bottom-20 right-4 z-30 grid h-14 w-14 place-items-center rounded-full bg-whatsapp text-social-foreground shadow-lg lg:bottom-8 lg:right-8"><WhatsAppIcon size={30} /></a>
    </div>
  );
}