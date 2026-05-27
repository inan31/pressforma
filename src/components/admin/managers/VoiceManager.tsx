import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Trash2, Loader2, Upload, ChevronUp, ChevronDown, Mic, Save, Share2 } from "lucide-react";
import { toast } from "sonner";
import VoiceRecorder from "@/components/admin/VoiceRecorder";
import { ensureOpusVoiceFile, ensureOpusVoiceFileFromUrl, getVoiceShareFilename } from "@/utils/voiceAudio";
import { shareNative, joinShareText } from "@/utils/share";

interface Props { productId: string | undefined; }

const BUCKET = "product-voices";

function VoicePlayer({ path }: { path: string }) {
  const { data: url } = useQuery({
    queryKey: ["signed", BUCKET, path],
    enabled: !!path,
    queryFn: async () => (await supabase.storage.from(BUCKET).createSignedUrl(path, 3600)).data?.signedUrl || "",
    staleTime: 1000 * 60 * 50,
  });
  if (!url) return <div className="h-8 bg-muted animate-pulse rounded" />;
  return <audio src={url} controls className="w-full h-8" />;
}

export default function VoiceManager({ productId }: Props) {
  const qc = useQueryClient();
  const [uploading, setUploading] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editCaption, setEditCaption] = useState("");
  const [sharing, setSharing] = useState(false);

  const { data: voices = [], isLoading } = useQuery({
    queryKey: ["product-voices", productId],
    enabled: !!productId,
    queryFn: async () => {
      const { data } = await supabase.from("product_voices").select("*").eq("product_id", productId!).order("sort_order");
      return data || [];
    },
  });

  if (!productId) return <p className="text-sm text-muted-foreground">প্রথমে প্রোডাক্ট সেভ করুন তারপর ভয়েস যোগ করুন।</p>;

  const refresh = () => qc.invalidateQueries({ queryKey: ["product-voices", productId] });

  const insertRow = async (path: string, mime_type: string, size: number, caption: string | null = null) => {
    const { error } = await supabase.from("product_voices").insert({
      product_id: productId,
      url: path,
      caption,
      mime_type,
      file_size: size,
      sort_order: voices.length,
    });
    if (error) toast.error(error.message); else refresh();
  };

  const uploadAudio = async (file: File) => {
    if (file.size > 25 * 1024 * 1024) { toast.error("ফাইল 25MB এর বেশি"); return; }
    setUploading(true);
    try {
      const normalizedFile = await ensureOpusVoiceFile(file, file.name);
      const safe = normalizedFile.name.replace(/[^a-z0-9.\-_]/gi, "_");
      const path = `${productId}/${Date.now()}-${Math.random().toString(36).slice(2,7)}-${safe}`;
      const { error } = await supabase.storage.from(BUCKET).upload(path, normalizedFile, { contentType: normalizedFile.type });
      if (error) throw error;
      await insertRow(path, normalizedFile.type, normalizedFile.size, null);
      toast.success("আপলোড হয়েছে");
    } catch (e: any) { toast.error(e.message); } finally { setUploading(false); }
  };

  const handleRecorded = async (blob: Blob, mime: string) => {
    setUploading(true);
    try {
      const normalizedFile = await ensureOpusVoiceFile(blob, `voice-${Date.now()}.ogg`);
      const path = `${productId}/${Date.now()}-rec.${normalizedFile.name.split(".").pop() || "ogg"}`;
      const { error } = await supabase.storage.from(BUCKET).upload(path, normalizedFile, { contentType: normalizedFile.type });
      if (error) throw error;
      await insertRow(path, normalizedFile.type, normalizedFile.size, null);
      toast.success("Voice সেভ");
    } catch (e: any) { toast.error(e.message); } finally { setUploading(false); }
  };

  const deleteRow = async (row: any) => {
    if (!confirm("ডিলিট করবেন?")) return;
    await supabase.storage.from(BUCKET).remove([row.url]);
    await supabase.from("product_voices").delete().eq("id", row.id);
    refresh();
  };

  const saveCaption = async (id: string) => {
    await supabase.from("product_voices").update({ caption: editCaption || null }).eq("id", id);
    setEditingId(null);
    refresh();
  };

  const move = async (row: any, dir: -1 | 1) => {
    const i = voices.findIndex((v: any) => v.id === row.id);
    const swap = voices[i + dir]; if (!swap) return;
    await supabase.from("product_voices").update({ sort_order: swap.sort_order }).eq("id", row.id);
    await supabase.from("product_voices").update({ sort_order: row.sort_order }).eq("id", swap.id);
    refresh();
  };

  const signedFor = async (path: string) =>
    (await supabase.storage.from(BUCKET).createSignedUrl(path, 3600)).data?.signedUrl || "";

  const openShare = async (rows: any[]) => {
    if (!rows.length) return;
    setSharing(true);
    toast.message("Voice প্রস্তুত হচ্ছে...");
    try {
      const files: File[] = [];
      const captions: string[] = [];
      for (const r of rows) {
        const url = await signedFor(r.url);
        if (!url) continue;
        const fallbackName = r.url.split("/").pop() || "voice.ogg";
        try {
          const f = await ensureOpusVoiceFileFromUrl(url, getVoiceShareFilename(fallbackName));
          files.push(f);
        } catch {
          try {
            const res = await fetch(url);
            const blob = await res.blob();
            files.push(new File([blob], fallbackName, { type: blob.type || "audio/ogg" }));
          } catch {}
        }
        if (r.caption) captions.push(r.caption);
      }
      if (!files.length) return toast.error("Voice তৈরি হয়নি");
      const ok = await shareNative({
        files,
        text: joinShareText(captions),
        title: "Voice Share",
        fileFailureBehavior: "download",
        textFailureBehavior: "none",
      });
      if (!ok) toast.error("Share করা যায়নি");
    } finally {
      setSharing(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-2 flex-wrap items-center">
        <label className="inline-flex">
          <Button asChild size="sm" variant="outline" disabled={uploading}>
            <span className="cursor-pointer">
              {uploading ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Upload className="h-4 w-4 mr-1" />}
              Audio আপলোড
            </span>
          </Button>
          <input type="file" accept="audio/*" className="hidden" onChange={(e) => e.target.files?.[0] && uploadAudio(e.target.files[0])} />
        </label>
        {voices.length > 0 && (
          <Button size="sm" variant="outline" className="text-primary" onClick={() => openShare(voices)} disabled={sharing}>
            {sharing ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Share2 className="h-4 w-4 mr-1" />} Share All ({voices.length})
          </Button>
        )}
      </div>

      <VoiceRecorder onRecorded={handleRecorded} uploading={uploading} />

      {isLoading ? <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /> : voices.length === 0 ? (
        <p className="text-sm text-muted-foreground">কোনো ভয়েস নেই।</p>
      ) : (
        <div className="space-y-2">
          {voices.map((v: any, idx: number) => (
            <div key={v.id} className="p-3 border rounded-lg space-y-2">
              <div className="flex items-start gap-2">
                <Mic className="h-4 w-4 text-primary mt-1 shrink-0" />
                <div className="flex-1 min-w-0 space-y-2">
                  <VoicePlayer path={v.url} />
                  {editingId === v.id ? (
                    <div className="flex gap-1">
                      <Input value={editCaption} onChange={(e) => setEditCaption(e.target.value)} className="h-8 text-xs" placeholder="caption" />
                      <Button size="sm" className="h-8 px-2" onClick={() => saveCaption(v.id)}>
                        <Save className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ) : (
                    <button
                      className="text-xs text-left w-full truncate hover:text-primary"
                      onClick={() => { setEditingId(v.id); setEditCaption(v.caption || ""); }}
                    >
                      {v.caption || <span className="text-muted-foreground italic">+ caption যোগ করুন</span>}
                    </button>
                  )}
                </div>
                <div className="flex flex-col gap-0.5">
                  <button onClick={() => move(v, -1)} disabled={idx === 0} className="p-1 disabled:opacity-30">
                    <ChevronUp className="h-3.5 w-3.5" />
                  </button>
                  <button onClick={() => move(v, 1)} disabled={idx === voices.length - 1} className="p-1 disabled:opacity-30">
                    <ChevronDown className="h-3.5 w-3.5" />
                  </button>
                </div>
                <Button size="icon" variant="ghost" className="h-8 w-8 text-primary" title="Share" onClick={() => openShare([v])} disabled={sharing}>
                  <Share2 className="h-4 w-4" />
                </Button>
                <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive" onClick={() => deleteRow(v)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
