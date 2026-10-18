import { useEffect, useRef, useState } from "react";
import { Download, Loader2, Mic, Pause, Play, Share2, Square, Trash2, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { audioUrl, deleteNote, updateNote, uploadAudio, type Note } from "@/lib/notes/store";

const fmt = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.max(0, seconds % 60)).padStart(2, "0")}`;

async function getDuration(blob: Blob): Promise<number> {
  return await new Promise((resolve) => {
    const audio = document.createElement("audio");
    const url = URL.createObjectURL(blob);
    audio.preload = "metadata";
    audio.onloadedmetadata = () => { const value = Number.isFinite(audio.duration) ? audio.duration : 0; URL.revokeObjectURL(url); resolve(value); };
    audio.onerror = () => { URL.revokeObjectURL(url); resolve(0); };
    audio.src = url;
  });
}

function AudioRow({ note, bn, onChange }: { note: Note; bn: boolean; onChange: () => void }) {
  const [url, setUrl] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);
  useEffect(() => { let alive = true; if (note.audioPath) audioUrl(note.audioPath).then((value) => { if (alive) setUrl(value); }); return () => { alive = false; }; }, [note.audioPath]);
  const download = async () => {
    if (!url) return;
    const blob = await fetch(url).then((r) => r.blob());
    const href = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = href; a.download = `${note.body || "voice-note"}.${note.mediaType.includes("mpeg") ? "mp3" : "webm"}`; a.click(); URL.revokeObjectURL(href);
  };
  const share = async () => {
    if (!url) return;
    try {
      const blob = await fetch(url).then((r) => r.blob());
      const file = new File([blob], `${note.body || "voice-note"}.webm`, { type: note.mediaType || blob.type });
      if (navigator.share && navigator.canShare?.({ files: [file] })) await navigator.share({ title: note.body, files: [file] });
      else await download();
    } catch { toast.error(bn ? "শেয়ার করা গেল না" : "Could not share"); }
  };
  return <div className="rounded-lg border-2 border-border bg-background p-3 space-y-2">
    <div className="flex items-center gap-2">
      <Button data-ro-ok type="button" size="icon" variant="outline" disabled={!url} aria-label={playing ? "Pause" : "Play"} onClick={() => { const a = audioRef.current; if (!a) return; if (a.paused) void a.play(); else a.pause(); }}>
        {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
      </Button>
      <Input defaultValue={note.body} aria-label={bn ? "ভয়েসের নাম" : "Voice name"} className="min-w-0 flex-1 font-semibold" onBlur={(e) => { if (e.target.value !== note.body) void updateNote(note.id, e.target.value); }} />
      <span className="text-xs text-muted-foreground">{fmt(note.durationSeconds)}</span>
    </div>
    {url && <audio ref={audioRef} src={url} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} className="hidden" />}
    <div className="flex justify-end gap-1 border-t border-border pt-2">
      <Button type="button" size="icon" variant="ghost" data-ro-ok onClick={share} aria-label={bn ? "শেয়ার" : "Share"}><Share2 className="h-4 w-4" /></Button>
      <Button type="button" size="icon" variant="ghost" data-ro-ok onClick={download} aria-label={bn ? "ডাউনলোড" : "Download"}><Download className="h-4 w-4" /></Button>
      <Button type="button" size="icon" variant="ghost" className="text-destructive" onClick={async () => { if (!confirm(bn ? "ভয়েসটি মুছবেন?" : "Delete this voice note?")) return; await deleteNote(note); onChange(); }} aria-label={bn ? "মুছুন" : "Delete"}><Trash2 className="h-4 w-4" /></Button>
    </div>
  </div>;
}

export default function VoiceNotes({ folderId, notes, bn, onChange }: { folderId: string; notes: Note[]; bn: boolean; onChange: () => void }) {
  const [busy, setBusy] = useState(false);
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [preview, setPreview] = useState<{ blob: Blob; url: string } | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const startedRef = useRef(0);
  useEffect(() => () => { streamRef.current?.getTracks().forEach((t) => t.stop()); if (preview) URL.revokeObjectURL(preview.url); }, [preview]);
  useEffect(() => { if (!recording) return; const timer = window.setInterval(() => setElapsed(Math.floor((Date.now() - startedRef.current) / 1000)), 500); return () => clearInterval(timer); }, [recording]);
  const saveBlob = async (blob: Blob, name: string, duration = 0) => { setBusy(true); try { await uploadAudio(folderId, blob, name, duration || await getDuration(blob)); setPreview(null); onChange(); toast.success(bn ? "ভয়েস সেভ হয়েছে" : "Voice saved"); } catch { toast.error(bn ? "ভয়েস সেভ করা গেল না" : "Could not save voice"); } finally { setBusy(false); } };
  const start = async () => {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") { toast.error(bn ? "এই ফোনে রেকর্ড চালু হয়নি—আপলোড ব্যবহার করুন" : "Recording is unavailable—use upload"); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true }); streamRef.current = stream;
      const recorder = new MediaRecorder(stream); const chunks: Blob[] = [];
      recorder.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
      recorder.onstop = () => { const blob = new Blob(chunks, { type: recorder.mimeType || "audio/webm" }); setPreview({ blob, url: URL.createObjectURL(blob) }); stream.getTracks().forEach((t) => t.stop()); };
      recorderRef.current = recorder; startedRef.current = Date.now(); setElapsed(0); setRecording(true); recorder.start();
    } catch { toast.error(bn ? "মাইক্রোফোন অনুমতি পাওয়া যায়নি—আপলোড ব্যবহার করুন" : "Microphone permission denied—use upload"); }
  };
  const stop = () => { recorderRef.current?.stop(); setRecording(false); };
  return <section className="rounded-lg border-2 border-primary/40 bg-primary/5 p-3 space-y-3">
    <div className="flex flex-wrap items-center gap-2">
      <h2 className="mr-auto flex items-center gap-2 text-sm font-bold"><Mic className="h-4 w-4" />{bn ? "ভয়েস নোট" : "Voice notes"} <span className="rounded-full bg-muted px-2 py-0.5 text-xs">{notes.length}</span></h2>
      {!recording ? <Button type="button" size="sm" onClick={start}><Mic className="h-4 w-4 mr-1" />{bn ? "রেকর্ড" : "Record"}</Button> : <Button type="button" size="sm" variant="destructive" onClick={stop}><Square className="h-4 w-4 mr-1" />{bn ? `থামান ${fmt(elapsed)}` : `Stop ${fmt(elapsed)}`}</Button>}
      <Button asChild type="button" size="sm" variant="outline"><label className="cursor-pointer"><Upload className="h-4 w-4 mr-1" />{bn ? "আপলোড" : "Upload"}<input type="file" accept="audio/*" className="hidden" onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; if (file) void saveBlob(file, file.name.replace(/\.[^.]+$/, "")); }} /></label></Button>
      {busy && <Loader2 className="h-4 w-4 animate-spin" />}
    </div>
    {preview && <div className="rounded-lg border-2 border-primary bg-card p-3 space-y-2"><audio controls src={preview.url} className="w-full" /><div className="flex gap-2"><Button size="sm" onClick={() => void saveBlob(preview.blob, bn ? "রেকর্ড করা ভয়েস" : "Recorded voice", elapsed)}>{bn ? "সেভ করুন" : "Save"}</Button><Button size="sm" variant="ghost" onClick={() => { URL.revokeObjectURL(preview.url); setPreview(null); }}><X className="h-4 w-4 mr-1" />{bn ? "বাতিল" : "Cancel"}</Button></div></div>}
    {notes.length ? <div className="grid gap-2 md:grid-cols-2">{notes.map((note) => <AudioRow key={note.id} note={note} bn={bn} onChange={onChange} />)}</div> : <p className="py-5 text-center text-sm text-muted-foreground">{bn ? "কোনো ভয়েস নেই" : "No voice notes"}</p>}
  </section>;
}