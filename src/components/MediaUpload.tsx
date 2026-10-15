import { useRef, useState } from 'react';
import { ImagePlus, Video, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { preparePhoto, prepareVideo, type PreparedMedia } from '@/lib/mediaCompression';
import { formatBytes } from '@/lib/usage';

/** Selecting a file compresses and saves it directly; failures leave existing records untouched. */
export default function MediaUpload({ bn, onUpload, video = true }: { bn: boolean; onUpload: (media: PreparedMedia) => Promise<void>; video?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false); const [progress, setProgress] = useState(0);
  async function select(file?: File) {
    if (!file) return;
    setBusy(true); setProgress(0);
    try {
      const m = file.type.startsWith('video/') ? await prepareVideo(file, setProgress, new AbortController().signal) : await preparePhoto(file);
      await onUpload(m);
      toast.success(`${bn ? 'সেভ হয়েছে' : 'Saved'} · ${formatBytes(m.originalBytes)} → ${formatBytes(m.blob.size)}`);
    } catch (e) { toast.error(e instanceof Error && e.message ? e.message : (bn ? 'আপলোড হয়নি। আবার চেষ্টা করুন।' : 'Upload failed. Please retry.')); }
    finally { setBusy(false); }
  }
  return <>
    <Button variant="outline" size="sm" disabled={busy} onClick={() => input.current?.click()}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}{video && !busy && <Video className="h-4 w-4" />}{busy ? (progress > 0 ? `${progress}%` : (bn ? 'সেভ হচ্ছে…' : 'Saving…')) : bn ? (video ? 'ছবি / ভিডিও দিন' : 'ছবি দিন') : (video ? 'Add photo / video' : 'Add photo')}</Button>
    <input ref={input} type="file" accept={video ? 'image/jpeg,image/png,image/webp,image/avif,video/*' : 'image/jpeg,image/png,image/webp,image/avif'} className="hidden" onChange={e => { void select(e.target.files?.[0]); e.target.value = ''; }} />
  </>;
}
