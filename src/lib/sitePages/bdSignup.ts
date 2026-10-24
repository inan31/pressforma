import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface BdSignup { title_bn: string; title_en: string; body_bn: string; body_en: string; whatsapp: string; email: string; phone: string }

export const BD_SIGNUP_DEFAULT: BdSignup = {
  title_bn: "বাংলাদেশ থেকে অ্যাকাউন্ট খুলুন",
  title_en: "Open an account from Bangladesh",
  body_bn: "WhatsApp বা ইমেইলে আপনার নাম, দোকানের নাম ও মোবাইল নম্বর পাঠান। পছন্দের সাবস্ক্রিপশন প্ল্যান বেছে নিয়ে পেমেন্ট সম্পন্ন হলে আপনার অ্যাকাউন্ট চালু করে লগইন তথ্য পাঠানো হবে।",
  body_en: "Send your name, shop name and mobile number by WhatsApp or email. Once your chosen subscription is complete, your account is activated and login details are sent to you.",
  whatsapp: "+8801850880083",
  email: "pressforma.online@gmail.com",
  phone: "+8801850880083",
};

export function normalizeBdSignup(raw: unknown): BdSignup {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const out = { ...BD_SIGNUP_DEFAULT };
  (Object.keys(out) as (keyof BdSignup)[]).forEach((k) => { const v = r[k]; if (typeof v === "string" && v.trim()) out[k] = v.trim(); });
  return out;
}

export function useBdSignup(): BdSignup {
  const [d, setD] = useState(BD_SIGNUP_DEFAULT);
  useEffect(() => {
    let live = true;
    supabase.from("site_pages").select("data").eq("slug", "bd-signup").maybeSingle().then(({ data }) => { if (live && data) setD(normalizeBdSignup(data.data)); });
    return () => { live = false; };
  }, []);
  return d;
}
