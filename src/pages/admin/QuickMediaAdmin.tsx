import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2, Save, Loader2, Eye, EyeOff, Upload, Mic as MicIcon, ChevronUp, ChevronDown } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useQuickMediaGroups, useQuickMediaItems, type QuickMediaGroup } from "@/hooks/useQuickMedia";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import VoiceRecorder from "@/components/admin/VoiceRecorder";

const BUCKET = "quick-media";

const detectType = (file: File): "image" | "video" | "voice" | "file" => {
  if (file.type.startsWith("image/")) return "image";
  if (file.type.startsWith("video/")) return "video";
  if (file.type.startsWith("audio/")) return "voice";
  return "file";
};

const uploadToBucket = async (file: File | Blob, name: string): Promise<{ url: string; path: string } | null> => {
  const safe = name.replace(/[^a-z0-9.\-_]/gi, "_");
  const path = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}-${safe}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, {
    contentType: (file as any).type || undefined,
    upsert: false,
  });
  if (error) { toast({ title: "Upload ব্যর্থ", description: error.message, variant: "destructive" }); return null; }
  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
  return { url: data.publicUrl, path };
};

function GroupItems({ group }: { group: QuickMediaGroup }) {
  const qc = useQueryClient();
  const { data: items = [], isLoading } = useQuickMediaItems(group.id);
  const [uploading, setUploading] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editCaption, setEditCaption] = useState("");

  const refresh = () => qc.invalidateQueries({ queryKey: ["quick-media-items", group.id] });
  const refreshAll = () => qc.invalidateQueries({ queryKey: ["quick-media-items-all"] });

  const handleFiles = async (files: File[]) => {
    if (!files.length) return;
    setUploading(true);
    try {
      let idx = items.length;
      for (const f of files) {
        if (f.size > 50 * 1024 * 1024) { toast({ title: `${f.name}: 50MB এর বেশি`, variant: "destructive" }); continue; }
        const up = await uploadToBucket(f, f.name);
        if (!up) continue;
        await supabase.from("quick_media_items").insert({
          group_id: group.id,
          type: detectType(f),
          url: up.url,
          storage_path: up.path,
          caption: null,
          mime_type: f.type || null,
          file_size: f.size,
          sort_order: idx++,
        });
      }
      toast({ title: "আপলোড সম্পন্ন" });
      refresh(); refreshAll();
    } finally { setUploading(false); }
  };

  const handleVoice = async (blob: Blob, mimeType: string) => {
    setUploading(true);
    try {
      const ext = mimeType.includes("mp4") ? "m4a" : mimeType.includes("ogg") ? "ogg" : "webm";
      const name = `voice-${Date.now()}.${ext}`;
      const file = new File([blob], name, { type: mimeType });
      const up = await uploadToBucket(file, name);
      if (!up) return;
      await supabase.from("quick_media_items").insert({
        group_id: group.id,
        type: "voice",
        url: up.url,
        storage_path: up.path,
        mime_type: mimeType,
        file_size: blob.size,
        sort_order: items.length,
      });
      toast({ title: "Voice সেভ হয়েছে" });
      refresh(); refreshAll();
    } finally { setUploading(false); }
  };

  const delItem = async (it: any) => {
    if (!confirm("Delete?")) return;
    if (it.storage_path) await supabase.storage.from(BUCKET).remove([it.storage_path]);
    await supabase.from("quick_media_items").delete().eq("id", it.id);
    refresh(); refreshAll();
  };

  const saveCaption = async (id: string) => {
    await supabase.from("quick_media_items").update({ caption: editCaption || null }).eq("id", id);
    setEditingId(null);
    refresh(); refreshAll();
  };

  const move = async (it: any, dir: -1 | 1) => {
    const i = items.findIndex((x) => x.id === it.id);
    const swap = items[i + dir];
    if (!swap) return;
    await supabase.from("quick_media_items").update({ sort_order: swap.sort_order }).eq("id", it.id);
    await supabase.from("quick_media_items").update({ sort_order: it.sort_order }).eq("id", swap.id);
    refresh(); refreshAll();
  };

  return (
    <div className="p-3 space-y-3 border-t bg-muted/20">
      <div className="flex gap-2 flex-wrap">
        <label className="inline-flex">
          <Button asChild size="sm" variant="outline" disabled={uploading}>
            <span className="cursor-pointer">
              {uploading ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Upload className="h-4 w-4 mr-1" />}
              ফাইল আপলোড
            </span>
          </Button>
          <input
            type="file"
            multiple
            accept="image/*,video/*,audio/*"
            className="hidden"
            onChange={(e) => { const list = Array.from(e.target.files || []); if (list.length) handleFiles(list); e.target.value = ""; }}
          />
        </label>
      </div>

      <VoiceRecorder onRecorded={handleVoice} uploading={uploading} />

      {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : items.length === 0 ? (
        <p className="text-xs text-muted-foreground">এই group এ কিছু নেই।</p>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2">
          {items.map((it, i) => (
            <div key={it.id} className="border rounded-lg overflow-hidden bg-background">
              <div className="aspect-square bg-muted flex items-center justify-center">
                {it.type === "image" ? (
                  <img src={it.url} alt="" className="w-full h-full object-cover" />
                ) : it.type === "video" ? (
                  <video src={it.url} controls className="w-full h-full object-cover" />
                ) : it.type === "voice" ? (
                  <div className="p-2 w-full flex flex-col items-center gap-1">
                    <MicIcon className="h-6 w-6 text-primary" />
                    <audio src={it.url} controls className="w-full" />
                  </div>
                ) : (
                  <span className="text-xs text-muted-foreground">file</span>
                )}
              </div>
              <div className="p-1.5 space-y-1">
                {editingId === it.id ? (
                  <div className="flex gap-1">
                    <Input value={editCaption} onChange={(e) => setEditCaption(e.target.value)} className="h-7 text-[11px]" placeholder="caption" />
                    <Button size="sm" className="h-7 px-2" onClick={() => saveCaption(it.id)}><Save className="h-3 w-3" /></Button>
                  </div>
                ) : (
                  <button
                    className="text-[11px] text-left w-full truncate hover:text-primary"
                    onClick={() => { setEditingId(it.id); setEditCaption(it.caption || ""); }}
                  >
                    {it.caption || <span className="text-muted-foreground italic">+ caption</span>}
                  </button>
                )}
                <div className="flex items-center justify-between">
                  <div className="flex gap-0.5">
                    <button onClick={() => move(it, -1)} disabled={i === 0} className="p-0.5 disabled:opacity-30">
                      <ChevronUp className="h-3 w-3" />
                    </button>
                    <button onClick={() => move(it, 1)} disabled={i === items.length - 1} className="p-0.5 disabled:opacity-30">
                      <ChevronDown className="h-3 w-3" />
                    </button>
                  </div>
                  <button onClick={() => delItem(it)} className="p-1 text-destructive">
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const QuickMediaAdmin = () => {
  const qc = useQueryClient();
  const { data: groups = [], isLoading } = useQuickMediaGroups(true);
  const [drafts, setDrafts] = useState<Record<string, { title?: string; description?: string; _dirty?: boolean }>>({});
  const [openGroup, setOpenGroup] = useState<string | null>(null);

  const getVal = (g: QuickMediaGroup, key: "title" | "description") => {
    const d = drafts[g.id]; return (d && key in d) ? (d as any)[key] : (g as any)[key];
  };
  const setVal = (id: string, patch: any) => setDrafts((p) => ({ ...p, [id]: { ...(p[id] || {}), ...patch, _dirty: true } }));

  const invalidate = () => qc.invalidateQueries({ queryKey: ["quick-media-groups"] });

  const handleAdd = async () => {
    const max = groups.reduce((m, g) => Math.max(m, g.sort_order), -1);
    const { error } = await supabase.from("quick_media_groups").insert({ title: "নতুন Group", sort_order: max + 1, is_active: true });
    if (error) toast({ title: "যোগ হয়নি", description: error.message, variant: "destructive" });
    else invalidate();
  };

  const handleSave = async (g: QuickMediaGroup) => {
    const d = drafts[g.id]; if (!d?._dirty) return;
    const { _dirty, ...patch } = d;
    const { error } = await supabase.from("quick_media_groups").update(patch).eq("id", g.id);
    if (error) toast({ title: "সেভ হয়নি", description: error.message, variant: "destructive" });
    else { setDrafts((p) => { const c = { ...p }; delete c[g.id]; return c; }); toast({ title: "সেভ হয়েছে" }); invalidate(); }
  };

  const handleDelete = async (g: QuickMediaGroup) => {
    if (!confirm("পুরো group আর সব items delete করবেন?")) return;
    await supabase.from("quick_media_groups").delete().eq("id", g.id);
    invalidate();
  };

  const toggleActive = async (g: QuickMediaGroup) => {
    await supabase.from("quick_media_groups").update({ is_active: !g.is_active }).eq("id", g.id);
    invalidate();
  };

  const move = async (g: QuickMediaGroup, dir: -1 | 1) => {
    const i = groups.findIndex((x) => x.id === g.id);
    const swap = groups[i + dir]; if (!swap) return;
    await supabase.from("quick_media_groups").update({ sort_order: swap.sort_order }).eq("id", g.id);
    await supabase.from("quick_media_groups").update({ sort_order: g.sort_order }).eq("id", swap.id);
    invalidate();
  };

  return (
    <div className="max-w-5xl mx-auto p-4 sm:p-6 space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-xl font-bold text-foreground">কুইক Media</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            ছবি, ভিডিও, ভয়েস — group আকারে। কাস্টমার কে এক ক্লিকে WhatsApp এ পাঠাবেন।
          </p>
        </div>
        <Button onClick={handleAdd} size="sm"><Plus className="h-4 w-4 mr-1" /> নতুন Group</Button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
      ) : groups.length === 0 ? (
        <div className="bg-card border rounded-xl p-8 text-center text-sm text-muted-foreground">
          এখনো কোনো group নেই। উপরের বাটন থেকে যোগ করুন।
        </div>
      ) : (
        <div className="space-y-3">
          {groups.map((g, i) => {
            const dirty = !!drafts[g.id]?._dirty;
            const isOpen = openGroup === g.id;
            return (
              <div key={g.id} className={`bg-card border rounded-xl ${g.is_active ? "" : "opacity-60"}`}>
                <div className="p-3 sm:p-4 space-y-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <div className="flex flex-col -space-y-1">
                      <button onClick={() => move(g, -1)} disabled={i === 0} className="text-xs disabled:opacity-30">▲</button>
                      <button onClick={() => move(g, 1)} disabled={i === groups.length - 1} className="text-xs disabled:opacity-30">▼</button>
                    </div>
                    <Input
                      value={getVal(g, "title") || ""}
                      onChange={(e) => setVal(g.id, { title: e.target.value })}
                      placeholder="Group title (e.g. ID Card Holder)"
                      className="flex-1 min-w-[180px] h-9 text-sm font-semibold"
                    />
                    <button onClick={() => toggleActive(g)} className="p-2 rounded-md hover:bg-muted text-muted-foreground" title={g.is_active ? "Hide" : "Show"}>
                      {g.is_active ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                    </button>
                    <Button onClick={() => handleSave(g)} disabled={!dirty} size="sm" variant={dirty ? "default" : "outline"}>
                      <Save className="h-3.5 w-3.5 mr-1" /> Save
                    </Button>
                    <button onClick={() => handleDelete(g)} className="p-2 rounded-md hover:bg-destructive/10 text-destructive">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <Textarea
                    value={getVal(g, "description") || ""}
                    onChange={(e) => setVal(g.id, { description: e.target.value })}
                    placeholder="Description (optional)"
                    rows={2}
                    className="text-xs"
                  />
                  <Button size="sm" variant="ghost" onClick={() => setOpenGroup(isOpen ? null : g.id)}>
                    {isOpen ? "Items লুকান" : "Items দেখান / যোগ করুন"}
                  </Button>
                </div>
                {isOpen && <GroupItems group={g} />}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default QuickMediaAdmin;
