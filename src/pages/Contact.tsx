import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import pressformaCircle from "@/assets/pressforma-circle.png.asset.json";

const phone = "+8801349241386";

const contacts = [
  { icon: Phone, bn: "ফোন", en: "Phone", text: phone, href: `tel:${phone}` },
  { icon: MessageCircle, bn: "WhatsApp", en: "Orders & support", text: phone, href: "https://wa.me/8801349241386" },
  { icon: Mail, bn: "ই-মেইল", en: "Email", text: "info@printingsun.com", href: "mailto:info@printingsun.com" },
  { icon: MapPin, bn: "ঠিকানা", en: "Address", text: "Mohammadia Super Market, Sobhanbagh, Dhanmondi 27, Dhaka 1209, Bangladesh" },
];

export default function Contact() {
  const { lang } = useI18n();
  const bn = lang === "bn";
  return <div className="info-dark-page text-info-foreground">
    <section className="info-policy-hero"><div className="mx-auto max-w-5xl px-4 py-12 text-center md:py-16">
      <img src={pressformaCircle.url} alt="PressForma" className="mx-auto h-24 w-24 rounded-full object-contain shadow-xl" />
      <p className="mt-4 text-sm font-semibold text-accent">Sun Printing & Packaging</p>
      <h1 className="mt-1 text-3xl font-bold md:text-5xl">{bn ? "যোগাযোগ ও সহায়তা" : "Contact & Help"}</h1>
      <p className="mx-auto mt-4 max-w-3xl leading-7 text-info-muted">{bn ? "PressForma ব্যবহার, হিসাব বা প্রিন্টিং কাজ নিয়ে সহায়তা প্রয়োজন হলে সরাসরি আমাদের সঙ্গে যোগাযোগ করুন।" : "Contact us directly for help with PressForma, calculations, or printing work."}</p>
    </div></section>
    <div className="mx-auto max-w-5xl px-4 py-8 md:py-12">
      <div className="grid gap-5 md:grid-cols-2">{contacts.map((item) => <section key={item.en} className="info-dark-card">
        <div className="flex items-center gap-3"><span className="info-icon-box"><item.icon /></span><div><h2 className="text-xl font-bold">{bn ? item.bn : item.en}</h2><p className="text-xs text-info-muted">{bn ? item.en : item.bn}</p></div></div>
        {item.href ? <a href={item.href} target={item.href.startsWith("https") ? "_blank" : undefined} rel={item.href.startsWith("https") ? "noreferrer" : undefined} className="mt-4 block leading-7 text-info-muted transition hover:text-accent">{item.text}</a> : <p className="mt-4 leading-7 text-info-muted">{item.text}</p>}
      </section>)}</div>
      <div className="mt-7 grid gap-3 sm:grid-cols-3"><Button asChild variant="accent"><a href={`tel:${phone}`}><Phone />{bn ? "ফোন করুন" : "Call now"}</a></Button><Button asChild variant="outline"><a href="https://wa.me/8801349241386" target="_blank" rel="noreferrer"><MessageCircle />WhatsApp</a></Button><Button asChild variant="outline"><a href="mailto:info@printingsun.com"><Mail />{bn ? "ই-মেইল" : "Email"}</a></Button></div>
    </div>
  </div>;
}