import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Trash2, Loader2, Upload, Film, Link as LinkIcon } from "lucide-react";
import { toast } from "sonner";
import MediaAttachmentsPanel from "./MediaAttachmentsPanel";
import { detectVideoType } from "@/utils/videoUtils";

interface Props { productId: string | undefined; }

export default function VideoManager({ productId }: Props) {
  const qc = useQueryClient();
  const [uploading, setUploading] = useState(false);

  const { data: videos = [], isLoading } = useQuery({
    queryKey: ["product-videos", productId],
    enabled: !!productId,
    queryFn: async () => {
      const { data } = await supabase.from("product_videos").select("*").eq("product_id", productId!).order("sort_order");
      return data || [];
    },
  });

  if (!productId) return <p className="text-sm text-muted-foreground">প্রথমে প্রোডাক্ট সেভ করুন তারপর ভিডিও যোগ করুন।</p>;

  const addRow = async (video_type: string, url: string, caption?: string) => {
    const { error } = await supabase.from("product_videos").insert({
      product_id: productId,
      url,
      video_type,
      caption: caption || null,
      sort_order: videos.length,
    });
    if (error) toast.error(error.message); else qc.invalidateQueries({ queryKey: ["product-videos", productId] });
  };

  const updateRow = async (id: string, patch: any) => {
    const { error } = await supabase.from("product_videos").update(patch).eq("id", id);
    if (error) toast.error(error.message); else qc.invalidateQueries({ queryKey: ["product-videos", productId] });
  };

  const deleteRow = async (id: string) => {
    if (!confirm("ডিলিট করবেন?")) return;
    const { error } = await supabase.from("product_videos").delete().eq("id", id);
    if (error) toast.error(error.message); else qc.invalidateQueries({ queryKey: ["product-videos", productId] });
  };

  const uploadMp4 = async (file: File) => {
    if (file.size > 100 * 1024 * 1024) { toast.error("ভিডিও 100MB এর বেশি"); return; }
    setUploading(true);
    try {
      const path = `${productId}/${Date.now()}-${file.name.replace(/[^a-z0-9.]/gi, "_")}`;
      const { error } = await supabase.storage.from("product-videos").upload(path, file);
      if (error) throw error;
      await addRow("mp4", path);
      toast.success("আপলোড হয়েছে");
    } catch (e: any) { toast.error(e.message); } finally { setUploading(false); }
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-2 flex-wrap">
        <Button size="sm" variant="outline" onClick={() => {
          const url = prompt("ভিডিও লিংক (YouTube / Facebook / অন্য):");
          if (!url) return;
          const trimmed = url.trim();
          if (!trimmed) return;
          addRow(detectVideoType(trimmed), trimmed);
        }}>
          <LinkIcon className="h-4 w-4 mr-1" /> ভিডিও লিংক যোগ
        </Button>
        <label className="inline-flex">
          <Button asChild size="sm" variant="outline" disabled={uploading}>
            <span className="cursor-pointer">
              {uploading ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Upload className="h-4 w-4 mr-1" />}
              MP4 আপলোড
            </span>
          </Button>
          <input type="file" accept="video/mp4" className="hidden" onChange={(e) => e.target.files?.[0] && uploadMp4(e.target.files[0])} />
        </label>
      </div>

      {isLoading ? <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /> : videos.length === 0 ? (
        <p className="text-sm text-muted-foreground">কোনো ভিডিও নেই।</p>
      ) : (
        <div className="space-y-2">
          {videos.map((v: any) => (
            <div key={v.id} className="p-3 border rounded-lg space-y-3">
              <div className="flex items-start gap-3">
                <Film className="h-5 w-5 text-muted-foreground mt-1" />
                <div className="flex-1 space-y-2">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="px-2 py-0.5 bg-muted rounded font-mono uppercase">{v.video_type}</span>
                    <code className="text-muted-foreground truncate flex-1">{v.url}</code>
                  </div>
                  <Textarea
                    defaultValue={v.caption || ""}
                    placeholder="Description / ক্যাপশন (ভিডিওর নিচে দেখাবে)"
                    rows={2}
                    className="text-sm"
                    onBlur={(e) => e.target.value !== (v.caption || "") && updateRow(v.id, { caption: e.target.value || null })}
                  />
                </div>
                <Button size="icon" variant="ghost" className="text-destructive h-8 w-8" onClick={() => deleteRow(v.id)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
              <MediaAttachmentsPanel mediaType="video" mediaId={v.id} productId={productId} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
