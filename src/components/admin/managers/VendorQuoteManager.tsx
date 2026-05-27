import { useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Loader2, Trash2, Upload, Clipboard, Download, Plus, Save, ImageIcon, Film, Youtube, StickyNote, Copy, Link as LinkIcon, ExternalLink, Share2, CheckSquare, Square, Mic } from "lucide-react";
import { toast } from "sonner";
import { downloadFromUrl } from "@/utils/downloadFile";
import { compressImage, formatBytes } from "@/utils/imageCompression";
import { ytId, isFacebookVideo, fbEmbed, detectVideoType } from "@/utils/videoUtils";
import { shareNative, joinShareText } from "@/utils/share";
import VendorVoiceManager from "./VendorVoiceManager";
import MediaAttachmentsPanel from "./MediaAttachmentsPanel";

import LinkedText from "./LinkedText";
import { extractLinks } from "@/utils/extractLinks";

interface Props { productId: string | undefined; }

function useSignedUrl(bucket: string, path: string | undefined) {
  return useQuery({
    queryKey: ["signed", bucket, path],
    enabled: !!path,
    queryFn: async () => (await supabase.storage.from(bucket).createSignedUrl(path!, 3600)).data?.signedUrl || "",
    staleTime: 1000 * 60 * 50,
  });
}

const Thumb = ({ path }: { path: string }) => {
  const { data: url } = useSignedUrl("vendor-screenshots", path);
  return url ? <img src={url} alt="" className="w-full h-full object-cover" /> : <div className="w-full h-full bg-muted animate-pulse" />;
};

const FullImage = ({ path, onDelete, selected = false, onToggleSelect = () => {} }: { path: string; onDelete: () => void; selected?: boolean; onToggleSelect?: () => void }) => {
  const { data: url } = useSignedUrl("vendor-screenshots", path);
  const filename = path.split("/").pop();
  const share = async () => { if (url) await shareNative({ fileUrls: [{ url, filename }] }); };
  return (
    <div className="relative group rounded-lg overflow-hidden border bg-muted/30">
      <button onClick={onToggleSelect} className="absolute top-1.5 left-1.5 z-10 p-1 rounded bg-background/90 border shadow-sm" title="Select">
        {selected ? <CheckSquare className="h-4 w-4 text-primary" /> : <Square className="h-4 w-4 text-muted-foreground" />}
      </button>
      {url ? <img src={url} className="w-full h-32 sm:h-44 object-contain bg-muted/50" alt="" /> : <div className="w-full h-32 sm:h-44 bg-muted animate-pulse" />}
      <div className="absolute top-1.5 right-1.5 flex gap-1 opacity-0 group-hover:opacity-100 transition">
        {url && (
          <Button size="icon" variant="secondary" className="h-7 w-7 shadow" onClick={share} title="Share">
            <Share2 className="h-3.5 w-3.5" />
          </Button>
        )}
        {url && (
          <Button size="icon" variant="secondary" className="h-7 w-7 shadow" onClick={() => downloadFromUrl(url, filename)} title="ডাউনলোড">
            <Download className="h-3.5 w-3.5" />
          </Button>
        )}
        <Button size="icon" variant="destructive" className="h-7 w-7 shadow" onClick={onDelete} title="ডিলিট">
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
};

const VideoBlock = ({ v, onDelete, selected = false, onToggleSelect = () => {} }: { v: any; onDelete: () => void; selected?: boolean; onToggleSelect?: () => void }) => {
  const isUpload = v.video_type === "mp4";
  const { data: signed } = useSignedUrl("vendor-screenshots", isUpload ? v.url : undefined);
  const share = async () => {
    if (isUpload && signed) await shareNative({ fileUrls: [{ url: signed, filename: v.url.split("/").pop() }] });
    else await shareNative({ text: v.url });
  };
  return (
    <div className="relative group rounded-lg overflow-hidden border bg-black">
      <button onClick={onToggleSelect} className="absolute top-1.5 left-1.5 z-10 p-1 rounded bg-background/90 border shadow-sm" title="Select">
        {selected ? <CheckSquare className="h-4 w-4 text-primary" /> : <Square className="h-4 w-4 text-muted-foreground" />}
      </button>
      {v.video_type === "youtube" ? (
        ytId(v.url) ? (
          <iframe className="w-full h-32 sm:h-44" src={`https://www.youtube.com/embed/${ytId(v.url)}`} allowFullScreen />
        ) : (
          <div className="w-full h-32 sm:h-44 p-2 text-xs text-white break-all">{v.url}</div>
        )
      ) : v.video_type === "facebook" || (v.video_type !== "mp4" && isFacebookVideo(v.url)) ? (
        <iframe className="w-full h-32 sm:h-44" src={fbEmbed(v.url)} allowFullScreen allow="autoplay; encrypted-media; picture-in-picture; web-share" />
      ) : v.video_type === "link" ? (
        <a href={v.url} target="_blank" rel="noreferrer" className="w-full h-32 sm:h-44 p-3 flex items-center gap-2 text-xs text-white bg-slate-900 hover:bg-slate-800 break-all">
          <ExternalLink className="h-4 w-4 shrink-0" /><span className="line-clamp-4">{v.url}</span>
        </a>
      ) : signed ? (
        <video controls src={signed} className="w-full h-32 sm:h-44 object-contain bg-black" />
      ) : (
        <div className="w-full h-32 sm:h-44 bg-muted animate-pulse" />
      )}
      <div className="absolute top-1.5 right-1.5 flex gap-1 opacity-0 group-hover:opacity-100 transition">
        <Button size="icon" variant="secondary" className="h-7 w-7 shadow" onClick={share} title="Share">
          <Share2 className="h-3.5 w-3.5" />
        </Button>
        {isUpload && signed && (
          <Button size="icon" variant="secondary" className="h-7 w-7 shadow" onClick={() => downloadFromUrl(signed, v.url.split("/").pop())}>
            <Download className="h-3.5 w-3.5" />
          </Button>
        )}
        <Button size="icon" variant="destructive" className="h-7 w-7 shadow" onClick={onDelete}>
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
};
function VendorMediaCard({
  mediaId, mediaKind, productId, caption, onCaptionSave, children,
}: {
  mediaId: string;
  mediaKind: "vendor_image" | "vendor_video";
  productId: string;
  caption: string;
  onCaptionSave: (val: string) => Promise<void>;
  children: React.ReactNode;
}) {
  const [val, setVal] = useState(caption);
  const [saving, setSaving] = useState(false);
  const [focused, setFocused] = useState(false);
  const dirty = val !== caption;

  // Sync external caption changes when user is not editing
  useEffect(() => {
    if (!focused && !saving) setVal(caption);
  }, [caption, focused, saving]);

  const save = async () => {
    if (!dirty) return;
    setSaving(true);
    try {
      await onCaptionSave(val);
      toast.success("ক্যাপশন সেভ");
    } catch (e: any) {
      toast.error(e?.message || "সেভ ব্যর্থ");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="border rounded-lg p-2 space-y-2 bg-card">
      {children}
      <div className="space-y-1.5">
        <Textarea
          value={val}
          onChange={(e) => setVal(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => { setFocused(false); if (dirty) save(); }}
          placeholder="Description / ক্যাপশন (optional)"
          rows={2}
          className="text-xs"
        />
        {(dirty || saving) && (
          <div className="flex justify-end">
            <Button size="sm" variant="default" onClick={save} disabled={saving} className="h-7 text-xs px-2">
              {saving ? <Loader2 className="h-3 w-3 mr-1 animate-spin" /> : <Save className="h-3 w-3 mr-1" />}
              সেভ
            </Button>
          </div>
        )}
      </div>
      <MediaAttachmentsPanel mediaType={mediaKind} mediaId={mediaId} productId={productId} />
    </div>
  );
}


function NoteRow({ note, vendorId, onRemoveDraft, onChanged }: { note: any; vendorId: string; onRemoveDraft: (id: string) => void; onChanged: () => void }) {
  const [content, setContent] = useState(note.content || "");
  const [saving, setSaving] = useState(false);
  const isDraft = note.isDraft === true;
  const dirty = content !== (note.content || "");
  const save = async () => {
    if (!content.trim() && isDraft) { toast.error("নোট খালি"); return; }
    setSaving(true);
    if (isDraft) {
      const { error } = await supabase.from("vendor_notes").insert({ vendor_entry_id: vendorId, content });
      setSaving(false);
      if (error) return toast.error(error.message);
      toast.success("নোট সেভ");
      onRemoveDraft(note.id);
      onChanged();
    } else {
      const { error } = await supabase.from("vendor_notes").update({ content, updated_at: new Date().toISOString() }).eq("id", note.id);
      setSaving(false);
      if (error) toast.error(error.message); else { toast.success("সেভ"); onChanged(); }
    }
  };
  const del = async () => {
    if (isDraft) { onRemoveDraft(note.id); return; }
    if (!confirm("নোট ডিলিট?")) return;
    await supabase.from("vendor_notes").delete().eq("id", note.id);
    onChanged();
  };
  return (
    <div className={`border rounded-lg p-2.5 space-y-2 ${isDraft ? "bg-primary/5 border-primary/40" : "bg-amber-50/40 dark:bg-amber-950/20 border-amber-500/30"}`}>
      <Textarea value={content} onChange={(e) => setContent(e.target.value)} rows={3} className="text-sm bg-background" placeholder="vendor সম্পর্কে নোট..." autoFocus={isDraft} />
      <div className="flex items-center justify-between">
        <span className="text-[10px] text-muted-foreground">{isDraft ? "Draft (সেভ করুন)" : new Date(note.updated_at).toLocaleString("bn-BD")}</span>
        <div className="flex gap-1">
          <Button size="sm" variant="ghost" className="h-8 px-2 text-xs text-primary" onClick={async () => { if (!content.trim()) return toast.error("খালি"); await shareNative({ text: content }); }} title="Share">
            <Share2 className="h-3.5 w-3.5 mr-1" /> Share
          </Button>
          <Button
            size="sm" variant="ghost" className="h-8 px-2 text-xs"
            onClick={async () => {
              if (!content.trim()) return toast.error("খালি");
              try { await navigator.clipboard.writeText(content); toast.success("কপি"); }
              catch { toast.error("কপি ব্যর্থ"); }
            }}
            title="কপি"
          >
            <Copy className="h-3.5 w-3.5 mr-1" /> কপি
          </Button>
          <Button size="sm" variant={isDraft ? "default" : "outline"} onClick={save} disabled={(!dirty && !isDraft) || saving}>
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
          </Button>
          <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive" onClick={del}>
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}

function VendorDetail({ vendor, onClose, onChanged }: { vendor: any; onClose: () => void; onChanged: () => void }) {
  const qc = useQueryClient();
  const [name, setName] = useState(vendor.vendor_name || "");
  const [description, setDescription] = useState(vendor.description || "");
  const [savingName, setSavingName] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [noteDrafts, setNoteDrafts] = useState<any[]>([]);
  const [selImg, setSelImg] = useState<Set<string>>(new Set());
  const [selVid, setSelVid] = useState<Set<string>>(new Set());
  const toggleImg = (id: string) => setSelImg((p) => { const n = new Set(p); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const toggleVid = (id: string) => setSelVid((p) => { const n = new Set(p); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const clearMediaSel = () => { setSelImg(new Set()); setSelVid(new Set()); };

  const getSignedUrl = async (path: string) => {
    const { data } = await supabase.storage.from("vendor-screenshots").createSignedUrl(path, 60 * 60 * 24);
    return data?.signedUrl || null;
  };

  const shareMedia = async (imgs: any[], vids: any[]) => {
    const fileUrls: { url: string; filename?: string }[] = [];
    for (const i of imgs) {
      const u = await getSignedUrl(i.screenshot_url);
      if (u) fileUrls.push({ url: u, filename: i.screenshot_url.split("/").pop() });
    }
    const linkTexts: string[] = [];
    for (const v of vids) {
      if (v.video_type === "mp4") {
        const u = await getSignedUrl(v.url);
        if (u) fileUrls.push({ url: u, filename: v.url.split("/").pop() });
      } else linkTexts.push(v.url);
    }
    await shareNative({ text: joinShareText(linkTexts), fileUrls });
  };
  const downloadMedia = async (imgs: any[], vids: any[]) => {
    let i = 0;
    for (const im of imgs) {
      const u = await getSignedUrl(im.screenshot_url);
      if (u) setTimeout(() => downloadFromUrl(u, im.screenshot_url.split("/").pop()), i++ * 300);
    }
    for (const v of vids) {
      if (v.video_type === "mp4") {
        const u = await getSignedUrl(v.url);
        if (u) setTimeout(() => downloadFromUrl(u, v.url.split("/").pop()), i++ * 300);
      }
    }
  };

  const shareAllNotes = async () => {
    const text = joinShareText((notes as any[]).map((n) => n.content));
    if (!text) return toast.error("কোনো নোট নেই");
    await shareNative({ text });
  };

  const { data: images = [] } = useQuery({
    queryKey: ["vendor-images", vendor.id],
    queryFn: async () => (await supabase.from("vendor_quote_images").select("*").eq("vendor_entry_id", vendor.id).order("sort_order")).data || [],
  });
  const { data: videos = [] } = useQuery({
    queryKey: ["vendor-videos", vendor.id],
    queryFn: async () => (await supabase.from("vendor_quote_videos").select("*").eq("vendor_entry_id", vendor.id).order("sort_order")).data || [],
  });
  const { data: notes = [] } = useQuery({
    queryKey: ["vendor-notes", vendor.id],
    queryFn: async () => (await supabase.from("vendor_notes").select("*").eq("vendor_entry_id", vendor.id).order("created_at", { ascending: true })).data || [],
  });

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["vendor-images", vendor.id] });
    qc.invalidateQueries({ queryKey: ["vendor-videos", vendor.id] });
    qc.invalidateQueries({ queryKey: ["vendor-notes", vendor.id] });
    onChanged();
  };

  const saveName = async () => {
    setSavingName(true);
    const { error } = await supabase.from("vendor_entries").update({ vendor_name: name || null, description: description || null, updated_at: new Date().toISOString() }).eq("id", vendor.id);
    setSavingName(false);
    if (error) toast.error(error.message); else { toast.success("সেভ"); onChanged(); }
  };


  const uploadFiles = async (files: File[]) => {
    if (!files.length) return;
    setUploading(true);
    try {
      let okI = 0, okV = 0;
      let savedBytes = 0;
      for (const raw of files) {
        const isVideo = raw.type.startsWith("video/");
        const isImage = raw.type.startsWith("image/");
        if (!isImage && !isVideo) continue;
        if (isVideo && raw.size > 100 * 1024 * 1024) { toast.error(`${raw.name}: 100MB এর বেশি`); continue; }
        const f = isImage ? await compressImage(raw, { maxDimension: 1600, targetBytes: 180 * 1024 }) : raw;
        if (isImage) savedBytes += Math.max(0, raw.size - f.size);
        const path = `${vendor.product_id}/${vendor.id}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}-${f.name.replace(/[^a-z0-9.]/gi, "_")}`;
        const { error } = await supabase.storage.from("vendor-screenshots").upload(path, f, { contentType: f.type });
        if (error) { toast.error(error.message); continue; }
        if (isVideo) {
          await supabase.from("vendor_quote_videos").insert({ vendor_entry_id: vendor.id, video_type: "mp4", url: path, sort_order: videos.length + okV });
          okV++;
        } else {
          await supabase.from("vendor_quote_images").insert({ vendor_entry_id: vendor.id, screenshot_url: path, sort_order: images.length + okI });
          okI++;
        }
      }
      if (okI || okV) {
        const savedTxt = savedBytes > 50 * 1024 ? ` (সেভ ${formatBytes(savedBytes)})` : "";
        toast.success(`${okI} ছবি, ${okV} ভিডিও যোগ${savedTxt}`);
        refresh();
      }
    } finally { setUploading(false); }
  };

  const handlePaste = async () => {
    try {
      const items = await navigator.clipboard.read();
      const files: File[] = [];
      for (const item of items) {
        const type = item.types.find((t) => t.startsWith("image/"));
        if (type) {
          const blob = await item.getType(type);
          files.push(new File([blob], `paste-${Date.now()}-${files.length}.png`, { type }));
        }
      }
      if (!files.length) { toast.error("Clipboard-এ ছবি নেই"); return; }
      await uploadFiles(files);
    } catch { toast.error("Paste ব্যর্থ"); }
  };

  const addVideoLink = async () => {
    const url = prompt("ভিডিও লিংক (YouTube / Facebook / অন্য):");
    if (!url) return;
    const trimmed = url.trim();
    if (!trimmed) return;
    const { error } = await supabase.from("vendor_quote_videos").insert({ vendor_entry_id: vendor.id, video_type: detectVideoType(trimmed), url: trimmed, sort_order: videos.length });
    if (error) toast.error(error.message); else { toast.success("যোগ হয়েছে"); refresh(); }
  };

  const addNoteDraft = () => {
    setNoteDrafts((prev) => [...prev, { id: `draft-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, content: "", updated_at: new Date().toISOString(), isDraft: true }]);
  };
  const removeNoteDraft = (id: string) => setNoteDrafts((prev) => prev.filter((d) => d.id !== id));

  const delImage = async (row: any) => {
    if (!confirm("ছবি ডিলিট?")) return;
    await supabase.storage.from("vendor-screenshots").remove([row.screenshot_url]);
    await supabase.from("vendor_quote_images").delete().eq("id", row.id);
    refresh();
  };
  const delVideo = async (row: any) => {
    if (!confirm("ভিডিও ডিলিট?")) return;
    if (row.video_type === "mp4") await supabase.storage.from("vendor-screenshots").remove([row.url]);
    await supabase.from("vendor_quote_videos").delete().eq("id", row.id);
    refresh();
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-5xl w-[calc(100vw-1rem)] sm:w-auto max-h-[92vh] overflow-y-auto overscroll-contain p-0 border-2 border-slate-300 dark:border-slate-700">
        <DialogHeader className="px-4 sm:px-6 pt-5 pb-4 border-b-2 border-slate-300 dark:border-slate-700 bg-card">
          <DialogTitle className="flex items-center gap-2 text-base sm:text-lg min-w-0">
            <span className="inline-block w-1.5 h-6 bg-primary rounded-full shrink-0" />
            <span className="text-primary shrink-0">Vendor:</span>
            <span className="truncate">{vendor.vendor_name || "(নাম নেই)"}</span>
          </DialogTitle>
        </DialogHeader>
        <div className="px-4 sm:px-6 py-4 sm:py-5 space-y-4 sm:space-y-5">
          {/* Vendor name + description */}
          <div className="border-2 border-slate-300 dark:border-slate-700 rounded-xl overflow-hidden">
            <div className="bg-primary/10 border-b-2 border-slate-300 dark:border-slate-700 px-4 py-2.5 flex items-center gap-2.5">
              <span className="inline-block w-1.5 h-5 bg-primary rounded-full" />
              <h4 className="font-bold text-sm">Vendor তথ্য</h4>
            </div>
            <div className="p-3 sm:p-4 space-y-3">
              <div>
                <label className="text-xs font-semibold">Vendor Name</label>
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="vendor নাম" className="mt-1" />
              </div>
              <div>
                <label className="text-xs font-semibold">Description (product page এ দেখা যাবে)</label>
                <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} placeholder="যেমন: যোগাযোগ, ঠিকানা, মূল্য overview..." className="text-sm mt-1" />
              </div>
              <div className="flex justify-end">
                <Button size="sm" onClick={saveName} disabled={savingName} className="touch-manipulation">
                  {savingName ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Save className="h-4 w-4 mr-1" />}সেভ
                </Button>
              </div>
            </div>
          </div>

          {/* Notes */}
          <div className="border-2 border-amber-400/60 rounded-xl overflow-hidden">
            <div className="bg-amber-500/15 border-b-2 border-amber-400/60 px-4 py-2.5 flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="inline-block w-1.5 h-5 bg-amber-500 rounded-full" />
                <StickyNote className="h-4 w-4 text-amber-600" />
                <h4 className="font-bold text-sm">নোট</h4>
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-background border border-amber-400">{notes.length}</span>
              </div>
              <Button size="sm" variant="outline" onClick={addNoteDraft} className="touch-manipulation h-8">
                <Plus className="h-4 w-4 mr-1" />নতুন নোট
              </Button>
            </div>
            <div className="p-3 sm:p-4 bg-amber-50/30 dark:bg-amber-950/10">
              {(notes.length + noteDrafts.length) === 0 ? (
                <p className="text-xs text-muted-foreground">কোনো নোট নেই।</p>
              ) : (
                <div className="space-y-3">
                  {[...notes, ...noteDrafts].map((n: any) => (
                    <NoteRow key={n.id} note={n} vendorId={vendor.id} onRemoveDraft={removeNoteDraft} onChanged={refresh} />
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Voice */}
          <div className="border-2 border-emerald-400/60 rounded-xl overflow-hidden">
            <div className="bg-emerald-500/15 border-b-2 border-emerald-400/60 px-4 py-2.5 flex items-center gap-2.5">
              <span className="inline-block w-1.5 h-5 bg-emerald-500 rounded-full" />
              <Mic className="h-4 w-4 text-emerald-600" />
              <h4 className="font-bold text-sm">🎙 Voice Notes</h4>
            </div>
            <div className="p-3 sm:p-4 bg-emerald-50/30 dark:bg-emerald-950/10">
              <VendorVoiceManager vendorId={vendor.id} />
            </div>
          </div>

          {/* Media */}
          <div className="border-2 border-slate-300 dark:border-slate-700 rounded-xl overflow-hidden">
            <div className="bg-sky-500/15 border-b-2 border-slate-300 dark:border-slate-700 px-4 py-2.5 flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="inline-block w-1.5 h-5 bg-sky-500 rounded-full" />
                <ImageIcon className="h-4 w-4 text-sky-600" />
                <h4 className="font-bold text-sm">মিডিয়া</h4>
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-background border border-slate-300 dark:border-slate-700">{images.length + videos.length}</span>
              </div>
              <div className="flex gap-2 flex-wrap">
                <label className="inline-flex">
                  <Button asChild size="sm" variant="outline" disabled={uploading} className="touch-manipulation h-8">
                    <span className="cursor-pointer">
                      {uploading ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Upload className="h-4 w-4 mr-1" />}
                      আপলোড
                    </span>
                  </Button>
                  <input type="file" accept="image/*,video/*" multiple className="hidden" onChange={(e) => {
                    const list = Array.from(e.target.files || []);
                    if (list.length) uploadFiles(list);
                    e.target.value = "";
                  }} />
                </label>
                <Button size="sm" variant="outline" onClick={handlePaste} disabled={uploading} className="touch-manipulation h-8">
                  <Clipboard className="h-4 w-4 mr-1" /> Paste
                </Button>
                <Button size="sm" variant="outline" onClick={addVideoLink} className="touch-manipulation h-8">
                  <LinkIcon className="h-4 w-4 mr-1" /> ভিডিও লিংক
                </Button>
              </div>
            </div>
            <div className="p-3 sm:p-4">
              {images.length === 0 && videos.length === 0 ? (
                <p className="text-xs text-muted-foreground">কোনো মিডিয়া নেই।</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {images.map((img: any) => (
                    <VendorMediaCard
                      key={img.id}
                      mediaId={img.id}
                      mediaKind="vendor_image"
                      productId={vendor.product_id}
                      caption={img.caption || ""}
                      onCaptionSave={async (val) => {
                        await supabase.from("vendor_quote_images").update({ caption: val || null }).eq("id", img.id);
                        refresh();
                      }}
                    >
                      <FullImage path={img.screenshot_url} onDelete={() => delImage(img)} />
                    </VendorMediaCard>
                  ))}
                  {videos.map((v: any) => (
                    <VendorMediaCard
                      key={v.id}
                      mediaId={v.id}
                      mediaKind="vendor_video"
                      productId={vendor.product_id}
                      caption={v.caption || ""}
                      onCaptionSave={async (val) => {
                        await supabase.from("vendor_quote_videos").update({ caption: val || null }).eq("id", v.id);
                        refresh();
                      }}
                    >
                      <VideoBlock v={v} onDelete={() => delVideo(v)} />
                    </VendorMediaCard>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function VendorQuoteManager({ productId }: Props) {
  const qc = useQueryClient();
  const [openVendor, setOpenVendor] = useState<any | null>(null);
  const [creating, setCreating] = useState(false);

  const { data: vendors = [], isLoading } = useQuery({
    queryKey: ["vendor-entries", productId],
    enabled: !!productId,
    queryFn: async () => {
      const { data } = await supabase.from("vendor_entries").select("*").eq("product_id", productId!).order("created_at", { ascending: false });
      if (!data) return [];
      const ids = data.map((v) => v.id);
      if (!ids.length) return data.map((v) => ({ ...v, _imgCount: 0, _vidCount: 0, _noteCount: 0, _thumb: null }));
      const [imgs, vids, ntes] = await Promise.all([
        supabase.from("vendor_quote_images").select("vendor_entry_id, screenshot_url, sort_order").in("vendor_entry_id", ids).order("sort_order"),
        supabase.from("vendor_quote_videos").select("vendor_entry_id").in("vendor_entry_id", ids),
        supabase.from("vendor_notes").select("vendor_entry_id").in("vendor_entry_id", ids),
      ]);
      const byImg: Record<string, any[]> = {};
      (imgs.data || []).forEach((i: any) => { (byImg[i.vendor_entry_id] ||= []).push(i); });
      const byVid: Record<string, number> = {};
      (vids.data || []).forEach((i: any) => { byVid[i.vendor_entry_id] = (byVid[i.vendor_entry_id] || 0) + 1; });
      const byNote: Record<string, number> = {};
      (ntes.data || []).forEach((i: any) => { byNote[i.vendor_entry_id] = (byNote[i.vendor_entry_id] || 0) + 1; });
      return data.map((v) => ({
        ...v,
        _imgCount: byImg[v.id]?.length || 0,
        _vidCount: byVid[v.id] || 0,
        _noteCount: byNote[v.id] || 0,
        _thumb: byImg[v.id]?.[0]?.screenshot_url || null,
      }));
    },
  });

  if (!productId) return <p className="text-sm text-muted-foreground">প্রথমে প্রোডাক্ট সেভ করুন।</p>;

  const refresh = () => qc.invalidateQueries({ queryKey: ["vendor-entries", productId] });

  const addVendor = async () => {
    setCreating(true);
    const { data, error } = await supabase.from("vendor_entries").insert({ product_id: productId, vendor_name: "নতুন Vendor" }).select("*").single();
    setCreating(false);
    if (error) { toast.error(error.message); return; }
    refresh();
    setOpenVendor({ ...data, _imgCount: 0, _vidCount: 0, _noteCount: 0, _thumb: null });
  };

  const delVendor = async (v: any, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm(`"${v.vendor_name || "Vendor"}" এবং এর সব ডেটা ডিলিট করবেন?`)) return;
    const [imgs, vids] = await Promise.all([
      supabase.from("vendor_quote_images").select("screenshot_url").eq("vendor_entry_id", v.id),
      supabase.from("vendor_quote_videos").select("url, video_type").eq("vendor_entry_id", v.id),
    ]);
    const paths = [
      ...(imgs.data || []).map((i: any) => i.screenshot_url),
      ...(vids.data || []).filter((i: any) => i.video_type === "mp4").map((i: any) => i.url),
    ];
    if (paths.length) await supabase.storage.from("vendor-screenshots").remove(paths);
    await supabase.from("vendor_notes").delete().eq("vendor_entry_id", v.id);
    await supabase.from("vendor_quote_images").delete().eq("vendor_entry_id", v.id);
    await supabase.from("vendor_quote_videos").delete().eq("vendor_entry_id", v.id);
    await supabase.from("vendor_entries").delete().eq("id", v.id);
    refresh();
  };

  return (
    <div className="space-y-3">
      <Button size="sm" onClick={addVendor} disabled={creating}>
        {creating ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Plus className="h-4 w-4 mr-1" />}
        নতুন Vendor যোগ করুন
      </Button>

      {isLoading ? (
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      ) : vendors.length === 0 ? (
        <p className="text-sm text-muted-foreground">কোনো vendor নেই।</p>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {vendors.map((v: any) => (
            <div
              key={v.id}
              className="border rounded-xl overflow-hidden bg-card hover:border-primary/50 hover:shadow-md cursor-pointer transition group"
              onClick={() => setOpenVendor(v)}
            >
              <div className="aspect-square bg-gradient-to-br from-muted/30 to-muted/60 relative">
                {v._thumb ? (
                  <Thumb path={v._thumb} />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-muted-foreground/40">
                    <ImageIcon className="h-12 w-12" />
                  </div>
                )}
                <Button
                  size="icon" variant="destructive"
                  className="absolute top-1.5 right-1.5 h-7 w-7 opacity-0 group-hover:opacity-100 transition"
                  onClick={(e) => delVendor(v, e)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
              <div className="p-2.5">
                <div className="text-sm font-semibold truncate">{v.vendor_name || "(নাম নেই)"}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {openVendor && (
        <VendorDetail
          vendor={openVendor}
          onClose={() => setOpenVendor(null)}
          onChanged={refresh}
        />
      )}
    </div>
  );
}
