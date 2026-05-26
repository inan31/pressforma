import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, Trash2, Upload, Clipboard, Download } from "lucide-react";
import { toast } from "sonner";
import { downloadFromUrl } from "@/utils/downloadFile";

interface Props { productId: string | undefined; }

function useSignedUrl(path: string | undefined) {
  return useQuery({
    queryKey: ["signed-vendor", path],
    enabled: !!path,
    queryFn: async () => {
      const { data } = await supabase.storage.from("vendor-screenshots").createSignedUrl(path!, 3600);
      return data?.signedUrl || "";
    },
    staleTime: 1000 * 60 * 50,
  });
}

const VendorImage = ({ path, onDownload }: { path: string; onDownload: (url: string) => void }) => {
  const { data: url } = useSignedUrl(path);
  return (
    <div className="relative group">
      {url ? (
        <img src={url} alt="" className="w-full h-40 object-cover rounded" />
      ) : (
        <div className="w-full h-40 bg-muted animate-pulse rounded" />
      )}
      {url && (
        <Button
          size="icon"
          variant="secondary"
          className="absolute top-1 right-1 h-7 w-7 opacity-0 group-hover:opacity-100 transition shadow"
          onClick={() => onDownload(url)}
          title="ডাউনলোড"
        >
          <Download className="h-3.5 w-3.5" />
        </Button>
      )}
    </div>
  );
};

export default function VendorQuoteManager({ productId }: Props) {
  const qc = useQueryClient();
  const [uploading, setUploading] = useState(false);
  const [caption, setCaption] = useState("");

  const { data: quotes = [], isLoading } = useQuery({
    queryKey: ["vendor-quotes", productId],
    enabled: !!productId,
    queryFn: async () => {
      const { data } = await supabase.from("vendor_quotes").select("*").eq("product_id", productId!).order("created_at", { ascending: false });
      return data || [];
    },
  });

  if (!productId) return <p className="text-sm text-muted-foreground">প্রথমে প্রোডাক্ট সেভ করুন।</p>;

  const refresh = () => qc.invalidateQueries({ queryKey: ["vendor-quotes", productId] });

  const uploadOne = async (file: File, cap: string | null) => {
    if (!file.type.startsWith("image/")) { toast.error(`${file.name}: শুধু image`); return false; }
    const path = `${productId}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}-${file.name.replace(/[^a-z0-9.]/gi, "_")}`;
    const { error } = await supabase.storage.from("vendor-screenshots").upload(path, file);
    if (error) { toast.error(error.message); return false; }
    await supabase.from("vendor_quotes").insert({ product_id: productId, screenshot_url: path, caption: cap });
    return true;
  };

  const uploadFiles = async (files: File[]) => {
    if (!files.length) return;
    setUploading(true);
    try {
      let ok = 0;
      for (const f of files) {
        const res = await uploadOne(f, caption || null);
        if (res) ok++;
      }
      if (ok) toast.success(`${ok} টি যোগ হয়েছে`);
      setCaption("");
      refresh();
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
    } catch { toast.error("Paste ব্যর্থ — browser permission লাগবে"); }
  };

  const del = async (row: any) => {
    if (!confirm("ডিলিট?")) return;
    await supabase.storage.from("vendor-screenshots").remove([row.screenshot_url]);
    await supabase.from("vendor_quotes").delete().eq("id", row.id);
    refresh();
  };

  return (
    <div className="space-y-4">
      <div className="p-3 border rounded-lg space-y-2 bg-muted/20">
        <Textarea
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          placeholder="ক্যাপশন (vendor name, date, quote details...) — একাধিক ছবি দিলে সবগুলোতে একই ক্যাপশন বসবে"
          rows={2}
        />
        <div className="flex gap-2 flex-wrap">
          <label className="inline-flex">
            <Button asChild size="sm" variant="outline" disabled={uploading}>
              <span className="cursor-pointer">
                {uploading ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Upload className="h-4 w-4 mr-1" />}
                Screenshot আপলোড (একাধিক)
              </span>
            </Button>
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => {
                const list = Array.from(e.target.files || []);
                if (list.length) uploadFiles(list);
                e.target.value = "";
              }}
            />
          </label>
          <Button size="sm" variant="outline" onClick={handlePaste} disabled={uploading}>
            <Clipboard className="h-4 w-4 mr-1" /> Clipboard থেকে paste
          </Button>
        </div>
      </div>

      {isLoading ? <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /> : quotes.length === 0 ? (
        <p className="text-sm text-muted-foreground">কোনো vendor quote নেই।</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          {quotes.map((q: any) => (
            <div key={q.id} className="border rounded-lg overflow-hidden bg-card">
              <VendorImage
                path={q.screenshot_url}
                onDownload={(url) => downloadFromUrl(url, `vendor-${q.id}.png`)}
              />
              <div className="p-2 space-y-1">
                {q.caption && <p className="text-xs whitespace-pre-wrap">{q.caption}</p>}
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-muted-foreground">{new Date(q.created_at).toLocaleString("bn-BD")}</span>
                  <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => del(q)}><Trash2 className="h-3.5 w-3.5" /></Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
