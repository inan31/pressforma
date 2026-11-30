import { useEffect, useState } from 'react';
import { Folder, ArrowLeft, Image as ImageIcon, Video, Mic, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { adminCall, adminFetchMedia } from '@/lib/admin';
import { savedStage } from '@/lib/savedWork';

type F = { id: string; title: string; subtitle: string; group_label: string; deleted_at: string | null; created_at: string };
type N = { id: string; folder_id: string; kind: string; body: string; image_path: string | null; audio_path: string | null; deleted_at: string | null; created_at: string };
const date = (s?: string | null) => (s ? new Date(s).toLocaleDateString('en-GB') : '');

function AdminNoteMedia({ memberId, kind, path, alt }: { memberId: string; kind: string; path: string | null; alt: string }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!path) return;
    let active = true;
    let objectUrl: string | null = null;
    const bucket = kind === 'audio' ? 'note-audio' : path.endsWith('.mp4') ? 'work-videos' : 'note-images';
    adminFetchMedia(memberId, bucket, path)
      .then(blob => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
      })
      .catch(() => {});
    return () => { active = false; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [memberId, kind, path]);
  if (!path) return kind === 'audio' ? null : <div className="aspect-square bg-muted" />;
  if (!url) return kind === 'audio' ? <p className="mt-2 text-xs text-muted-foreground">Loading…</p> : <div className="aspect-square animate-pulse bg-muted" />;
  if (kind === 'audio') return <audio src={url} controls className="mt-2 w-full" />;
  if (kind === 'video') return <video src={url} controls className="aspect-square w-full bg-muted object-cover" />;
  return <a href={url} target="_blank" rel="noopener noreferrer"><img src={url} alt={alt} loading="lazy" className="aspect-square w-full object-cover" /></a>;
}

/** Admin read-only view of a member's notes, folder by folder, like the member sees them. */
export function MemberNotes({ id }: { id: string }) {
  const [data, setData] = useState<{ folders: F[]; notes: N[] } | null>(null);
  const [err, setErr] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => { adminCall<{ folders: F[]; notes: N[] }>('notes-tree', { id }).then(setData).catch(() => setErr('Could not load notes')); }, [id]);
  if (err) return <p className="text-destructive">{err}</p>;
  if (!data) return <p>Loading…</p>;
  if (!data.folders.length) return <p className="text-muted-foreground">No note folders</p>;
  const folder = data.folders.find(f => f.id === open);
  if (folder) {
    const list = data.notes.filter(n => n.folder_id === folder.id);
    const media = list.filter(n => n.kind === 'image' || n.kind === 'video');
    return <div className="space-y-4">
      <Button variant="outline" size="sm" onClick={() => setOpen(null)}><ArrowLeft />All Folders</Button>
      <div><h3 className="text-lg font-bold">{folder.title || 'Untitled'}</h3>{folder.subtitle && <p className="text-sm text-muted-foreground">{folder.subtitle}</p>}{folder.deleted_at && <p className="text-sm text-destructive">In Recycle Bin</p>}</div>
      {media.length > 0 && <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{media.map(n => <figure key={n.id} className="overflow-hidden rounded-lg border-2 border-border">
        <AdminNoteMedia memberId={id} kind={n.kind} path={n.image_path} alt={n.body || 'Photo'} />
        <figcaption className="p-2 text-xs"><span className="text-muted-foreground">{date(n.created_at)}{n.deleted_at ? ' · Deleted' : ''}</span>{n.body && <span className="block break-words">{n.body}</span>}</figcaption></figure>)}</div>}
      {list.filter(n => n.kind === 'audio').map(n => <div key={n.id} className="rounded-lg border border-border p-3"><p className="text-sm font-semibold">{n.body || 'Voice'} <span className="font-normal text-muted-foreground">· {date(n.created_at)}{n.deleted_at ? ' · Deleted' : ''}</span></p><AdminNoteMedia memberId={id} kind="audio" path={n.audio_path} alt={n.body || 'Voice'} /></div>)}
      {list.filter(n => n.kind === 'text').map(n => <div key={n.id} className="rounded-lg border border-border p-3"><p className="text-xs text-muted-foreground">{date(n.created_at)}{n.deleted_at ? ' · Deleted' : ''}</p><p className="whitespace-pre-wrap break-words">{n.body}</p></div>)}
      {!list.length && <p className="text-muted-foreground">Folder is empty</p>}
    </div>;
  }
  return <div className="grid gap-3 sm:grid-cols-2">{data.folders.map(f => {
    const list = data.notes.filter(n => n.folder_id === f.id), c = (k: string) => list.filter(n => n.kind === k).length;
    return <button key={f.id} onClick={() => setOpen(f.id)} className="flex items-start gap-3 rounded-lg border-2 border-border p-3 text-left hover:border-primary">
      <Folder className="h-8 w-8 shrink-0 text-primary" /><span className="min-w-0"><span className="block break-words font-semibold">{f.title || 'Untitled'}{f.deleted_at && <span className="text-destructive"> · In Recycle Bin</span>}</span>
        {f.group_label && <span className="block text-xs text-muted-foreground">Group: {f.group_label}</span>}
        <span className="mt-1 flex flex-wrap gap-3 text-xs text-muted-foreground"><span><ImageIcon className="inline h-3 w-3" /> {c('image')}</span><span><Video className="inline h-3 w-3" /> {c('video')}</span><span><Mic className="inline h-3 w-3" /> {c('audio')}</span><span><FileText className="inline h-3 w-3" /> {c('text')}</span><span>{date(f.created_at)}</span></span></span></button>;
  })}</div>;
}

const money = (v: unknown) => (v != null && v !== '' && Number(v) ? `৳${Number(v).toLocaleString('en-US')}` : '');
/** Simple, readable card for one saved record — no internal ids or technical fields. */
export function WorkCard({ row, table }: { row: Record<string, unknown>; table: string }) {
  const s = (k: string) => (row[k] == null ? '' : String(row[k]));
  const title = s('job_name') || s('name') || s('title') || s('number') || s('details') || s('customer') || 'Untitled';
  const who = [s('customer') || s('client_name'), s('client_company'), s('phone') || s('client_phone')].filter(Boolean).join(' · ');
  const stage = ['digital_jobs', 'gang_layouts', 'magazine_plans', 'job_quotations', 'custom_quotations'].includes(table) ? (s('status') === 'final' || savedStage(row.data) === 'final' ? 'Final' : 'Draft') : '';
  const items = Array.isArray(row.items) ? (row.items as Record<string, unknown>[]) : [];
  return <div className="rounded-lg border-2 border-border p-3">
    <div className="flex flex-wrap items-baseline gap-2"><strong className="break-words">{title.slice(0, 160)}</strong>{stage && <span className="rounded bg-muted px-2 text-xs">{stage}</span>}{row.deleted_at ? <span className="text-xs text-destructive">In Recycle Bin</span> : null}<span className="ml-auto font-bold text-primary">{money(row.grand_total ?? row.price ?? row.amount)}</span></div>
    {who && <p className="text-sm text-muted-foreground">{who}</p>}
    {(s('note') || s('role') || s('step')) && <p className="whitespace-pre-wrap break-words text-sm">{[s('role'), s('step'), s('note')].filter(Boolean).join(' · ')}</p>}
    {items.length > 0 && <ul className="mt-1 list-disc pl-5 text-sm">{items.map((it, i) => <li key={i}>{String(it.name ?? it.title ?? '')} {it.qty ? `× ${it.qty}` : ''}</li>)}</ul>}
    <p className="mt-1 text-xs text-muted-foreground">{date(s('on_date') || s('billed_on') || s('created_at'))}{s('due_date') ? ` · Due ${date(s('due_date'))}` : ''}{row.done === true ? ' · Done' : ''}</p>
  </div>;
}
