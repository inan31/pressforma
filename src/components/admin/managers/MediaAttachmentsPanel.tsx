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
          url: path, label: file.name, file_size: file.size