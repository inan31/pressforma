import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export type GuideRegion = "bd" | "intl";
export type Guide = { title: string; subtitle: string; banner: string; stepsTitle: string; faqTitle: string; steps: string[]; faq: [string, string][] };
const TEXTS = ["title", "subtitle", "banner", "stepsTitle", "faqTitle"] as const;
export type PlansGuide = Record<GuideRegion, Guide>;

/** Default "how to start" steps; admins override them in site_pages slug 'plans-guide'. {days} = trial days. */
export const GUIDE_DEFAULT: PlansGuide = {
  bd: {
    title: "আপনার প্ল্যান বেছে নিন",
    subtitle: "সব হিসাবের টুল এক অ্যাকাউন্টে। সহজ ও সাশ্রয়ী।",
    banner: "রেজিস্ট্রেশন করে মোবাইল যাচাই করলেই {days} দিনের ফ্রি ট্রায়াল",
    stepsTitle: "কীভাবে শুরু করবেন",
    faqTitle: "সাধারণ প্রশ্ন",
    steps: [
      "রেজিস্ট্রেশন করুন — নাম, দোকানের নাম, মোবাইল, ইমেইল, ঠিকানা ও পাসওয়ার্ড দিন",
      "মোবাইলে আসা ৬ সংখ্যার কোড (OTP) লিখে নম্বর যাচাই করুন",
      "অ্যাকাউন্ট খুলে যাবে, সাথে সাথে {days} দিনের ফ্রি ট্রায়াল শুরু",
      "ট্রায়ালের পরে চালু রাখতে বিকাশ, নগদ বা ব্যাংকে টাকা পাঠিয়ে WhatsApp বা ইমেইলে জানান",
    ],
    faq: [
      ["ট্রায়াল কত দিনের?", "মোবাইল নম্বর যাচাই করার সাথে সাথে {days} দিনের ফ্রি ট্রায়াল শুরু হয়। কোনো টাকা লাগে না।"],
      ["মোবাইলে কোড না এলে?", "এক মিনিট অপেক্ষা করে আবার \"কোড পাঠান\" চাপুন। তবুও না এলে WhatsApp-এ জানান।"],
      ["টাকা কীভাবে দেব?", "বিকাশ, নগদ বা ব্যাংকে পাঠিয়ে WhatsApp বা ইমেইলে লেনদেন নম্বর জানালেই হবে।"],
      ["কখন চালু হবে?", "টাকা পাওয়ার পর সাধারণত একই দিনে চালু করে দেওয়া হয়।"],
      ["বন্ধ করা যায়?", "যেকোনো সময় বন্ধ করতে পারেন; পরের মাসে আর টাকা দিতে হবে না।"],
    ],
  },
  intl: {
    title: "Choose your plan",
    subtitle: "Every costing tool in one account. Affordable and simple.",
    banner: "Register and verify to get a free {days}-day trial",
    stepsTitle: "How to get started",
    faqTitle: "Questions",
    steps: [
      "Register with your name, business name, email, country and a password",
      "Open the link we email you to verify your address",
      "Your account opens with a free {days}-day trial",
      "To continue after the trial, contact us on WhatsApp or email for payment",
    ],
    faq: [
      ["How long is the trial?", "Your free {days}-day trial starts as soon as your email is verified. No payment needed."],
      ["How do I pay?", "Contact us on WhatsApp or email and we will share the payment options."],
      ["When does it activate?", "Usually the same day your payment is received."],
      ["Can I cancel?", "Yes, any time. You will not be charged for the next period."],
    ],
  },
};

const clean = (g: unknown, d: Guide): Guide => {
  const o = (g ?? {}) as Partial<Guide>;
  const steps = Array.isArray(o.steps) ? o.steps.map(String).filter(s => s.trim()) : [];
  const faq = Array.isArray(o.faq) ? o.faq.filter(x => Array.isArray(x) && String(x[0] ?? "").trim()).map(x => [String(x[0]), String(x[1] ?? "")] as [string, string]) : [];
  const t = Object.fromEntries(TEXTS.map(k => [k, typeof o[k] === "string" && o[k]!.trim() ? o[k]! : d[k]])) as Pick<Guide, typeof TEXTS[number]>;
  return { ...t, steps: steps.length ? steps : d.steps, faq: faq.length ? faq : d.faq };
};
export const normalizeGuide = (raw: unknown): PlansGuide => {
  const r = (raw ?? {}) as Partial<PlansGuide>;
  return { bd: clean(r.bd, GUIDE_DEFAULT.bd), intl: clean(r.intl, GUIDE_DEFAULT.intl) };
};
export const fillDays = (t: string, days: string) => t.replace(/\{days\}/g, days);

/** Trial length label from trial-rules: "3" or "3 days 5 hours" style kept short. */
export function trialLabel(rules: Record<string, string>, k: GuideRegion, bn: boolean): string {
  const d = Number(rules[`${k}_days`] || 0), h = Number(rules[`${k}_hours`] || 0);
  if (!h) return String(d || 3);
  return bn ? `${d} দিন ${h} ঘণ্টা`.replace(/^0 দিন /, "") : `${d} days ${h} hours`.replace(/^0 days /, "");
}

export function usePlansGuide() {
  const [guide, setGuide] = useState<PlansGuide>(GUIDE_DEFAULT);
  const [rules, setRules] = useState<Record<string, string>>({});
  useEffect(() => {
    void supabase.from("site_pages").select("slug,data").in("slug", ["plans-guide", "trial-rules"]).then(({ data }) => {
      for (const r of data ?? []) {
        if (r.slug === "plans-guide") setGuide(normalizeGuide(r.data));
        else setRules((r.data as Record<string, string>) ?? {});
      }
    });
  }, []);
  return { guide, rules };
}
