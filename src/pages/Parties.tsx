import { usePdfName, joinName, todayTag } from "@/lib/pdfName";
import WrittenNotes from "@/components/WrittenNotes";
import SectionBackupButton from '@/components/account/SectionBackupButton';
// Staff & others: name, phone, details; dated notes with photos listed newest first; printable PDF history.
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, Plus, Loader2, Phone, FileDown, Search, UserRound, Check } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "@/hooks/useAuth";
import { GuestStartCard } from "@/components/auth/GuestDialogs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { PhotoBox, Thumb, Zoom } from "@/components/orders/Photos";
import { ListRow, ListTable, ListToolbar } from "@/components/ListTable";
import Linkify, { LinksIn } from "@/components/Linkify";
import {
  listParties, createParty, updateParty, deleteParty, listPartyNotes, addPartyNote, updatePartyNote, deletePartyNote,
  orderImageUrl, removeOrderImage, todayStr, type Party, type PartyNote,
} from "@/lib/orders/store";

const fmtDate = (d: string) => new Date(d + "T00:00").toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));

// User-made group tabs (kept so empty groups stay visible); people's group_label is the real link.
const GKEY = "parties-groups-v1";
const loadGroups = (): string[] => { try { const v = JSON.parse(localStorage.getItem(GKEY) || "[]"); return Array.isArray(v) ? v.filter((x) => typeof x === "string" && x.trim()) : []; } catch { return []; } };
const saveGroups = (g: string[]) => localStorage.setItem(GKEY, JSON.stringify([...new Set(g.map((x) => x.trim()).filter(Boolean))]));

function PeopleList({ bn }: { bn: boolean }) {
  const [list, setList] = useState<Party[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [view, setView] = useState("order");
  const [saved, setSaved] = useState<string[]>(loadGroups);
  const [sp, setSp] = useSearchParams();
  const tab = sp.get("tab") || "";
  const setTab = (t: string) => setSp(t ? { tab: t } : {}, { replace: true });
  const navigate = useNavigate();
  const reload = useCallback(() => listParties().then((p) => setList(p.filter((x) => x.kind !== "customer"))), []);
  useEffect(() => { reload().finally(() => setLoading(false)); }, [reload]);
  const OTHERS = "__others";
  const tabs = [...new Set([...saved, ...list.map((p) => (p.group_label || "").trim()).filter(Boolean)])];
  const setSavedAll = (g: string[]) => { saveGroups(g); setSaved(loadGroups()); };
  const addGroup = () => {
    const name = (window.prompt(bn ? "নতুন ভাগের নাম (যেমন: কর্মচারী, ভেন্ডর)" : "New group name") || "").trim();
    if (!name) return;
    setSavedAll([...saved, name]); setTab(name);
  };
  const renameGroup = async (g: string) => {
    const name = (window.prompt(bn ? "ভাগের নতুন নাম" : "New name", g) || "").trim();
    if (!name || name === g) return;
    await Promise.all(list.filter((p) => (p.group_label || "").trim() === g).map((p) => updateParty(p.id, { group_label: name })));
    setSavedAll(saved.map((x) => (x === g ? name : x)).concat(saved.includes(g) ? [] : [name]));
    setTab(name); reload();
  };
  const removeGroup = async (g: string) => {
    if (!window.confirm(bn ? `"${g}" ভাগ মুছবেন? ভেতরের লোক মুছবে না, "সব"-এ থাকবে।` : `Delete group "${g}"? People move to Others.`)) return;
    await Promise.all(list.filter((p) => (p.group_label || "").trim() === g).map((p) => updateParty(p.id, { group_label: "" })));
    setSavedAll(saved.filter((x) => x !== g)); setTab(""); reload();
  };
  const add = async () => {
    try {
      const p = await createParty({ kind: "staff", name: "" });
      if (tab) await updateParty(p.id, { group_label: tab });
      navigate(`/parties/${p.id}`);
    }
    catch { toast.error(bn ? "বানানো গেল না" : "Could not create"); }
  };
  const s = q.trim().toLowerCase();
  const shown = list.filter((p) => !s || p.name.toLowerCase().includes(s) || p.phone.includes(s) || (p.group_label || "").toLowerCase().includes(s))
    .filter((p) => { const g = (p.group_label || "").trim(); return !tab || g === tab; });
  const rows = view === "fav" ? shown.filter((p) => p.favorite)
    : view === "name" ? [...shown].sort((x, y) => x.name.localeCompare(y.name))
    : view === "recent" ? [...shown].sort((x, y) => String((y as Party & { created_at?: string }).created_at ?? "").localeCompare(String((x as Party & { created_at?: string }).created_at ?? "")))
    : shown;
  const move = async (p: Party, dir: -1 | 1) => {
    // Swap with the neighbour actually shown on screen, then renumber that shown list.
    const same = [...shown];
    const i = same.findIndex((x) => x.id === p.id);
    if (!same[i + dir]) return;
    [same[i], same[i + dir]] = [same[i + dir], same[i]];
    await Promise.all(same.map((x, k) => (x.sort_order === k ? null : updateParty(x.id, { sort_order: k }))));
    reload();
  };
  const chip = (active: boolean) => `rounded-lg border-2 px-3 py-1.5 text-sm font-semibold ${active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:border-primary/60"}`;
  return (
    <div className="container max-w-6xl py-6 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-bold">{bn ? "কর্মচারী ও অন্যান্য খাতা" : "Staff & others"}</h1>
        <div className="flex flex-wrap justify-end gap-2"><SectionBackupButton sections={["staff"]} label="খাতার ব্যাকআপ" /><Button onClick={add}><Plus className="h-4 w-4 mr-1" />{bn ? "নতুন লোক" : "New person"}</Button></div>
      </div>
      <div className="flex flex-wrap gap-2">
        <button data-ro-ok className={chip(!tab)} onClick={() => setTab("")}>{bn ? "সব" : "All"} ({list.length})</button>
        {tabs.map((g) => (
          <button data-ro-ok key={g} className={chip(tab === g)} onClick={() => setTab(g)}>{g} ({list.filter((p) => (p.group_label || "").trim() === g).length})</button>
        ))}
        <button className="rounded-lg border-2 border-dashed border-primary px-3 py-1.5 text-sm font-semibold text-primary" onClick={addGroup}>+ {bn ? "নতুন ভাগ" : "New group"}</button>
      </div>
      {tab && tab !== OTHERS && (
        <div className="flex gap-4 text-xs">
          <button className="text-primary underline" onClick={() => renameGroup(tab)}>{bn ? "ভাগের নাম বদলান" : "Rename group"}</button>
          <button className="text-destructive underline" onClick={() => removeGroup(tab)}>{bn ? "ভাগ মুছুন" : "Delete group"}</button>
        </div>
      )}
      <ListToolbar q={q} setQ={setQ} placeholder={bn ? "নাম, ফোন বা ভাগ দিয়ে খুঁজুন" : "Search name, phone or group"}
        filter={view} setFilter={setView} options={[
          { value: "order", label: bn ? "নিজের ক্রম" : "My order", count: shown.length },
          { value: "fav", label: bn ? "★ ফেভারিট" : "★ Favorite", count: shown.filter((p) => p.favorite).length },
          { value: "name", label: bn ? "নাম অনুযায়ী (ক–z)" : "By name (A–Z)" },
          { value: "recent", label: bn ? "সর্বশেষ যোগ" : "Newest" },
        ]} />
      {loading ? <Loader2 className="h-6 w-6 animate-spin mx-auto" /> : rows.length === 0 ? (
        <p className="text-center text-muted-foreground py-10">{bn ? "এই ভাগে কেউ নেই — উপরে \"নতুন লোক\" চাপুন" : "No one here yet"}</p>
      ) : (
        <ListTable heads={bn ? ["ক্রম", "নাম", "ভাগ", "কাজ / বিবরণ", "", "অ্যাকশন"] : ["#", "Name", "Group", "Role / details", "", "Actions"]}>
          {rows.map((p, i) => (
            <ListRow wrap key={p.id} rank={i + 1} to={`/parties/${p.id}`} icon={<UserRound className="h-5 w-5" />}
              title={p.name || (bn ? "নাম নেই" : "No name")} sub={p.phone}
              col1={(p.group_label || "").trim() || <span className="text-muted-foreground">—</span>}
              col2={<span className="whitespace-pre-line break-words text-muted-foreground">{[p.role, p.note].filter(Boolean).join(" · ") || "—"}</span>}
              badges={[...(p.favorite ? [{ text: bn ? "ফেভারিট" : "Favorite", tone: "star" as const }] : [])]}
              favorite={!!p.favorite}
              onFav={async () => { await updateParty(p.id, { favorite: !p.favorite }); reload(); }}
              onUp={view === "order" ? () => move(p, -1) : undefined}
              onDown={view === "order" ? () => move(p, 1) : undefined}
              onEdit={() => navigate(`/parties/${p.id}`)}
              onDelete={async () => {
                if (!window.confirm(bn ? "এই লোক মুছে যাবে। নিশ্চিত?" : "Delete this person?")) return;
                try { await deleteParty(p.id); reload(); } catch { toast.error(bn ? "মোছা গেল না" : "Could not delete"); }
              }} />
          ))}
        </ListTable>
      )}
    </div>
  );
}

type Form = { id?: string; on_date: string; at_time: string; details: string; images: string[] };

function Person({ id, bn }: { id: string; bn: boolean }) {
  const [p, setP] = useState<Party | null>(null);
  const [notes, setNotes] = useState<PartyNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<Form | null>(null);
  const [busy, setBusy] = useState(false);
  const [zoom, setZoom] = useState<string | null>(null);
  const [dateQ, setDateQ] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const navigate = useNavigate();
  const ptName = usePdfName(joinName(p?.name || "History", bn ? "খাতা" : "Khata", todayTag()), bn);

  const refresh = useCallback(() => {
    Promise.all([listParties(), listPartyNotes(id)])
      .then(([all, n]) => { setP(all.find((x) => x.id === id) ?? null); setNotes(n); })
      .catch(() => toast.error(bn ? "আনা গেল না" : "Could not load"))
      .finally(() => setLoading(false));
  }, [id, bn]);
  useEffect(refresh, [refresh]);

  if (loading) return <Loader2 className="h-6 w-6 animate-spin mx-auto my-10" />;
  if (!p) return <p className="text-center py-10">{bn ? "পাওয়া যায়নি" : "Not found"}</p>;
  const patch = (x: Partial<Party>) => { setP({ ...p, ...x }); updateParty(p.id, x).catch(() => toast.error(bn ? "সেভ হলো না" : "Could not save")); };

  const save = async () => {
    if (!form) return;
    if (!form.details.trim() && !form.images.length) { toast.error(bn ? "কিছু লিখুন বা ছবি দিন" : "Write something or add a photo"); return; }
    setBusy(true);
    try {
      const row = { on_date: form.on_date, at_time: form.at_time, details: form.details, images: form.images };
      if (form.id) await updatePartyNote(form.id, row); else await addPartyNote({ ...row, party_id: p.id });
      setForm(null); refresh();
    } catch { toast.error(bn ? "সেভ হলো না" : "Could not save"); }
    setBusy(false);
  };

  const pdf = async () => {
    toast.info(bn ? "PDF তৈরি হচ্ছে…" : "Making PDF…");
    const frame = document.createElement("iframe");
    frame.style.cssText = "position:fixed;left:-10000px;top:0;width:800px;height:1200px;border:0";
    document.body.appendChild(frame);
    const w = frame.contentWindow!;
    const urls: Record<string, string> = {};
    await Promise.all(notes.flatMap((n) => n.images).map(async (x) => { const u = await orderImageUrl(x); if (u) urls[x] = u; }));
    // Group entries by date (newest first, as listed) → one dated card per day with a numbered table.
    const byDate = new Map<string, typeof notes>();
    notes.forEach((n) => { const k = n.on_date || "—"; byDate.set(k, [...(byDate.get(k) ?? []), n]); });
    let no = 0;
    const rows = [...byDate.entries()].map(([d, list]) => `<section class="day"><div class="dayh"><span>${fmtDate(d)}</span><span class="cnt">${list.length} ${bn ? "টা লেখা" : "entries"}</span></div>
<table><thead><tr><th class="c1">#</th><th class="c2">${bn ? "সময়" : "Time"}</th><th>${bn ? "বিবরণ" : "Details"}</th></tr></thead><tbody>
${list.map((n) => { no += 1; return `<tr><td class="c1">${no}</td><td class="c2">${esc(n.at_time || "—")}</td><td><div class="t">${esc(n.details) || "—"}</div>${n.images.length ? `<div class="imgs">${n.images.map((x) => urls[x] ? `<img src="${urls[x]}">` : "").join("")}</div>` : ""}</td></tr>`; }).join("")}
</tbody></table></section>`).join("");
    const first = notes.length ? fmtDate(notes[notes.length - 1].on_date) : "—";
    const last = notes.length ? fmtDate(notes[0].on_date) : "—";
    w.document.open();
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(ptName.title)}</title>
<link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;600;700&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box}
body{font-family:'Hind Siliguri',sans-serif;margin:0;color:#1a1a2e;background:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.page{max-width:760px;margin:0 auto;padding:28px 26px}
.bar{height:6px;background:linear-gradient(90deg,#2b2d6e,#14a3a3);border-radius:3px;margin-bottom:18px}
.top{display:flex;justify-content:space-between;align-items:flex-start;gap:16px}
.brand{font-weight:700;color:#2b2d6e;font-size:15px}
.doc{background:#eef0fa;border-radius:10px;padding:10px 14px;text-align:right}
.doc b{display:block;color:#2b2d6e;font-size:16px}
.doc span{font-size:12px;color:#666}
.card{margin-top:16px;border:2px solid #2b2d6e;border-radius:12px;padding:14px 16px;display:grid;grid-template-columns:1fr auto;gap:8px 16px}
.card h1{margin:0;font-size:24px;color:#2b2d6e}
.card .ph{font-size:14px;color:#333}
.card .nt{grid-column:1/-1;white-space:pre-line;font-size:13px;color:#555;border-top:1px dashed #ccd;padding-top:8px}
.stats{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:14px 0 6px}
.st{background:#f4f6fb;border-radius:10px;padding:10px 12px}
.st span{display:block;font-size:11px;color:#777}
.st b{font-size:16px;color:#2b2d6e}
.day{margin-top:16px;page-break-inside:avoid}
.dayh{display:flex;justify-content:space-between;background:#2b2d6e;color:#fff;padding:7px 12px;border-radius:8px 8px 0 0;font-weight:700;font-size:14px}
.cnt{font-weight:400;font-size:12px;opacity:.85}
table{width:100%;border-collapse:collapse;border:1.5px solid #d8d8e8;border-top:0}
th{background:#eef0fa;color:#2b2d6e;text-align:left;font-size:12px;padding:6px 10px}
td{border-top:1px solid #e5e5ef;padding:8px 10px;vertical-align:top;font-size:13px}
tr:nth-child(even) td{background:#fafbff}
.c1{width:34px;text-align:center;color:#2b2d6e;font-weight:700}
.c2{width:80px;color:#555}
.t{white-space:pre-line;line-height:1.65}
.imgs{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
img{max-width:46%;max-height:200px;border:1px solid #ddd;border-radius:6px}
.foot{margin-top:24px;text-align:center;font-size:11px;color:#999;border-top:1px solid #e5e5ef;padding-top:10px}
</style></head>
<body><div class="page">
<div class="bar"></div>
<div class="top"><div class="brand">PressForma</div><div class="doc"><b>${bn ? "কাজের খাতা / ইতিহাস" : "Work history"}</b><span>${bn ? "ছাপার তারিখ" : "Printed"}: ${fmtDate(todayStr())}</span></div></div>
<div class="card"><h1>${esc(p.name || "—")}</h1><div class="ph">${esc(p.phone || "")}</div>${p.note ? `<div class="nt">${esc(p.note)}</div>` : ""}</div>
<div class="stats"><div class="st"><span>${bn ? "মোট লেখা" : "Total entries"}</span><b>${notes.length}</b></div><div class="st"><span>${bn ? "প্রথম তারিখ" : "First date"}</span><b>${first}</b></div><div class="st"><span>${bn ? "শেষ তারিখ" : "Last date"}</span><b>${last}</b></div></div>
${rows || "<p style='color:#888'>—</p>"}
<div class="foot">PressForma</div>
</div>
</body></html>`);
    w.document.close();
    try {
      await new Promise((r) => setTimeout(r, 300));
      await (w.document as Document & { fonts?: FontFaceSet }).fonts?.ready;
      await Promise.all([...w.document.images].map((im) => im.complete ? null : new Promise((r) => { im.onload = im.onerror = r; })));
      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import("html2canvas-pro"), import("jspdf")]);
      const page = w.document.querySelector(".page") as HTMLElement;
      const canvas = await html2canvas(page, { scale: 2, useCORS: true, backgroundColor: "#ffffff", windowWidth: 800 });
      const doc = new jsPDF({ unit: "mm", format: "a4" });
      const pw = 210, ph = 297, imgH = (canvas.height * pw) / canvas.width;
      const pagePx = Math.floor((ph * canvas.width) / pw);
      for (let y = 0, i = 0; y < canvas.height; y += pagePx, i++) {
        const part = document.createElement("canvas");
        part.width = canvas.width; part.height = Math.min(pagePx, canvas.height - y);
        part.getContext("2d")!.drawImage(canvas, 0, -y);
        if (i) doc.addPage();
        doc.addImage(part.toDataURL("image/jpeg", 0.92), "JPEG", 0, 0, pw, (part.height * pw) / canvas.width);
      }
      void imgH;
      const blob = doc.output("blob");
      const name = `${(p.name || "khata").replace(/[\\/:*?"<>|]/g, "")}.pdf`;
      const file = new File([blob], name, { type: "application/pdf" });
      const nav = navigator as Navigator & { canShare?: (d: unknown) => boolean };
      if (matchMedia("(pointer: coarse)").matches && nav.canShare?.({ files: [file] })) {
        try { await navigator.share({ files: [file], title: name }); return; } catch (e) { if ((e as DOMException).name === "AbortError") return; }
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a"); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    } catch {
      toast.error(bn ? "PDF বানানো গেল না" : "Could not make PDF");
    } finally { frame.remove(); }
  };

  return (
    <div className="container max-w-5xl py-6 space-y-4">
      <div className="flex gap-2 flex-wrap">
        <Button variant="outline" onClick={() => navigate("/parties")}><ArrowLeft className="h-4 w-4 mr-1" />{bn ? "সবাই" : "Everyone"}</Button>
        {ptName.field}
        <Button data-ro-ok variant="outline" onClick={pdf}><FileDown className="h-4 w-4 mr-1" />{bn ? "PDF ডাউনলোড" : "Download PDF"}</Button>
        {p.phone && <Button variant="outline" asChild><a href={`tel:${p.phone}`}><Phone className="h-4 w-4 mr-1" />{bn ? "ফোন" : "Call"}</a></Button>}
      </div>

      <div className="rounded-xl border-2 border-border p-4 bg-card space-y-2">
        <div className="grid sm:grid-cols-2 gap-2">
          <Input className="text-lg font-bold" defaultValue={p.name} placeholder={bn ? "নাম" : "Name"} onBlur={(e) => patch({ name: e.target.value })} />
          <Input inputMode="tel" defaultValue={p.phone} placeholder={bn ? "ফোন নম্বর" : "Phone"} onBlur={(e) => patch({ phone: e.target.value })} />
        </div>
        {(p.phones ?? []).map((ph, k) => <div key={k} className="flex gap-2"><Input inputMode="tel" defaultValue={ph} placeholder={bn ? `আরেকটা নম্বর ${k + 2}` : `Phone ${k + 2}`} onBlur={(e) => { const next = [...(p.phones ?? [])]; next[k] = e.target.value; patch({ phones: next }); }} /><Button variant="ghost" size="sm" className="text-destructive" onClick={() => patch({ phones: (p.phones ?? []).filter((_, i) => i !== k) })}>✕</Button></div>)}
        <Button variant="outline" size="sm" onClick={() => patch({ phones: [...(p.phones ?? []), ""] })}><Plus className="h-4 w-4 mr-1" />{bn ? "আরেকটা নম্বর" : "Add another number"}</Button>
        <label className="flex items-center gap-2 text-sm"><span className="shrink-0 font-semibold">{bn ? "ভাগ:" : "Group:"}</span>
          <select className="h-10 flex-1 rounded-md border-2 border-input bg-background px-2" value={p.group_label ?? ""} onChange={(e) => {
            let v = e.target.value;
            if (v === "__new") { v = (window.prompt(bn ? "নতুন ভাগের নাম" : "New group name") || "").trim(); if (!v) return; saveGroups([...loadGroups(), v]); }
            patch({ group_label: v });
          }}>
            <option value="">{bn ? "— ভাগ নেই —" : "— No group —"}</option>
            {[...new Set([...loadGroups(), ...(p.group_label ? [p.group_label] : [])])].map((g) => <option key={g} value={g}>{g}</option>)}
            <option value="__new">{bn ? "+ নতুন ভাগ" : "+ New group"}</option>
          </select>
        </label>
        <WrittenNotes bn={bn} value={p.note ?? ""} onChange={(note) => patch({ note })} title={bn ? "বিবরণ / লিখিত নোট" : "Details / written notes"} />
        <PhotoBox images={p.images ?? []} folder={`people/${p.id}/profile`} bn={bn} onChange={(images) => patch({ images })} />
      </div>

      {!form && <div className="flex items-center justify-between gap-2 rounded-xl border-2 border-primary/40 bg-primary/5 p-3">
        <div><h2 className="font-display text-lg font-bold">{bn ? "দৈনিক হিসাব" : "Daily log"}</h2><p className="text-xs text-muted-foreground">{bn ? "প্রতিদিন কী হলো, কত দিলেন — তারিখ দিয়ে লিখে রাখুন" : "Dated notes of what happened"}</p></div>
        <Button size="sm" onClick={() => setForm({ on_date: todayStr(), at_time: "", details: "", images: [] })}><Plus className="h-4 w-4 mr-1" />{bn ? "আজকের হিসাব লিখুন" : "Add today"}</Button>
      </div>}

      {form && (
        <div className="rounded-xl border-2 border-primary p-4 bg-card space-y-3">
          <div className="flex items-center gap-4 flex-wrap text-sm">
            <label className="flex items-center gap-2"><span>{bn ? "তারিখ:" : "Date:"}</span>
              <Input type="date" className="w-auto" value={form.on_date} onChange={(e) => setForm({ ...form, on_date: e.target.value || todayStr() })} /></label>
            <label className="flex items-center gap-2"><span>{bn ? "সময়:" : "Time:"}</span>
              <Input type="time" className="w-auto" value={form.at_time} onChange={(e) => setForm({ ...form, at_time: e.target.value })} /></label>
          </div>
          <Textarea autoFocus rows={6} value={form.details} onChange={(e) => setForm({ ...form, details: e.target.value })} placeholder={bn ? "বিস্তারিত — যা খুশি লিখুন" : "Details — write anything"} />
          <PhotoBox images={form.images} folder={`people/${p.id}`} bn={bn} pasteActive onChange={(images) => setForm({ ...form, images })} />
          <div className="flex gap-2">
            <Button size="lg" className="flex-1" onClick={save} disabled={busy}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : (bn ? "লিখে রাখুন" : "Save")}</Button>
            <Button size="lg" variant="ghost" onClick={() => setForm(null)}>{bn ? "বাতিল" : "Cancel"}</Button>
          </div>
        </div>
      )}

      {notes.length > 0 && <label className="flex items-center gap-2 text-sm"><span className="shrink-0 font-semibold">{bn ? "তারিখ দিয়ে খুঁজুন:" : "Find by date:"}</span>
        <Input type="date" className="w-auto" value={dateQ} onChange={(e) => setDateQ(e.target.value)} />
        {dateQ && <button className="text-xs text-primary underline" onClick={() => setDateQ("")}>{bn ? "সব দেখুন" : "Show all"}</button>}</label>}
      <div className="overflow-hidden rounded-xl border-2 border-border bg-card divide-y divide-border">
        {notes.length === 0 && <p className="text-center text-sm text-muted-foreground py-6">{bn ? "এখনো কিছু লেখা হয়নি" : "Nothing yet"}</p>}
        {[...notes].filter((n) => !dateQ || n.on_date === dateQ).sort((x, y) => (y.on_date + (y.at_time ?? "")).localeCompare(x.on_date + (x.at_time ?? ""))).map((n) => (
          <div key={n.id} className="text-sm">
            <button data-ro-ok type="button" className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-muted/50" onClick={() => setOpenId(openId === n.id ? null : n.id)}>
              <b className="shrink-0 tabular-nums">{fmtDate(n.on_date)}{n.at_time ? <span className="font-normal text-muted-foreground"> · {n.at_time}</span> : null}</b>
              <span className="min-w-0 flex-1 whitespace-pre-line break-words">{n.details || "—"}</span>
              {n.images.length > 0 && <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-xs">{bn ? `${n.images.length}টা ছবি` : `${n.images.length} photos`}</span>}
            </button>
            {openId === n.id && <div className="space-y-2 bg-muted/30 px-3 pb-3 pt-1">
              {n.details && <p className="whitespace-pre-line break-words"><Linkify text={n.details} /></p>}
              {n.images.length > 0 && <div className="flex flex-wrap gap-2">{n.images.map((x) => <Thumb key={x} path={x} onOpen={setZoom} />)}</div>}
              <span className="flex gap-3 text-xs">
                <button className="text-primary underline" onClick={() => { setForm({ id: n.id, on_date: n.on_date, at_time: n.at_time ?? "", details: n.details, images: n.images }); window.scrollTo({ top: 0, behavior: "smooth" }); }}>{bn ? "ঠিক করুন" : "Edit"}</button>
                <button className="text-destructive underline" onClick={async () => { if (window.confirm(bn ? "মুছবেন?" : "Delete?")) { n.images.forEach(removeOrderImage); await deletePartyNote(n.id); refresh(); } }}>{bn ? "মুছুন" : "Delete"}</button>
              </span>
            </div>}
          </div>
        ))}
      </div>

      <div className="pt-2">
        <Button size="lg" className="w-full" onClick={() => { (document.activeElement as HTMLElement | null)?.blur(); setTimeout(() => toast.success(bn ? "সেভ হয়েছে" : "Saved"), 50); }}><Check className="h-4 w-4 mr-1" />{bn ? "সেভ করুন" : "Save"}</Button>
      </div>
      <Zoom url={zoom} onClose={() => setZoom(null)} />
    </div>
  );
}

export default function Parties() {
  const { lang } = useI18n();
  const bn = lang === "bn";
  const { user, loading } = useAuth();
  const { partyId } = useParams();
  if (loading) return null;
  if (!loading && !user) {
    return <div className="container max-w-3xl py-8"><GuestStartCard titleBn="কর্মচারী ও অন্যান্য খাতা" titleEn="Staff & Others Book" descBn="কর্মচারী ও অন্যান্যদের দৈনিক নোট জমা রাখতে এক ক্লিকে গেস্ট হিসেবে শুরু করুন বা সাইন ইন করুন।" descEn="Start a 1-click guest account or sign in to keep dated staff and party notes." /></div>;
  }
  return partyId ? <Person id={partyId} bn={bn} /> : <PeopleList bn={bn} />;
}
