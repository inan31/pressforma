import { Plus, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { COUNTRIES, countryByCode, matchCountry } from "@/lib/countries";
import CountrySearch from "./CountrySearch";

/** Same contact block as Register: country list, its phone code, several numbers, city, ZIP, address. */
export type ContactValue = { country: string; dial: string; phones: string[]; city: string; zip: string; address: string };

export const EMPTY_CONTACT: ContactValue = { country: "", dial: "", phones: [""], city: "", zip: "", address: "" };
const DIALS = [...new Set(COUNTRIES.map(c => c.dial))].sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)));

/** Country text (name or code) → ISO code, if known. */
export function countryCode(name: string): string {
  const n = name.trim().toLowerCase();
  if (!n) return "";
  if (n === "বাংলাদেশ") return "BD";
  return COUNTRIES.find(c => c.name.toLowerCase() === n || c.code.toLowerCase() === n)?.code ?? "";
}

/** Saved profile → form value. Stored numbers look like "+880 1712345678". */
export function contactFromProfile(p: { country?: string | null; phone?: string | null; phones?: unknown; city?: string | null; zip?: string | null; address?: string | null }): ContactValue {
  const list = Array.isArray(p.phones) ? (p.phones as { number?: string }[]).map(x => String(x?.number ?? "").trim()).filter(Boolean) : [];
  const all = list.length ? list : (p.phone ? [p.phone.trim()] : []);
  const code = countryCode(p.country ?? "");
  let dial = countryByCode(code)?.dial ?? "";
  const nums = all.map(s => { const m = s.match(/^(\+\d{1,4})\s+(.*)$/); if (m) { if (!dial) dial = m[1]; return m[1] === dial ? m[2] : s; } return s; });
  return { country: code || (p.country ?? ""), dial, phones: nums.length ? nums : [""], city: p.city ?? "", zip: p.zip ?? "", address: p.address ?? "" };
}

/** Form value → profile columns. */
export function contactToProfile(v: ContactValue) {
  const full = v.phones.map(n => n.trim()).filter(Boolean).map(n => n.startsWith("+") || !v.dial ? n : `${v.dial} ${n}`);
  return {
    country: countryByCode(v.country)?.name ?? v.country.trim(),
    phone: full[0] ?? "",
    phones: full.map((number, i) => ({ label: i === 0 ? "WhatsApp" : "Phone", number })),
    city: v.city.trim(), zip: v.zip.trim(), address: v.address.trim(),
  };
}

/** lockMain: the main number (first) is shown read-only with this slot under it (badge + change button); extra numbers stay editable. */
export default function ContactFields({ value, onChange, lockMain, en = false }: { value: ContactValue; onChange: (v: ContactValue) => void; lockMain?: import("react").ReactNode; en?: boolean }) {
  const set = (p: Partial<ContactValue>) => onChange({ ...value, ...p });
  const [cq, setCq] = useState("");
  const known = !!countryByCode(value.country);
  const lab = "mb-1 block text-sm font-semibold";
  const sel = "h-11 w-full rounded-xl border border-input bg-background px-3 text-sm";
  return <div className="grid gap-4 sm:grid-cols-2">
    <label className="block"><span className={lab}>{en ? "Country" : "দেশ"}</span>
      <CountrySearch value={cq} onChange={v => { setCq(v); const hit = COUNTRIES.filter(c => matchCountry(c, v)); if (v.trim() && hit.length === 1) set({ country: hit[0].code, dial: hit[0].dial }); }} placeholder={en ? "Search country name or code, e.g. Malaysia, 82" : "খুঁজুন: দেশের নাম বা কোড, যেমন Malaysia, 82"} />
      <select className={sel} value={known ? value.country : ""} data-no-tx onChange={e => { const c = e.target.value; set({ country: c, dial: countryByCode(c)?.dial ?? value.dial }); }}>
        <option value="">{!known && value.country ? value.country : (en ? "Select country" : "দেশ বাছাই করুন")}</option>
        {COUNTRIES.filter(c => c.code === value.country || matchCountry(c, cq)).map(c => <option key={c.code} value={c.code}>{c.name} ({c.dial})</option>)}
      </select>
    </label>
    <label className="block"><span className={lab}>{en ? "City" : "শহর"}</span><Input maxLength={80} value={value.city} onChange={e => set({ city: e.target.value })} data-no-tx /></label>
    <div className="sm:col-span-2"><span className={lab}>{en ? "Phone / WhatsApp" : "ফোন / WhatsApp"}</span>
      <div className="space-y-2">{value.phones.map((n, i) => { const locked = !!lockMain && i === 0; return <div key={i} className="space-y-2">{lockMain && i === 1 && <span className="block pt-1 text-sm font-semibold">{en ? "Extra number (no code needed)" : "বাড়তি নম্বর (কোড লাগবে না)"}</span>}<div className="flex gap-2">
        <select aria-label={en ? "Country code" : "দেশের কোড"} disabled={locked} className="h-11 w-28 shrink-0 rounded-xl border border-input bg-muted px-2 text-sm font-bold" value={value.dial} data-no-tx onChange={e => set({ dial: e.target.value })}>
          <option value="">{en ? "Code" : "কোড"}</option>{DIALS.map(d => <option key={d} value={d}>{d}</option>)}
        </select>
        <Input inputMode="tel" maxLength={30} value={n} readOnly={locked} className={locked ? "bg-muted font-semibold" : undefined} data-no-tx onChange={e => set({ phones: value.phones.map((x, j) => j === i ? e.target.value.replace(/[^0-9 \-+]/g, "") : x) })} />
        {value.phones.length > 1 && !locked && <button type="button" aria-label={en ? "Remove number" : "নম্বর বাদ দিন"} className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border-2 border-border text-destructive" onClick={() => set({ phones: value.phones.filter((_, j) => j !== i) })}><X className="h-4 w-4" /></button>}
      </div>{locked && lockMain}</div>; })}</div>
      {value.phones.length < 5 && <button type="button" className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-primary" onClick={() => set({ phones: [...value.phones, ""] })}><Plus className="h-4 w-4" />{en ? "Add another number" : "আরেকটা নম্বর"}</button>}
    </div>
    <label className="block"><span className={lab}>{en ? "ZIP / Postal Code" : "জিপ / পোস্ট কোড"}</span><Input maxLength={20} value={value.zip} onChange={e => set({ zip: e.target.value })} data-no-tx /></label>
    <label className="block sm:col-span-2"><span className={lab}>{en ? "Address" : "ঠিকানা"}</span><Input maxLength={2000} value={value.address} onChange={e => set({ address: e.target.value })} data-no-tx /></label>
  </div>;
}
