import { useEffect, useRef, useState } from 'react';
import { ImagePlus, Video, Loader2, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { preparePhoto, prepareVideo, type PreparedMedia } from '@/lib/mediaCompression';
import { formatBytes } from '@/lib/usage';

/** All new work uploads are reviewed before storage; failures leave existing records untouched. */
export default function MediaUpload({ bn, onUpload, video = true }: { bn: boolean; onUpload: (media: PreparedMedia) => Promise<void>; video?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const controller = useRef<AbortController | null>(null);
  const [open, setOpen] = useState(false); const [busy, setBusy] = useState(false); const [saving, setSaving] = useState(false);
  const [progress, setProgress] = useState(0); const [media, setMedia] = useState<PreparedMedia | null>(null); const [preview, setPreview] = useState('');
  useEffect(() => { if (!media) { setPreview(''); return; } const url = URL.createObjectURL(media.blob); setPreview(url); return () => URL.revokeObjectURL(url); }, [media]);
  useEffect(() => () => controller.current?.abort(), []);
  const close = () => { if (saving) return; controller.current?.abort(); setOpen(false); setMedia(null); };
  async function select(file?: File) {
    if (!file) return;
    setOpen(true); setBusy(true); setMedia(null); setProgress(0);
    const abort = new AbortController(); controller.current = abort;
    try { const result = file.type.startsWith('video/') ? await prepareVideo(file, setProgress, abort.signal) : await preparePhoto(file); if (!abort.signal.aborted) setMedia(result); }
    catch (e) { if (!abort.signal.aborted) { toast.error(e instanceof Error ? e.message : (bn ? 'ফাইল ছোট করা যায়নি। আবার চেষ্টা করুন।' : 'Could not prepare file. Please retry.')); setOpen(false); } }
    finally { setBusy(false); }
  }
  return <>
    <Button variant="outline" size="sm" onClick={() => input.current?.click()}><ImagePlus className="h-4 w-4" />{video && <Video className="h-4 w-4" />}{bn ? (video ? 'ছবি / ভিডিও দিন' : 'ছবি দিন') : (video ? 'Add photo / video' : 'Add photo')}</Button>
    <input ref={input} type="file" accept={video ? 'image/jpeg,image/png,image/webp,image/avif,video/*' : 'image/jpeg,image/png,image/webp,image/avif'} className="hidden" onChange={e => { void select(e.target.files?.[0]); e.target.value = ''; }} />
    <Dialog open={open} onOpenChange={v => { if (!v) close(); }}><DialogContent className="max-h-[90dvh] overflow-y-auto"><DialogHeader><DialogTitle>{bn ? 'ফাইল দেখে সেভ করুন' : 'Review before saving'}</DialogTitle><DialogDescription>{bn ? 'ডাউনলোডে এই কপিটিই পাবেন। ছাপার আসল ডিজাইন আলাদা রাখুন।' : 'Downloads use this stored copy. Keep original print artwork separately.'}</DialogDescription></DialogHeader>
      {busy ? <p role="status" className="flex items-center gap-2 py-8"><Loader2 className="h-5 w-5 animate-spin" />{bn ? 'ছোট করা হচ্ছে…' : 'Preparing…'} {progress > 0 ? `${progress}%` : ''}</p> : media && <>
        {media.kind === 'video' ? <video src={preview} controls className="max-h-72 w-full rounded-md" /> : <img src={preview} alt={media.name} className="max-h-72 w-full object-contain" />}
        <p className="break-words text-sm">{media.name}</p><p className="font-semibold tabular-nums">{formatBytes(media.originalBytes)} → {formatBytes(media.blob.size)} · {Math.max(0, Math.round((1 - media.blob.size / media.originalBytes) * 100))}% {bn ? 'কম' : 'smaller'}</p>
        {media.blob.size >= media.originalBytes && <p className="text-sm text-muted-foreground">{bn ? 'আর ছোট করা যায়নি; এই মাপটিই রাখা হবে।' : 'Already compact; this size will be kept.'}</p>}
      </>}
      <div className="flex justify-end gap-2"><Button variant="outline" disabled={saving} onClick={close}><X className="h-4 w-4" />{bn ? 'বাতিল' : 'Cancel'}</Button><Button disabled={busy || saving || !media} onClick={async () => { if (!media) return; setSaving(true); try { await onUpload(media); setOpen(false); setMedia(null); toast.success(bn ? 'সেভ হয়েছে' : 'Saved'); } catch { toast.error(bn ? 'আপলোড হয়নি। আবার চেষ্টা করুন।' : 'Upload failed. Please retry.'); } finally { setSaving(false); } }}>{saving && <Loader2 className="h-4 w-4 animate-spin" />}{bn ? 'এই কপি সেভ করুন' : 'Save this copy'}</Button></div>
    </DialogContent></Dialog>
  </>;
}