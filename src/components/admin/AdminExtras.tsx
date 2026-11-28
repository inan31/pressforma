import { useEffect, useState } from "react";
import { Plus, Trash2, Pencil, Save, X, ImagePlus, Share2, Copy, ArrowUp, ArrowDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { adminCall } from "@/lib/admin";
import { toast } from "sonner";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;
const when = (s: string) => new Date(s).toLocaleString("en-GB");

type Note = { id: string; body: string; created_at: string; sort_order: number };

/** Admin's notes about one member, shown like the Notes page's written notes (share, copy, move, edit, delete). */
export function MemberNoteList({ id, legacy }: { id: string; legacy: string }) {
  const [rows, setRows] = useState<Note[] | null>(null), [text, setText] = useState(""), [adding, setAdding] = useState(false), [edit, setEdit] = useState<string | null>(null), [editText, setEditText] = useState(""), [busy, setBusy] = useState(false);
  const load = async () => { const { data } = await db.from("admin_member_notes").select("id,body,created_at,sort_order").eq("user_id", id).order("sort_order").order("created_at", { ascending: false }); setRows(data ?? []); };
  useEffect(() => { void load(); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  const add = async () => { if (!text.trim()) return; setBusy(true); const top = Math.min(1, ...(rows ?? []).map(r => r.sort_order)) - 1; const { error } = await db.from("admin_member_notes").insert({ user_id: id, body: text.trim(), sort_order: top }); setBusy(false); if (error) { toast.error("Could not save note"); return; } setText(""); setAdding(false); void load(); };
  const saveEdit = async (nid: string) => { if (!editText.trim()) return; const { error } = await db.from("admin_member_notes").update({ body: editText.trim() }).eq("id", nid); if (error) { toast.error("Could not update note"); return; } setEdit(null); void load(); };
  const del = async (nid: string) => { if (!window.confirm("Delete this note?")) return; await db.from("admin_member_notes").delete().eq("id", nid); void load(); };
  const move = async (i: number, d: -1 | 1) => { if (!rows) return; const next = [...rows]; const j = i + d; if (j < 0 || j >= next.length) return; [next[i], next[j]] = [next[j], next[i]]; setRows(next); await Promise.all(next.map((n, k) => db.from("admin_member_notes").update({ sort_order: k }).eq("id", n.id))); };
  const copy = async (b: string) => { try { await navigator.clipboard.writeText(b); toast.success("Copied"); } catch { toast.error("Copy failed"); } };
  const share = async (b: string) => { if (navigator.share) { try { await navigator.share({ text: b }); } catch { /* cancelled */ } } else void copy(b); };
  const ib = "h-8 w-8";
  return <section className="space-y-3 rounded-xl border-2 border-border bg-muted/30 p-3">
    <div className="flex items-center gap-2"><b className="flex-1 text-sm">Written Notes <span className="ml-1 rounded-full bg-muted px-2 text-xs">{rows?.length ?? 0}</span></b>
      <Button type="button" size="sm" onClick={() => setAdding(v => !v)}><Plus />New Note</Button></div>
    {adding && <div className="space-y-2 rounded-lg border-2 border-border bg-card p-3"><Textarea aria-label="New note" placeholder="Write a note about this member" maxLength={10000} value={text} onChange={e => setText(e.target.value)} /><div className="flex gap-2"><Button type="button" size="sm" disabled={busy || !text.trim()} onClick={add}><Save />Save</Button><Button type="button" size="sm" variant="outline" onClick={() => { setAdding(false); setText(""); }}><X />Cancel</Button></div></div>}
    {rows === null ? <p className="text-sm text-muted-foreground">Loading…</p> : <>
      {rows.map((n, i) => <article key={n.id} className="rounded-lg border-2 border-border bg-card p-3">
        {edit === n.id ? <div className="space-y-2"><Textarea value={editText} maxLength={10000} onChange={e => setEditText(e.target.value)} /><div className="flex gap-2"><Button type="button" size="sm" onClick={() => saveEdit(n.id)}><Save />Save</Button><Button type="button" size="sm" variant="outline" onClick={() => setEdit(null)}><X />Cancel</Button></div></div>
          : <p data-no-tx className="whitespace-pre-wrap break-words text-sm">{n.body}</p>}
        <div className="mt-2 flex flex-wrap items-center gap-1 border-t border-border pt-2"><span className="flex-1 text-xs text-muted-foreground">{when(n.created_at)}</span>
          <Button type="button" size="icon" variant="ghost" className={ib} aria-label="Share" onClick={() => share(n.body)}><Share2 /></Button>
          <Button type="button" size="icon" variant="ghost" className={ib} aria-label="Copy" onClick={() => copy(n.body)}><Copy /></Button>
          <Button type="button" size="icon" variant="ghost" className={ib} aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp /></Button>
          <Button type="button" size="icon" variant="ghost" className={ib} aria-label="Move down" disabled={i === rows.length - 1} onClick={() => move(i, 1)}><ArrowDown /></Button>
          <Button type="button" size="icon" variant="ghost" className={ib} aria-label="Edit" onClick={() => { setEdit(n.id); setEditText(n.body); }}><Pencil /></Button>
          <Button type="button" size="icon" variant="ghost" className={`${ib} text-destructive`} aria-label="Delete" onClick={() => del(n.id)}><Trash2 /></Button></div>
      </article>)}
      {legacy.trim() && <article className="space-y-1 rounded-lg border border-dashed border-border bg-card p-3"><span className="text-xs text-muted-foreground">Previous Notes</span><p data-no-tx className="whitespace-pre-wrap break-words text-sm">{legacy}</p></article>}
      {!rows.length && !legacy.trim() && <p className="text-sm text-muted-foreground">No notes yet</p>}
    </>}
  </section>;
}

/** Pick photos for a daily log line; uploads into the private admin bucket under the member id. */
export function LogImagePicker({ id, paths, setPaths }: { id: string; paths: string[]; setPaths: (p: string[]) => void }) {
  const [busy, setBusy] = useState(false);
  const pick = async (files: FileList | null) => {
    if (!files?.length) return; setBusy(true); const out = [...paths];
    for (const f of Array.from(files).slice(0, 10 - paths.length)) {
      const ext = (f.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
      const path = `${id}/${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage.from("admin-files").upload(path, f, { contentType: f.type || "image/jpeg" });
      if (error) toast.error("Photo upload failed"); else out.push(path);
    }
    setPaths(out); setBusy(false);
  };
  return <div className="flex flex-wrap items-center gap-2">
    <Button type="button" variant="outline" disabled={busy || paths.length >= 10} asChild><label className="cursor-pointer"><ImagePlus />{busy ? "Uploading…" : "Add Photos"}<input type="file" accept="image/*" multiple className="hidden" onChange={e => { void pick(e.target.files); e.target.value = ""; }} /></label></Button>
    {paths.length > 0 && <span className="text-sm text-muted-foreground">{paths.length} photo(s)</span>}
    {paths.length > 0 && <Button type="button" size="sm" variant="ghost" onClick={() => setPaths([])}>Remove photos</Button>}
  </div>;
}

export function LogImages({ paths }: { paths: string[] }) {
  const [urls, setUrls] = useState<string[]>([]);
  useEffect(() => { if (!paths?.length) return; let alive = true; supabase.storage.from("admin-files").createSignedUrls(paths, 3600).then(({ data }) => { if (alive) setUrls((data ?? []).map(d => d.signedUrl).filter(Boolean) as string[]); }); return () => { alive = false; }; }, [paths]);
  if (!urls.length) return null;
  return <span className="mt-2 flex flex-wrap gap-2">{urls.map(u => <a key={u} href={u} target="_blank" rel="noreferrer"><img src={u} alt="Log attachment" className="h-16 w-16 rounded-md border border-border object-cover" /></a>)}</span>;
}

type AdminRow = { id: string; name: string; email: string; phone: string; company: string; since: string; by: string };
/** Everyone with admin power, when it was given and by whom; removal goes through the audited server check. */
export function AdminList({ onOpen }: { onOpen: (id: string) => void }) {
  const [rows, setRows] = useState<AdminRow[] | null>(null), [me, setMe] = useState(""), [err, setErr] = useState("");
  const load = () => adminCall<{ rows: AdminRow[]; me: string }>("admins", {}).then(r => { setRows(r.rows.sort((a, b) => b.since.localeCompare(a.since))); setMe(r.me); }).catch(e => setErr((e as Error).message));
  useEffect(() => { void load(); }, []);
  const remove = async (r: AdminRow) => {
    if (!window.confirm(`Remove admin privileges from ${r.name}?`)) return;
    const { error } = await db.rpc("admin_set_admin", { p_user: r.id, p_on: false });
    if (error) { toast.error(/yourself/i.test(error.message) ? "You cannot remove yourself" : /Last admin/i.test(error.message) ? "Cannot remove the last admin" : "Action failed"); return; }
    toast.success("Admin privileges removed"); void load();
  };
  if (err) return <p className="text-destructive">{err}</p>;
  if (!rows) return <p className="text-muted-foreground">Loading…</p>;
  return <div className="space-y-3">
    <p className="text-sm text-muted-foreground">Total admins: {rows.length}. To add a new admin, open a member → "Devices & Security" → "Make Admin".</p>
    <div className="divide-y divide-border rounded-lg border border-border">{rows.map(r => <div key={r.id} className="flex flex-wrap items-center gap-3 p-3">
      <div className="min-w-0 flex-1"><button type="button" className="font-semibold underline-offset-2 hover:underline" data-no-tx onClick={() => onOpen(r.id)}>{r.name}</button>{r.id === me && <span className="ml-2 text-xs text-success">(You)</span>}
        <span data-no-tx className="block break-all text-xs text-muted-foreground">{[r.company, r.phone, r.email].filter(Boolean).join(" · ")}</span>
        <span className="block text-xs text-muted-foreground">Admin since: {when(r.since)}{r.by ? ` · Granted by: ${r.by}` : ""}</span></div>
      {r.id !== me && rows.length > 1 && <Button size="sm" variant="destructive" onClick={() => remove(r)}>Remove Admin</Button>}
    </div>)}</div>
  </div>;
}

type PartyNote = { id: string; on_date: string; details: string; at_time: string };
/** Dated notes of one staff/other party, shown under that party in saved work. */
export function PartyNotesList({ userId, partyId }: { userId: string; partyId: string }) {
  const [rows, setRows] = useState<PartyNote[] | null>(null);
  useEffect(() => { adminCall<{ rows: PartyNote[] }>("work", { id: userId, table: "party_notes", party: partyId, page: 1 }).then(r => setRows(r.rows)).catch(() => setRows([])); }, [userId, partyId]);
  if (!rows) return <p className="text-xs text-muted-foreground">Loading dated notes…</p>;
  if (!rows.length) return <p className="text-xs text-muted-foreground">No dated notes</p>;
  return <div className="space-y-1">{rows.map(n => <p key={n.id} className="text-sm"><strong>{new Date(n.on_date).toLocaleDateString("en-GB")}{n.at_time ? ` ${n.at_time}` : ""}</strong> · <span data-no-tx className="whitespace-pre-wrap">{n.details}</span></p>)}</div>;
}
