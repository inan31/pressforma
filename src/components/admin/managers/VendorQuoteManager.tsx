import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Loader2, Trash2, Upload, Clipboard, Download, Plus, Save, ImageIcon } from "lucide-react";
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

const Thumb = ({ path, onClick }: { path: string; onClick?: () => void }) => {
  const { data: url } = useSignedUrl(path);
  return url ? (
    <img src={url} alt="" className="w-full h-full object-cover cursor-pointer" onClick={onClick} />
  ) : (
    <div className="w-full h-full bg-muted animate-pulse" />
  );
};

const FullImage = ({ path, onDownload, onDelete }: { path: string; onDownload: () => void; onDelete: () => void }) => {
  const { data: url } = useSignedUrl(path);
  return (
    <div className="relative group">
      {url ? (
        <img src={url} className="w-full h-48 object-cover rounded" alt="" />
      ) : (
        <div className="w-full h-48 bg-muted animate-pulse rounded" />
      )}
      <div className="absolute top-1 right-1 flex gap-1 opacity-0 group-hover:opacity-100 transition">
        {url && (
          <Button size="icon" variant="secondary" className="h-7 w-7 shadow" onClick={() => onDownload()} title="ডাউনলোড">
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

function VendorDetail({ vendor, onClose, onChanged }: { vendor: any; onClose: () => void; onChanged: () => void }) {
  const qc = useQueryClient();
  const [name, setName] = useState(vendor.vendor_name || "");
  const [notes, setNotes] = useState(vendor.notes || "");
  const [savingMeta, setSavingMeta] = useState(false);
  const [uploading, setUploading] = useState(false);

  const { data: images = [], isLoading } = useQuery({
    queryKey: ["vendor-images", vendor.id],
    queryFn: async () => {
      const { data } = await supabase.from("vendor_quote_images").select("*").eq("vendor_entry_id", vendor.id).order("sort_order");
      return data || [];
    },
  });

  const refresh = () => qc.invalidateQueries({ queryKey: ["vendor-images", vendor.id] });

  const saveMeta = async () => {
    setSavingMeta(true);
    const { error } = await supabase.from("vendor_entries").update({ vendor_name: name || null, notes: notes || null, updated_at: new Date().toISOString() }).eq("id", vendor.id);
    setSavingMeta(false);
    if (error) toast.error(error.message);
    else { toast.success("সেভ হয়েছে"); onChanged(); }
  };

  const uploadOne = async (file: File) => {
    if (!file.type.startsWith("image/")) return false;
    const path = `${vendor.product_id}/${vendor.id}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}-${file.name.replace(/[^a-z0-9.]/gi, "_")}`;
    const { error } = await supabase.storage.from("vendor-screenshots").upload(path, file);
    if (error) { toast.error(error.message); return false; }
    await supabase.from("vendor_quote_images").insert({ vendor_entry_id: vendor.id, screenshot_url: path, sort_order: images.length });
    return true;
  };

  const uploadFiles = async (files: File[]) => {
    if (!files.length) return;
    setUploading(true);
    try {
      let ok = 0;
      for (const f of files) { if (await uploadOne(f)) ok++; }
      if (ok) { toast.success(`${ok} টি যোগ হয়েছে`); refresh(); }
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

  const delImage = async (row: any) => {
    if (!confirm("ডিলিট?")) return;
    await supabase.storage.from("vendor-screenshots").remove([row.screenshot_url]);
    await supabase.from("vendor_quote_images").delete().eq("id", row.id);
    refresh();
  };

  const downloadImage = async (path: string) => {
    const { data } = await supabase.storage.from("vendor-screenshots").createSignedUrl(path, 3600);
    if (data?.signedUrl) downloadFromUrl(data.signedUrl, path.split("/").pop() || "image.png");
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Vendor: {vendor.vendor_name || "(নাম নেই)"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid gap-3">
            <div>
              <label className="text-xs font-medium">Vendor Name</label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="vendor নাম" />
            </div>
            <div>
              <label className="text-xs font-medium">Notes</label>
              <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={4} placeholder="vendor সম্পর্কে যেকোনো তথ্য, quote details, contact..." />
            </div>
            <div className="flex justify-end">
              <Button size="sm" onClick={saveMeta} disabled={savingMeta}>
                {savingMeta ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Save className="h-4 w-4 mr-1" />}
                Vendor সেভ
              </Button>
            </div>
          </div>

          <div className="border-t pt-3 space-y-2">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h4 className="font-semibold text-sm">ছবি ({images.length})</h4>
              <div className="flex gap-2 flex-wrap">
                <label className="inline-flex">
                  <Button asChild size="sm" variant="outline" disabled={uploading}>
                    <span className="cursor-pointer">
                      {uploading ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Upload className="h-4 w-4 mr-1" />}
                      একাধিক আপলোড
                    </span>
                  </Button>
                  <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => {
                    const list = Array.from(e.target.files || []);
                    if (list.length) uploadFiles(list);
                    e.target.value = "";
                  }} />
                </label>
                <Button size="sm" variant="outline" onClick={handlePaste} disabled={uploading}>
                  <Clipboard className="h-4 w-4 mr-1" /> Paste
                </Button>
              </div>
            </div>
            {isLoading ? (
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            ) : images.length === 0 ? (
              <p className="text-sm text-muted-foreground">কোনো ছবি নেই।</p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {images.map((img: any) => (
                  <FullImage
                    key={img.id}
                    path={img.screenshot_url}
                    onDownload={() => downloadImage(img.screenshot_url)}
                    onDelete={() => delImage(img)}
                  />
                ))}
              </div>
            )}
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
      // attach image counts + first thumb
      const ids = data.map((v) => v.id);
      if (!ids.length) return data.map((v) => ({ ...v, _count: 0, _thumb: null }));
      const { data: imgs } = await supabase.from("vendor_quote_images").select("vendor_entry_id, screenshot_url, sort_order").in("vendor_entry_id", ids).order("sort_order");
      const byVendor: Record<string, any[]> = {};
      (imgs || []).forEach((i: any) => { (byVendor[i.vendor_entry_id] ||= []).push(i); });
      return data.map((v) => ({ ...v, _count: byVendor[v.id]?.length || 0, _thumb: byVendor[v.id]?.[0]?.screenshot_url || null }));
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
    setOpenVendor({ ...data, _count: 0, _thumb: null });
  };

  const delVendor = async (v: any, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm(`"${v.vendor_name || "Vendor"}" এবং এর সব ছবি ডিলিট করবেন?`)) return;
    // remove storage objects
    const { data: imgs } = await supabase.from("vendor_quote_images").select("screenshot_url").eq("vendor_entry_id", v.id);
    if (imgs?.length) await supabase.storage.from("vendor-screenshots").remove(imgs.map((i: any) => i.screenshot_url));
    await supabase.from("vendor_entries").delete().eq("id", v.id);
    refresh();
  };

  return (
    <div className="space-y-3">
      <Button size="sm" variant="outline" onClick={addVendor} disabled={creating}>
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
              className="border rounded-lg overflow-hidden bg-card hover:border-primary/40 cursor-pointer transition group"
              onClick={() => setOpenVendor(v)}
            >
              <div className="aspect-square bg-muted/30 relative">
                {v._thumb ? (
                  <Thumb path={v._thumb} />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-muted-foreground/50">
                    <ImageIcon className="h-10 w-10" />
                  </div>
                )}
                <span className="absolute bottom-1 right-1 bg-background/90 text-[10px] px-1.5 py-0.5 rounded">{v._count} ছবি</span>
                <Button
                  size="icon" variant="destructive"
                  className="absolute top-1 right-1 h-7 w-7 opacity-0 group-hover:opacity-100 transition"
                  onClick={(e) => delVendor(v, e)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
              <div className="p-2">
                <div className="text-sm font-medium truncate">{v.vendor_name || "(নাম নেই)"}</div>
                {v.notes && <div className="text-[10px] text-muted-foreground line-clamp-2 mt-0.5">{v.notes}</div>}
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
