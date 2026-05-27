import { useRef, useState } from "react";
import { Mic, Square, Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";

interface Props {
  onRecorded: (blob: Blob, mimeType: string) => void | Promise<void>;
  uploading?: boolean;
}

export default function VoiceRecorder({ onRecorded, uploading }: Props) {
  const [recording, setRecording] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [mime, setMime] = useState<string>("audio/webm");
  const [elapsed, setElapsed] = useState(0);
  const recRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<number | null>(null);

  const start = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeCandidates = ["audio/mp4;codecs=mp4a.40.2", "audio/mp4", "audio/aac", "audio/ogg;codecs=opus", "audio/webm;codecs=opus", "audio/webm"];
      const supported = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || "";
      const rec = supported ? new MediaRecorder(stream, { mimeType: supported }) : new MediaRecorder(stream);
      setMime(rec.mimeType || "audio/webm");
      chunksRef.current = [];
      rec.ondataavailable = (e) => { if (e.data && e.data.size) chunksRef.current.push(e.data); };
      rec.onstop = () => {
        const b = new Blob(chunksRef.current, { type: rec.mimeType || "audio/webm" });
        setBlob(b);
        setPreviewUrl(URL.createObjectURL(b));
        stream.getTracks().forEach((t) => t.stop());
      };
      rec.start();
      recRef.current = rec;
      setRecording(true);
      setElapsed(0);
      timerRef.current = window.setInterval(() => setElapsed((e) => e + 1), 1000);
    } catch (e: any) {
      toast({ title: "Mic পাওয়া যায়নি", description: e?.message, variant: "destructive" });
    }
  };

  const stop = () => {
    recRef.current?.stop();
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
    setRecording(false);
  };

  const reset = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null); setBlob(null); setElapsed(0);
  };

  const save = async () => {
    if (!blob) return;
    await onRecorded(blob, mime);
    reset();
  };

  return (
    <div className="border rounded-lg p-3 bg-muted/30 space-y-2">
      <div className="flex items-center gap-2 flex-wrap">
        {!recording && !blob && (
          <Button size="sm" variant="outline" onClick={start}>
            <Mic className="h-4 w-4 mr-1 text-red-600" /> রেকর্ড শুরু
          </Button>
        )}
        {recording && (
          <Button size="sm" variant="destructive" onClick={stop}>
            <Square className="h-4 w-4 mr-1" /> Stop ({elapsed}s)
          </Button>
        )}
        {blob && !recording && (
          <>
            <Button size="sm" onClick={save} disabled={uploading}>
              {uploading ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Mic className="h-4 w-4 mr-1" />}
              Save Voice
            </Button>
            <Button size="sm" variant="ghost" onClick={reset}>
              <Trash2 className="h-4 w-4 mr-1" /> বাদ দিন
            </Button>
          </>
        )}
      </div>
      {previewUrl && <audio src={previewUrl} controls className="w-full" />}
      {recording && (
        <div className="flex items-center gap-2 text-xs text-red-600">
          <span className="inline-block w-2 h-2 bg-red-600 rounded-full animate-pulse" />
          Recording... কথা বলুন
        </div>
      )}
    </div>
  );
}
