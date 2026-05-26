import { useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useProductBySlug } from "@/hooks/useProducts";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Loader2, Download, ChevronRight, Edit, Package, ArrowLeft } from "lucide-react";
import { toast } from "sonner";

const downloadFiles = async (urls: string[]) => {
  for (const url of urls) {
    try {
      const res = await fetch(url);
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = url.split("/").pop() || "image";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(blobUrl);
      await new Promise((r) => setTimeout(r, 250));
    } catch (err) {
      console.error("Download failed", url, err);
    }
  }
};

const ProductDetailPage = () => {
  const { productSlug } = useParams();
  const { isAdmin } = useAuth();
  const navigate = useNavigate();
  const { data: product, isLoading } = useProductBySlug(productSlug);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-[1400px] mx-auto px-4 py-10 text-center text-muted-foreground">
        প্রোডাক্ট পাওয়া যায়নি
      </div>
    );
  }

  const images = product.product_images || [];
  const toggleOne = (url: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(url)) next.delete(url);
      else next.add(url);
      return next;
    });

  const toggleAll = () => {
    if (selected.size === images.length) setSelected(new Set());
    else setSelected(new Set(images.map((i) => i.image_url)));
  };

  const handleDownloadSelected = async () => {
    if (selected.size === 0) {
      toast.error("কোনো ছবি সিলেক্ট করা নেই");
      return;
    }
    toast.info(`${selected.size} টি ছবি ডাউনলোড হচ্ছে...`);
    await downloadFiles(Array.from(selected));
  };

  return (
    <div className="max-w-[1400px] mx-auto px-4 py-6 space-y-6">
      {/* Breadcrumb */}
      <nav className="text-xs text-muted-foreground flex items-center gap-1">
        <Link to="/" className="hover:text-foreground">হোম</Link>
        <ChevronRight className="h-3 w-3" />
        {product.category?.parent && (
          <>
            <Link to={`/category/${product.category.parent.slug}`} className="hover:text-foreground">
              {product.category.parent.name_bn}
            </Link>
            <ChevronRight className="h-3 w-3" />
          </>
        )}
        {product.category && (
          <>
            <Link to={`/category/${product.category.slug}`} className="hover:text-foreground">
              {product.category.name_bn}
            </Link>
            <ChevronRight className="h-3 w-3" />
          </>
        )}
        <span className="text-foreground truncate">{product.name_bn}</span>
      </nav>

      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="mb-2 -ml-2">
            <ArrowLeft className="h-4 w-4 mr-1" /> ফিরে যান
          </Button>
          <h1 className="text-2xl font-bold text-foreground">{product.name_bn}</h1>
          <p className="text-sm text-muted-foreground">{product.name}</p>
          {product.sku && <p className="text-xs text-muted-foreground mt-1">SKU: {product.sku}</p>}
        </div>
        {isAdmin && (
          <Button onClick={() => navigate(`/admin/products/${product.id}/edit`)}>
            <Edit className="h-4 w-4 mr-2" /> এডিট
          </Button>
        )}
      </div>

      {/* Images */}
      <section className="bg-card border border-border rounded-xl p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-foreground">ছবি ({images.length})</h2>
          {images.length > 0 && (
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <Checkbox checked={selected.size === images.length && images.length > 0} onCheckedChange={toggleAll} />
                সব সিলেক্ট ({selected.size}/{images.length})
              </label>
              <Button size="sm" onClick={handleDownloadSelected} disabled={selected.size === 0}>
                <Download className="h-4 w-4 mr-1" /> ডাউনলোড
              </Button>
            </div>
          )}
        </div>
        {images.length === 0 ? (
          <div className="py-10 text-center text-muted-foreground text-sm">
            <Package className="h-10 w-10 mx-auto mb-2 opacity-50" />
            কোনো ছবি নেই
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {images.map((img) => {
              const isSelected = selected.has(img.image_url);
              return (
                <div
                  key={img.id}
                  className={`relative group border-2 rounded-lg overflow-hidden bg-muted/30 ${
                    isSelected ? "border-primary" : "border-transparent"
                  }`}
                >
                  <img src={img.image_url} alt={img.alt_text || ""} className="w-full aspect-square object-contain" loading="lazy" />
                  <div className="absolute top-2 left-2">
                    <Checkbox checked={isSelected} onCheckedChange={() => toggleOne(img.image_url)} className="bg-white/90" />
                  </div>
                  <button
                    onClick={() => downloadFiles([img.image_url])}
                    className="absolute bottom-2 right-2 bg-background/90 hover:bg-background p-1.5 rounded-md shadow-sm opacity-0 group-hover:opacity-100 transition-opacity"
                    title="ডাউনলোড"
                  >
                    <Download className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* My Pricing */}
      {(product.my_price_min || product.price_text) && (
        <section className="bg-card border border-border rounded-xl p-4">
          <h2 className="font-semibold text-foreground mb-2">নিজস্ব মূল্য (Sun Printing)</h2>
          {product.my_price_min ? (
            <div className="text-lg font-bold text-primary">
              ৳{product.my_price_min}
              {product.my_price_max && product.my_price_max !== product.my_price_min && ` - ৳${product.my_price_max}`}
              {product.my_price_unit && <span className="text-sm text-muted-foreground ml-2">/ {product.my_price_unit}</span>}
            </div>
          ) : (
            <div className="text-lg font-bold text-primary">{product.price_text}</div>
          )}
        </section>
      )}

      {/* Specifications */}
      {product.product_specifications && product.product_specifications.length > 0 && (
        <section className="bg-card border border-border rounded-xl p-4">
          <h2 className="font-semibold text-foreground mb-3">স্পেসিফিকেশন</h2>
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

      {/* Placeholder note for upcoming features */}
      <div className="bg-muted/40 border border-dashed border-border rounded-xl p-4 text-xs text-muted-foreground">
        <strong className="text-foreground">আসছে:</strong> ভিডিও, source files (AI/PSD/EPS), vendor pricing log, quantity slabs, internal notes — Admin থেকে যোগ করার UI পরবর্তী phase-এ।
      </div>
    </div>
  );
};

export default ProductDetailPage;
