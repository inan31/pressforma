import { useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useProductBySlug } from "@/hooks/useProducts";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Loader2, Download, ChevronRight, Edit, Package, ArrowLeft, FileText, ExternalLink, Youtube, Film } from "lucide-react";
import { toast } from "sonner";

const downloadFiles = async (urls: string[]) => {
  for (const url of urls) {
    try {
      const res = await fetch(url);
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = url.split("/").pop()?.split("?")[0] || "image";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(blobUrl);
      await new Promise((r) => setTimeout(r, 250));
    } catch (err) { console.error(err); }
  }
};

const ytId = (url: string) => {
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([\w-]{11})/);
  return m?.[1];
};

const useSigned = (bucket: string, path: string | undefined) =>
  useQuery({
    queryKey: ["signed", bucket, path],
    enabled: !!path,
    queryFn: async () => (await supabase.storage.from(bucket).createSignedUrl(path!, 3600)).data?.signedUrl || "",
    staleTime: 1000 * 60 * 50,
  });

const VendorImg = ({ path }: { path: string }) => {
  const { data: url } = useSigned("vendor-screenshots", path);
  return url ? <img src={url} className="w-full h-48 object-cover" alt="" /> : <div className="w-full h-48 bg-muted animate-pulse" />;
};

const VideoBlock = ({ v }: { v: any }) => {
  const isUpload = v.video_type === "mp4";
  const { data: signedUrl } = useSigned("product-videos", isUpload ? v.url : undefined);
  if (v.video_type === "youtube") {
    const id = ytId(v.url);
    return id ? <iframe className="w-full aspect-video rounded-lg" src={`https://www.youtube.com/embed/${id}`} allowFullScreen /> : <a href={v.url} className="text-primary underline text-sm">{v.url}</a>;
  }
  return signedUrl ? <video controls src={signedUrl} className="w-full aspect-video rounded-lg bg-black" /> : <div className="w-full aspect-video bg-muted animate-pulse rounded-lg" />;
};

const SourceFileRow = ({ f }: { f: any }) => {
  const { data: signedUrl } = useSigned("product-source-files", f.storage_type === "upload" ? f.url : undefined);
  const href = f.storage_type === "drive" ? f.url : signedUrl;
  return (
    <a href={href} target="_blank" rel="noreferrer" className="flex items-center gap-3 p-3 border rounded-lg hover:bg-muted/30 transition-colors">
      <FileText className="h-5 w-5 text-muted-foreground" />
      <span className="px-2 py-0.5 text-[10px] bg-primary/10 text-primary font-mono rounded">{f.file_type}</span>
      <div className="flex-1 min-w-0">
        <div className="text-sm font-medium truncate">{f.label || f.url}</div>
        <div className="text-[10px] text-muted-foreground uppercase">{f.storage_type}</div>
      </div>
      {f.storage_type === "drive" ? <ExternalLink className="h-4 w-4 text-muted-foreground" /> : <Download className="h-4 w-4 text-muted-foreground" />}
    </a>
  );
};

const ProductDetailPage = () => {
  const { productSlug } = useParams();
  const { isAdmin } = useAuth();
  const navigate = useNavigate();
  const { data: product, isLoading } = useProductBySlug(productSlug);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const pid = product?.id;

  const { data: videos = [] } = useQuery({
    queryKey: ["pd-videos", pid], enabled: !!pid,
    queryFn: async () => (await supabase.from("product_videos").select("*").eq("product_id", pid!).order("sort_order")).data || [],
  });
  const { data: files = [] } = useQuery({
    queryKey: ["pd-files", pid], enabled: !!pid,
    queryFn: async () => (await supabase.from("product_source_files").select("*").eq("product_id", pid!).order("sort_order")).data || [],
  });
  const { data: slabs = [] } = useQuery({
    queryKey: ["pd-slabs", pid], enabled: !!pid,
    queryFn: async () => (await supabase.from("product_pricing_slabs").select("*").eq("product_id", pid!).order("min_qty")).data || [],
  });
  const { data: quotes = [] } = useQuery({
    queryKey: ["pd-quotes", pid], enabled: !!pid,
    queryFn: async () => (await supabase.from("vendor_quotes").select("*").eq("product_id", pid!).order("created_at", { ascending: false })).data || [],
  });
  const { data: notes } = useQuery({
    queryKey: ["pd-notes", pid], enabled: !!pid,
    queryFn: async () => (await supabase.from("product_internal_notes").select("*").eq("product_id", pid!).maybeSingle()).data,
  });

  if (isLoading) return <div className="flex items-center justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  if (!product) return <div className="max-w-[1400px] mx-auto px-4 py-10 text-center text-muted-foreground">প্রোডাক্ট পাওয়া যায়নি</div>;

  const images = product.product_images || [];
  const toggleOne = (url: string) => setSelected((p) => { const n = new Set(p); n.has(url) ? n.delete(url) : n.add(url); return n; });
  const toggleAll = () => setSelected(selected.size === images.length ? new Set() : new Set(images.map((i) => i.image_url)));
  const handleDownload = async () => {
    if (selected.size === 0) return toast.error("কোনো ছবি সিলেক্ট নেই");
    toast.info(`${selected.size} টি ছবি ডাউনলোড হচ্ছে...`);
    await downloadFiles(Array.from(selected));
  };

  return (
    <div className="max-w-[1400px] mx-auto px-4 py-6 space-y-6">
      <nav className="text-xs text-muted-foreground flex items-center gap-1 flex-wrap">
        <Link to="/" className="hover:text-foreground">হোম</Link>
        <ChevronRight className="h-3 w-3" />
        {product.category?.parent && (<><Link to={`/category/${product.category.parent.slug}`} className="hover:text-foreground">{product.category.parent.name_bn}</Link><ChevronRight className="h-3 w-3" /></>)}
        {product.category && (<><Link to={`/category/${product.category.slug}`} className="hover:text-foreground">{product.category.name_bn}</Link><ChevronRight className="h-3 w-3" /></>)}
        <span className="text-foreground truncate">{product.name_bn}</span>
      </nav>

      <div className="flex items-start justify-between gap-4">
        <div>
          <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="mb-2 -ml-2"><ArrowLeft className="h-4 w-4 mr-1" /> ফিরে যান</Button>
          <h1 className="text-2xl font-bold text-foreground">{product.name_bn}</h1>
          <p className="text-sm text-muted-foreground">{product.name}</p>
          {product.sku && <p className="text-xs text-muted-foreground mt-1">SKU: {product.sku}</p>}
        </div>
        {isAdmin && <Button onClick={() => navigate(`/admin/products/${product.id}/edit`)}><Edit className="h-4 w-4 mr-2" /> এডিট</Button>}
      </div>

      {/* Images */}
      <section className="bg-card border border-border rounded-xl p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold">ছবি ({images.length})</h2>
          {images.length > 0 && (
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <Checkbox checked={selected.size === images.length && images.length > 0} onCheckedChange={toggleAll} />
                সব সিলেক্ট ({selected.size}/{images.length})
              </label>
              <Button size="sm" onClick={handleDownload} disabled={selected.size === 0}><Download className="h-4 w-4 mr-1" /> ডাউনলোড</Button>
            </div>
          )}
        </div>
        {images.length === 0 ? (
          <div className="py-10 text-center text-muted-foreground text-sm"><Package className="h-10 w-10 mx-auto mb-2 opacity-50" />কোনো ছবি নেই</div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {images.map((img) => {
              const sel = selected.has(img.image_url);
              return (
                <div key={img.id} className={`relative group border-2 rounded-lg overflow-hidden bg-muted/30 ${sel ? "border-primary" : "border-transparent"}`}>
                  <img src={img.image_url} alt={img.alt_text || ""} className="w-full aspect-square object-contain" loading="lazy" />
                  <div className="absolute top-2 left-2"><Checkbox checked={sel} onCheckedChange={() => toggleOne(img.image_url)} className="bg-white/90" /></div>
                  <button onClick={() => downloadFiles([img.image_url])} className="absolute bottom-2 right-2 bg-background/90 hover:bg-background p-1.5 rounded-md shadow-sm opacity-0 group-hover:opacity-100 transition-opacity"><Download className="h-3.5 w-3.5" /></button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Pricing */}
      {(product.my_price_min || product.price_text || slabs.length > 0) && (
        <section className="bg-card border border-border rounded-xl p-4 space-y-3">
          <h2 className="font-semibold">নিজস্ব মূল্য</h2>
          {product.my_price_min && (
            <div className="text-lg font-bold text-primary">
              ৳{product.my_price_min}
              {product.my_price_max && product.my_price_max !== product.my_price_min && ` - ৳${product.my_price_max}`}
              {product.my_price_unit && <span className="text-sm text-muted-foreground ml-2">/ {product.my_price_unit}</span>}
            </div>
          )}
          {product.price_text && !product.my_price_min && <div className="text-lg font-bold text-primary">{product.price_text}</div>}
          {slabs.length > 0 && (
            <div className="border rounded-lg overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-muted/40 text-xs"><tr><th className="p-2 text-left">Quantity</th><th className="p-2 text-left">Price</th></tr></thead>
                <tbody className="divide-y">
                  {slabs.map((s: any) => (
                    <tr key={s.id}>
                      <td className="p-2">{s.min_qty}{s.max_qty ? ` - ${s.max_qty}` : "+"}</td>
                      <td className="p-2 font-semibold">৳{s.price}{s.unit && <span className="text-xs text-muted-foreground"> / {s.unit}</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Videos */}
      {videos.length > 0 && (
        <section className="bg-card border border-border rounded-xl p-4 space-y-3">
          <h2 className="font-semibold flex items-center gap-2"><Film className="h-4 w-4" /> ভিডিও ({videos.length})</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {videos.map((v: any) => (
              <div key={v.id} className="space-y-1">
                <VideoBlock v={v} />
                {v.caption && <p className="text-xs text-muted-foreground">{v.caption}</p>}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Source Files */}
      {files.length > 0 && (
        <section className="bg-card border border-border rounded-xl p-4 space-y-3">
          <h2 className="font-semibold">Source Files ({files.length})</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">{files.map((f: any) => <SourceFileRow key={f.id} f={f} />)}</div>
        </section>
      )}

      {/* Vendor Quotes */}
      {quotes.length > 0 && (
        <section className="bg-card border border-border rounded-xl p-4 space-y-3">
          <h2 className="font-semibold">Vendor Pricing Log ({quotes.length})</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {quotes.map((q: any) => (
              <div key={q.id} className="border rounded-lg overflow-hidden bg-muted/10">
                <VendorImg path={q.screenshot_url} />
                <div className="p-2">
                  {q.caption && <p className="text-xs whitespace-pre-wrap">{q.caption}</p>}
                  <p className="text-[10px] text-muted-foreground mt-1">{new Date(q.created_at).toLocaleString("bn-BD")}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Specifications */}
      {product.product_specifications && product.product_specifications.length > 0 && (
        <section className="bg-card border border-border rounded-xl p-4">
          <h2 className="font-semibold mb-3">স্পেসিফিকেশন</h2>
          <div className="divide-y divide-border">
            {product.product_specifications.map((s) => (
              <div key={s.id} className="grid grid-cols-3 py-2 text-sm">
                <div className="text-muted-foreground">{s.spec_name_bn || s.spec_name}</div>
                <div className="col-span-2 text-foreground">{s.spec_value_bn || s.spec_value}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Notes */}
      {notes?.content && (
        <section className="bg-amber-50/40 dark:bg-amber-950/20 border border-amber-500/30 rounded-xl p-4">
          <h2 className="font-semibold mb-2">অভ্যন্তরীণ নোট</h2>
          <p className="text-sm whitespace-pre-wrap text-foreground">{notes.content}</p>
          <p className="text-[10px] text-muted-foreground mt-2">সর্বশেষ: {new Date(notes.updated_at).toLocaleString("bn-BD")}</p>
        </section>
      )}
    </div>
  );
};

export default ProductDetailPage;
