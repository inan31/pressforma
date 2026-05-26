import { useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, Trash2, Upload, Clipboard } from "lucide-react";
import { toast } from "sonner";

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

const VendorImage = ({ path }: { path: string }) => {
  const { data: url } = useSignedUrl(path);
  return url ? <img src={url} alt="" className="w-full h-40 object-cover rounded" /> : <div className="w-full h-40 bg-muted animate-pulse rounded" />;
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

  const uploadFile = async (file: File) => {
    if (!file.type.startsWith("image/")) { toast.error("শুধু image"); return; }
    setUploading(true);
    try {
      const path = `${productId}/${Date.now()}-${file.name.replace(/[^a-z0-9.]/gi, "_")}`;
      const { error } = await supabase.storage.from("vendor-screenshots").upload(path, file);
      if (error) throw error;
      await supabase.from("vendor_quotes").insert({ product_id: productId, screenshot_url: path, caption: caption || null });
      setCaption("");
      toast.success("যোগ হয়েছে");
      refresh();
    } catch (e: any) { toast.error(e.message); } finally { setUploading(false); }
  };

  const handlePaste = async () => {
    try {
      const items = await navigator.clipboard.read();
      for (const item of items) {
        const type = item.types.find((t) => t.startsWith("image/"));
        if (type) {
          const blob = await item.getType(type);
          const file = new File([blob], `paste-${Date.now()}.png`, { type });
          await uploadFile(file);
          return;
        }
      }
      toast.error("Clipboard-এ ছবি নেই");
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
          placeholder="ক্যাপশন (vendor name, date, quote details...)"
          rows={2}
        />
        <div className="flex gap-2 flex-wrap">
          <label className="inline-flex">
            <Button asChild size="sm" variant="outline" disabled={uploading}>
              <span className="cursor-pointer">
                {uploading ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Upload className="h-4 w-4 mr-1" />}
                Screenshot আপলোড
              </span>
            </Button>
            <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && uploadFile(e.target.files[0])} />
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
              <VendorImage path={q.screenshot_url} />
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
