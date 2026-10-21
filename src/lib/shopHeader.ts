// Shop name/address/phone shown on top of every work PDF.
// Order: the member's cash memo (last saved "from" on the quotation page) →
// their profile (My Account) → their name/email. Never the PressForma brand.
import { supabase } from "@/integrations/supabase/client";

const MEMO_KEY = "pf.shopFrom.v1";
export type ShopFrom = { name: string; address: string; phone: string };

export const SHOP: { name: string; address: string; phone: string; line: string } = { name: "", address: "", phone: "", line: "" };

const BRAND_DEFAULT = "pressforma";

export function rememberMemoFrom(f: { name?: string; address?: string; phone?: string }) {
  try {
    const name = (f.name ?? "").trim();
    if (!name || name.toLowerCase() === BRAND_DEFAULT) return;
    localStorage.setItem(MEMO_KEY, JSON.stringify({ name, address: (f.address ?? "").trim(), phone: (f.phone ?? "").trim() }));
  } catch { /* ignore */ }
}

function set(f: ShopFrom) {
  SHOP.name = f.name; SHOP.address = f.address; SHOP.phone = f.phone;
  SHOP.line = [f.address, f.phone].filter(Boolean).join("  |  ");
}

/** Pick the header from cash memo, then profile, then account name/email. */
export function pickShopHeader(memo: Partial<ShopFrom> | null, profile: { company?: string; full_name?: string; address?: string; phone?: string } | null, email: string): ShopFrom {
  if (memo?.name?.trim() && memo.name.trim().toLowerCase() !== BRAND_DEFAULT) return { name: memo.name.trim(), address: memo.address ?? "", phone: memo.phone ?? "" };
  const pname = (profile?.company || profile?.full_name || "").trim();
  if (pname) return { name: pname, address: (profile?.address ?? "").trim(), phone: (profile?.phone ?? "").trim() };
  return { name: email, address: "", phone: "" };
}

export async function loadShopHeader(): Promise<void> {
  let memo: Partial<ShopFrom> | null = null;
  try { const raw = localStorage.getItem(MEMO_KEY); memo = raw ? JSON.parse(raw) : null; } catch { memo = null; }
  let profile = null; let email = "";
  if (!memo?.name) {
    try {
      const { data: u } = await supabase.auth.getUser();
      email = u.user?.email ?? "";
      if (u.user) {
        const { data } = await supabase.from("profiles").select("company,full_name,address,phone").eq("id", u.user.id).maybeSingle();
        profile = data;
      }
    } catch { /* offline: keep email */ }
  }
  set(pickShopHeader(memo, profile, email));
}
