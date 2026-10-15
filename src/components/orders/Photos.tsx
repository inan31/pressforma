// Private photo thumbnails + add-photo button (camera, gallery, Ctrl+V paste) shared by orders and people.
import { useEffect, useState } from "react";
import { Camera, ImageIcon, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { orderImageUrl, removeOrderImage, uploadOrderImage } from "@/lib/orders/store";
import MediaUpload from '@/components/MediaUpload';
import { Button } from '@/components/ui/button';
import { isVideoPath } from '@/lib/mediaRules';
import { preparePhoto } from '@/lib/mediaCompression';
import { formatBytes } from '@/lib/usage';

export function Thumb({ path, onOpen }: { path: string; onOpen: (u: string) => void }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => { let a = true; orderImageUrl(path).then((u) => a && setUrl(u)); return () => { a = false; }; }, [path]);
  return url
    ? isVideoPath(path) ? <Button variant="outline" className="h-20 w-20 p-0" onClick={() => onOpen(url)} aria-label="Open video"><video src={url} preload="metadata" className="h-full w-full rounded-md object-cover" /></Button> : <img src={url} alt="" onClick={() => onOpen(url)} className="h-20 w-20 rounded-md object-cover border-2 border-border cursor-zoom-in" />
    : <div className="h-20 w-20 rounded-md bg-muted grid place-items-center"><ImageIcon className="h-4 w-4 opacity-50" /></div>;
}

export function Zoom({ url, onClose }: { url: string | null; onClose: () => void }) {
  if (!url) return null;
  return (
    <div className="fixed inset-0 z-50 bg-background/95 grid place-items-center p-4" onClick={onClose}>
      <div onClick={e => e.stopPropagation()} className="max-h-full max-w-full space-y-2">{url.split('?')[0].endsWith('.mp4') ? <video src={url} controls className="max-h-[80dvh] max-w-full rounded-lg" /> : <img src={url} alt="" className="max-h-[80dvh] max-w-full rounded-lg" />}<Button variant="outline" onClick={async () => { const blob = await (await fetch(url)).blob(); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = blob.type.startsWith('video/') ? 'video.mp4' : 'photo'; a.click(); URL.revokeObjectURL(a.href); }}>Download</Button></div>
    </div>
  );
}

/** Photo strip with remove buttons and an add button. `folder` scopes storage paths. Paste works while `pasteActive`. */
export function PhotoBox({ images, onChange, folder, bn, pasteActive = false }: {
  images: string[]; onChange: (imgs: string[]) => void; folder: string; bn: boolean; pasteActive?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [zoom, setZoom] = useState<string | null>(null);
  const add = async (files: File[]) => {
    setBusy(true);
    try { const paths = []; for (const f of files) { const m = await preparePhoto(f); paths.push(await uploadOrderImage(folder, m.blob, true)); toast.success(`${formatBytes(m.originalBytes)} → ${formatBytes(m.blob.size)}`); } onChange([...images, ...paths]); }
    catch { toast.error(bn ? "ছবি দেওয়া গেল না" : "Could not add photo"); }
    setBusy(false);
  };
  useEffect(() => {
    if (!pasteActive) return;
    const onPaste = (e: ClipboardEvent) => {
      const files = Array.from(e.clipboardData?.items ?? []).filter((i) => i.type.startsWith("image/")).map((i) => i.getAsFile()).filter(Boolean) as File[];
      if (files.length) { e.preventDefault(); add(files); }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  });
  return (
    <div className="space-y-2">
      {images.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {images.map((p) => (
            <div key={p} className="relative">
              <Thumb path={p} onOpen={setZoom} />
              <button className="absolute -top-2 -right-2 h-6 w-6 rounded-full bg-destructive text-destructive-foreground grid place-items-center" aria-label="remove"
                onClick={() => { if (window.confirm(bn ? "ছবি মুছবেন?" : "Remove photo?")) { removeOrderImage(p); onChange(images.filter((x) => x !== p)); } }}><X className="h-3.5 w-3.5" /></button>
            </div>
          ))}
        </div>
      )}
      {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <MediaUpload bn={bn} onUpload={async m => { const path = await uploadOrderImage(folder, m.blob, true); onChange([...images, path]); }} />}
      <Zoom url={zoom} onClose={() => setZoom(null)} />
    </div>
  );
}
