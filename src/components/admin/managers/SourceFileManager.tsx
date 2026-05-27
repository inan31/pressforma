import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Trash2, Loader2, Upload, Link as LinkIcon, FileText, Download, Share2, CheckSquare, Square } from "lucide-react";
import { toast } from "sonner";
import { downloadFromUrl } from "@/utils/downloadFile";
import ShareComposer, { type ShareItem } from "@/components/ShareComposer";

interface Props { productId: string | undefined; }

const FILE_TYPES = ["PSD", "AI", "PDF", "CDR", "EPS", "SVG", "ZIP", "OTHER"];

const detectType = (filename: string): string => {
  const ext = filename.split(".").pop()?.toUpperCase() || "";
  return FILE_TYPES.includes(ext) ? ext : "OTHER";
};

export default function SourceFileManager({ productId }: Props) {
  const qc = useQueryClient();
  const [uploading, setUploading] = useState(false);
  const [driveOpen, setDriveOpen] = useState(false);
  const [driveUrl, setDriveUrl] = useState("");
  const [driveLabel, setDriveLabel] = useState("");
  const [driveType, setDriveType] = useState("OTHER");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [shareOpen, setShareOpen] = useState(false);
  const [shareItems, setShareItems] = useState<ShareItem[]>([]);

  const { data: files = [], isLoading } = useQuery({
    queryKey: ["product-source-files", productId],
    enabled: !!productId,
    queryFn: async () => {
      const { data } = await supabase.from("product_source_files").select("*").eq("product_id", productId!).order("sort_order");
      return data || [];
    },
  });

  if (!productId) return <p className="text-sm text-muted-foreground">প্রথমে প্রোডাক্ট সেভ করুন।</p>;

  const refresh = () => qc.invalidateQueries({ queryKey: ["product-source-files", productId] });

  const uploadFiles = async (filesToUpload: File[]) => {
    setUploading(true);
    try {
      let idx = files.length;
      for (const file of filesToUpload) {
        if (file.size > 50 * 1024 * 1024) { toast.error(`${file.name}: 50MB এর বেশি`); continue; }
        const path = `${productId}/${Date.now()}-${Math.random().toString(36).slice(2,6)}-${file.name.replace(/[^a-z0-9.]/gi, "_")}`;
        const { error } = await supabase.storage.from("product-source-files").upload(path, file);
        if (error) { toast.error(`${file.name}: ${error.message}`); continue; }
        await supabase.from("product_source_files").insert({
          product_id: productId, url: path, storage_type: "upload",
          file_type: detectType(file.name), label: file.name, file_size: file.size, sort_order: idx++,
        });
      }
      toast.success("আপলোড সম্পন্ন");
      refresh();
    } finally { setUploading(false); }
  };

  const getOpenUrl = async (row: any): Promise<string | null> => {
    if (row.storage_type === "upload") {
      const { data } = await supabase.storage.from("product-source-files").createSignedUrl(row.url, 60 * 60 * 24, { download: row.label });
      return data?.signedUrl || null;
    }
    return row.url;
  };

  const handleDownload = async (row: any) => {
    const u = await getOpenUrl(row);
    if (!u) return;
    if (row.storage_type === "upload") downloadFromUrl(u, row.label);
    else window.open(u, "_blank");
  };

  const handleShare = async (row: any) => {
    const u = await getOpenUrl(row);
    if (!u) return;
    setShareItems([{
      id: row.id,
      kind: "file",
      url: u,
      filename: row.label || `${row.file_type}-file`,
      caption: row.label || row.file_type,
    }]);
    setShareOpen(true);
  };

  const bulkShare = async (rows: any[]) => {
    if (!rows.length) return;
    toast.message("Files প্রস্তুত হচ্ছে...");
    const items: ShareItem[] = [];
    for (const r of rows) {
      const u = await getOpenUrl(r);
      if (!u) continue;
      items.push({
        id: r.id,
        kind: "file",
        url: u,
        filename: r.label || `${r.file_type}-file`,
        caption: r.label || r.file_type,
      });
    }
    if (!items.length) return toast.error("কোনো ফাইল প্রস্তুত হয়নি");
    setShareItems(items);
    setShareOpen(true);
  };
  const bulkDownload = async (rows: any[]) => {
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      setTimeout(async () => {
        const u = await getOpenUrl(r);
        if (!u) return;
        if (r.storage_type === "upload") downloadFromUrl(u, r.label);
        else window.open(u, "_blank");
      }, i * 300);
    }
  };

  const toggleSel = (id: string) => setSelected((prev) => {
    const n = new Set(prev); if (n.has(id)) n.delete(id); else n.add(id); return n;
  });

  const addDriveLink = async () => {
    if (!driveUrl) return;
    const { error } = await supabase.from("product_source_files").insert({
      product_id: productId, url: driveUrl, storage_type: "drive",
      file_type: driveType, label: driveLabel || driveUrl, sort_order: files.length,
    });
    if (error) { toast.error(error.message); return; }
    toast.success("Link যোগ হয়েছে");
    setDriveOpen(false); setDriveUrl(""); setDriveLabel(""); setDriveType("OTHER");
    refresh();
  };

  const deleteRow = async (row: any) => {
    if (!confirm("ডিলিট করবেন?")) return;
    if (row.storage_type === "upload") await supabase.storage.from("product-source-files").remove([row.url]);
    await supabase.from("product_source_files").delete().eq("id", row.id);
    refresh();
  };

  const fmtSize = (n?: number) => {
    if (!n) return "";
    if (n < 1024) return `${n}B`;
    if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)}KB`;
    return `${(n / 1024 / 1024).toFixed(1)}MB`;
  };

  const selectedRows = files.filter((f: any) => selected.has(f.id));

  return (
    <div className="space-y-4">
      <div className="flex gap-2 flex-wrap items-center">
        <label className="inline-flex">
          <Button asChild size="sm" variant="outline" disabled={uploading}>
            <span className="cursor-pointer">
              {uploading ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Upload className="h-4 w-4 mr-1" />}
              ফাইল আপলোড (একাধিক)
            </span>
          </Button>
          <input type="file" multiple className="hidden" onChange={(e) => { const list = Array.from(e.target.files || []); if (list.length) uploadFiles(list); e.target.value = ""; }} />
        </label>
        <Button size="sm" variant="outline" onClick={() => setDriveOpen(!driveOpen)}>
          <LinkIcon className="h-4 w-4 mr-1" /> Link
        </Button>
        {files.length > 0 && (
          <>
            <Button size="sm" variant="outline" className="text-primary" onClick={() => bulkShare(files)}>
              <Share2 className="h-4 w-4 mr-1" /> Share All ({files.length})
            </Button>
            <Button size="sm" variant="outline" onClick={() => bulkDownload(files)}>
              <Download className="h-4 w-4 mr-1" /> Download All
            </Button>
          </>
        )}
      </div>

      {selected.size > 0 && (
        <div className="flex items-center justify-between gap-2 bg-primary/10 border border-primary/30 rounded-lg p-2">
          <span className="text-xs font-semibold text-primary">{selected.size} টা সিলেক্টেড</span>
          <div className="flex gap-1.5">
            <Button size="sm" variant="default" onClick={() => bulkShare(selectedRows)}>
              <Share2 className="h-3.5 w-3.5 mr-1" /> Selected Share
            </Button>
            <Button size="sm" variant="outline" onClick={() => bulkDownload(selectedRows)}>
              <Download className="h-3.5 w-3.5 mr-1" /> Selected Download
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())}>Clear</Button>
          </div>
        </div>
      )}

      {driveOpen && (
        <div className="p-3 border rounded-lg space-y-2 bg-muted/30">
          <Input value={driveUrl} onChange={(e) => setDriveUrl(e.target.value)} placeholder="https://drive.google.com/..." />
          <div className="grid grid-cols-2 gap-2">
            <Input value={driveLabel} onChange={(e) => setDriveLabel(e.target.value)} placeholder="Label" />
            <Select value={driveType} onValueChange={setDriveType}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{FILE_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="flex gap-2 justify-end">
            <Button size="sm" variant="ghost" onClick={() => setDriveOpen(false)}>বাতিল</Button>
            <Button size="sm" onClick={addDriveLink}>যোগ</Button>
          </div>
        </div>
      )}

      {isLoading ? <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /> : files.length === 0 ? (
        <p className="text-sm text-muted-foreground">কোনো source file নেই।</p>
      ) : (
        <div className="space-y-2">
          {files.map((f: any) => (
            <div key={f.id} className="p-3 border rounded-lg flex items-center gap-3">
              <button onClick={() => toggleSel(f.id)} title="Select">
                {selected.has(f.id) ? <CheckSquare className="h-4 w-4 text-primary" /> : <Square className="h-4 w-4 text-muted-foreground" />}
              </button>
              <FileText className="h-5 w-5 text-muted-foreground" />
              <span className="px-2 py-0.5 text-[10px] bg-primary/10 text-primary font-mono rounded">{f.file_type}</span>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium truncate">{f.label}</div>
                <div className="text-[10px] text-muted-foreground flex gap-2">
                  <span className="uppercase">{f.storage_type}</span>
                  {f.file_size && <span>{fmtSize(f.file_size)}</span>}
                </div>
              </div>
              <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => handleDownload(f)} title="ডাউনলোড">
                <Download className="h-4 w-4" />
              </Button>
              <Button size="sm" variant="ghost" className="h-8 px-2 text-xs text-primary" onClick={() => handleShare(f)} title="Share">
                <Share2 className="h-3.5 w-3.5 mr-1" /> Share
              </Button>
              <Button size="icon" variant="ghost" className="text-destructive h-8 w-8" onClick={() => deleteRow(f)}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      )}
      <ShareComposer
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        items={shareItems}
        title="Source File Share"
      />
    </div>
  );
}
