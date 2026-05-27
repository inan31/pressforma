import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Paperclip, Link as LinkIcon, Youtube, Trash2, Upload, Loader2, ExternalLink, Download, Share2 } from "lucide-react";
import { toast } from "sonner";
import { shareNative, joinShareText } from "@/utils/share";

interface Props {
  mediaType: "image" | "video";
  mediaId: string | undefined;
  productId: string | undefined;
}

const BUCKET = "product-source-files";

export default function MediaAttachmentsPanel({ mediaType, mediaId, productId }: Props) {
  const qc = useQueryClient();
  const [uploading, setUploading] = useState(false);
  const [linkMode, setLinkMode] = useState<null | "drive" | "youtube">(null);
  const [linkUrl, setLinkUrl] = useState("");
  const [linkLabel, setLinkLabel] = useState("");

  const queryKey = ["media-attachments", mediaType, mediaId];

  const { data: attachments = [], isLoading } = useQuery({
    queryKey,
    enabled: !!mediaId,
    queryFn: async () => {
      const { data } = await supabase
        .from("product_media_attachments").select("*")
        .eq("media_type", mediaType).eq("media_id", mediaId!)
        .order("sort_order").order("created_at");
      return data || [];
    },
  });

  if (!mediaId) return <p className="text-xs text-muted-foreground italic">Attachment যোগ করতে আগে save করুন।</p>;

  const refresh = () => qc.invalidateQueries({ queryKey });

  const uploadFiles = async (files: File[]) => {
    if (!productId) return;
    setUploading(true);
    try {
      let idx = attachments.length;
      for (const file of files) {
        if (file.size > 50 * 1024 * 1024) { toast.error(`${file.name}: 50MB এর বেশি`); continue; }
        const path = `${productId}/attach/${Date.now()}-${Math.random().toString(36).slice(2, 6)}-${file.name.replace(/[^a-z0-9.]/gi, "_")}`;
        const { error: upErr } = await supabase.storage.from(BUCKET).upload(path, file);
        if (upErr) { toast.error(`${file.name}: ${upErr.message}`); continue; }
        const { error } = await supabase.from("product_media_attachments").insert({
          media_type: mediaType, media_id: mediaId, attachment_type: "upload",
          url: path, label: file.name, file_size: file.size, sort_order: idx++,
        });
        if (error) toast.error(error.message);
      }
      toast.success("আপলোড সম্পন্ন");
      refresh();
    } finally { setUploading(false); }
  };

  const addLink = async () => {
    if (!linkUrl.trim()) return;
    const { error } = await supabase.from("product_media_attachments").insert({
      media_type: mediaType, media_id: mediaId, attachment_type: linkMode!,
      url: linkUrl.trim(), label: linkLabel.trim() || linkUrl.trim(), sort_order: attachments.length,
    });
    if (error) { toast.error(error.message); return; }
    toast.success("Link যোগ হয়েছে");
    setLinkMode(null); setLinkUrl(""); setLinkLabel("");
    refresh();
  };

  const deleteRow = async (row: any) => {
    if (!confirm("Attachment ডিলিট করবেন?")) return;
    if (row.attachment_type === "upload") await supabase.storage.from(BUCKET).remove([row.url]);
    await supabase.from("product_media_attachments").delete().eq("id", row.id);
    refresh();
  };

  const getOpenUrl = async (row: any): Promise<string | null> => {
    if (row.attachment_type === "upload") {
      const { data } = await supabase.storage.from(BUCKET).createSignedUrl(row.url, 60 * 60 * 24, { download: row.label || undefined });
      return data?.signedUrl || null;
    }
    return row.url.startsWith("http") ? row.url : `https://${row.url}`;
  };

  const openAttachment = async (row: any) => {
    const u = await getOpenUrl(row);
    if (u) window.open(u, "_blank");
  };

  const shareOne = async (row: any) => {
    const u = await getOpenUrl(row);
    if (!u) return;
    if (row.attachment_type === "upload") {
      await shareNative({ text: row.label || "", fileUrls: [{ url: u, filename: row.label }] });
    } else {
      await shareNative({ text: joinShareText([row.label, u]) });
    }
  };

  const shareAll = async () => {
    if (!attachments.length) return;
    const uploads = (attachments as any[]).filter((a) => a.attachment_type === "upload");
    const links = (attachments as any[]).filter((a) => a.attachment_type !== "upload");
    const fileUrls: { url: string; filename?: string }[] = [];
    for (const a of uploads) {
      const u = await getOpenUrl(a);
      if (u) fileUrls.push({ url: u, filename: a.label });
    }
    const text = joinShareText(links.map((a) => `${a.label || ""}\n${a.url}`));
    await shareNative({ text, fileUrls });
  };

  const iconFor = (t: string) => t === "drive" ? <LinkIcon className="h-3.5 w-3.5" /> : t === "youtube" ? <Youtube className="h-3.5 w-3.5" /> : <Paperclip className="h-3.5 w-3.5" />;

  return (
    <div className="space-y-2 border-t pt-2">
      <div className="flex items-center justify-between flex-wrap gap-1">
        <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wide">Attachments ({attachments.length})</span>
        <div className="flex gap-1 flex-wrap">
          {attachments.length > 0 && (
            <Button size="sm" variant="ghost" className="h-7 px-2 text-xs text-primary" onClick={shareAll}>
              <Share2 className="h-3 w-3 mr-1" /> Share All
            </Button>
          )}
          <label className="inline-flex">
            <Button asChild size="sm" variant="ghost" className="h-7 px-2 text-xs" disabled={uploading}>
              <span className="cursor-pointer">
                {uploading ? <Loader2 className="h-3 w-3 mr-1 animate-spin" /> : <Upload className="h-3 w-3 mr-1" />} ফাইল
              </span>
            </Button>
            <input type="file" multiple className="hidden" onChange={(e) => { const list = Array.from(e.target.files || []); if (list.length) uploadFiles(list); e.target.value = ""; }} />
          </label>
          <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => { setLinkMode("drive"); setLinkUrl(""); setLinkLabel(""); }}>
            <LinkIcon className="h-3 w-3 mr-1" /> Link
          </Button>
          <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => { setLinkMode("youtube"); setLinkUrl(""); setLinkLabel(""); }}>
            <Youtube className="h-3 w-3 mr-1" /> YouTube
          </Button>
        </div>
      </div>

      {linkMode && (
        <div className="p-2 bg-muted/40 rounded-md space-y-2">
          <Input value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} placeholder={linkMode === "drive" ? "https://drive.google.com/..." : "https://youtube.com/..."} className="h-8 text-xs" autoFocus />
          <Input value={linkLabel} onChange={(e) => setLinkLabel(e.target.value)} placeholder="Label (optional)" className="h-8 text-xs" />
          <div className="flex gap-1 justify-end">
            <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => setLinkMode(null)}>বাতিল</Button>
            <Button size="sm" className="h-7 text-xs" onClick={addLink}>যোগ</Button>
          </div>
        </div>
      )}

      {isLoading ? (
        <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
      ) : attachments.length === 0 ? (
        <p className="text-[11px] text-muted-foreground italic">কোনো attachment নেই</p>
      ) : (
        <div className="space-y-1">
          {attachments.map((a: any) => (
            <div key={a.id} className="flex items-center gap-2 p-1.5 border rounded text-xs bg-background">
              <span className="text-muted-foreground">{iconFor(a.attachment_type)}</span>
              <span className="px-1.5 py-0.5 bg-muted rounded text-[9px] font-mono uppercase">{a.attachment_type}</span>
              <span className="flex-1 truncate">{a.label || a.url}</span>
              <button onClick={() => shareOne(a)} className="text-primary hover:opacity-80" title="Share">
                <Share2 className="h-3.5 w-3.5" />
              </button>
              <button onClick={() => openAttachment(a)} className="text-muted-foreground hover:text-foreground" title="খুলুন">
                {a.attachment_type === "upload" ? <Download className="h-3.5 w-3.5" /> : <ExternalLink className="h-3.5 w-3.5" />}
              </button>
              <button onClick={() => deleteRow(a)} className="text-destructive hover:opacity-80">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
