import { useState, useEffect } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Save, Loader2, Plus, Trash2, Star, Download } from "lucide-react";
import { toast } from "sonner";
import { downloadFromUrl } from "@/utils/downloadFile";
import { compressImage, formatBytes } from "@/utils/imageCompression";
import ImageUploader from "@/components/admin/ImageUploader";
import VideoManager from "@/components/admin/managers/VideoManager";
import SourceFileManager from "@/components/admin/managers/SourceFileManager";
import VendorQuoteManager from "@/components/admin/managers/VendorQuoteManager";
import SpecManager from "@/components/admin/managers/SpecManager";
import NotesManager from "@/components/admin/managers/NotesManager";
import MediaAttachmentsPanel from "@/components/admin/managers/MediaAttachmentsPanel";
import VoiceManager from "@/components/admin/managers/VoiceManager";
import { parsePrices, type PriceEntry } from "@/utils/priceUtils";


function slugify(text: string) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

type ImageItem = { id?: string; image_url: string; caption: string; alt_text: string; is_primary: boolean; sort_order: number };

export default function ProductEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const isEditing = !!id;

  const [form, setForm] = useState({
    name: "",
    name_bn: "",
    slug: "",
    category_id: "",
    sku: "",
    is_active: true,
    is_featured: false,
    sort_order: 0,
  });

  const [prices, setPrices] = useState<PriceEntry[]>([{ price: "", details: "" }]);

  const [slugManual, setSlugManual] = useState(false);
  const [images, setImages] = useState<ImageItem[]>([]);
  const [saving, setSaving] = useState(false);

  const { data: categories } = useQuery({
    queryKey: ["admin-categories"],
    queryFn: async () => {
      const { data } = await supabase
        .from("product_categories")
        .select("id, name, name_bn, parent_category_id")
        .order("sort_order");
      return data || [];
    },
  });

  const { data: existing, isLoading } = useQuery({
    queryKey: ["admin-product", id],
    enabled: isEditing,
    queryFn: async () => {
      const { data } = await supabase.from("products").select("*").eq("id", id!).single();
      return data;
    },
  });

  const { data: existingImages } = useQuery({
    queryKey: ["admin-product-images", id],
    enabled: isEditing,
    queryFn: async () => {
      const { data } = await supabase.from("product_images").select("*").eq("product_id", id!).order("sort_order");
      return data || [];
    },
  });

  useEffect(() => {
    if (existing) {
      setForm({
        name: existing.name || "",
        name_bn: existing.name_bn || "",
        slug: existing.slug || "",
        category_id: existing.category_id || "",
        sku: existing.sku || "",
        is_active: existing.is_active ?? true,
        is_featured: existing.is_featured ?? false,
        sort_order: existing.sort_order ?? 0,
      });
      const parsed = parsePrices(existing.price_text);
      setPrices(parsed.length ? parsed : [{ price: "", details: "" }]);

      // Default to AUTO slug so old composite slugs get cleaned on next save.
      setSlugManual(false);
    }
  }, [existing]);

  useEffect(() => {
    if (existingImages) {
      setImages(
        existingImages.map((i: any) => ({
          id: i.id,
          image_url: i.image_url,
          caption: i.caption || "",
          alt_text: i.alt_text || "",
          is_primary: i.is_primary ?? false,
          sort_order: i.sort_order ?? 0,
        }))
      );
    }
  }, [existingImages]);

  useEffect(() => {
    if (!isEditing && searchParams.get("category")) {
      setForm((f) => ({ ...f, category_id: searchParams.get("category")! }));
    }
  }, [isEditing, searchParams]);

  const update = (field: keyof typeof form, value: any) => {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      if (field === "name" && !slugManual) next.slug = slugify(value);
      return next;
    });
  };

  const handleSave = async () => {
    if (!form.name || !form.name_bn) {
      toast.error("ইংরেজি ও বাংলা নাম দিন");
      return;
    }
    setSaving(true);
    try {
      const cleanedPrices = prices
        .map((p) => ({ price: (p.price || "").trim(), details: (p.details || "").trim() }))
        .filter((p) => p.price || p.details);
      const priceText = cleanedPrices.length === 0
        ? null
        : cleanedPrices.length === 1 && !cleanedPrices[0].details
          ? cleanedPrices[0].price
          : JSON.stringify(cleanedPrices);

      // Force clean URL slug from name unless admin explicitly toggled manual.
      const cleanSlug = slugManual && form.slug.trim()
        ? slugify(form.slug.trim())
        : slugify(form.name);

      const productData = {
        name: form.name,
        name_bn: form.name_bn,
        slug: cleanSlug || slugify(form.name),
        category_id: form.category_id || null,
        sku: form.sku || null,
        is_active: form.is_active,
        is_featured: form.is_featured,
        sort_order: form.sort_order,
        price_text: priceText,
      };


      let productId = id;
      if (isEditing) {
        const { error } = await supabase.from("products").update(productData).eq("id", id!);
        if (error) throw error;
      } else {
        const { data, error } = await supabase.from("products").insert(productData).select("id").single();
        if (error) throw error;
        productId = data.id;
      }

      // Preserve image IDs so media attachments stay linked.
      // Keep rows that either have a URL OR already exist in DB (so attachments
      // added before uploading the actual image aren't lost).
      const validImages = images.filter((img) => img.image_url || img.id);
      const keepIds = new Set(validImages.filter((i) => i.id).map((i) => i.id!));
      if (isEditing) {
        const { data: dbImgs } = await supabase.from("product_images").select("id").eq("product_id", productId!);
        const toDelete = (dbImgs || []).map((d: any) => d.id).filter((dbId: string) => !keepIds.has(dbId));
        if (toDelete.length > 0) {
          await supabase.from("product_images").delete().in("id", toDelete);
        }
      }
      for (let idx = 0; idx < validImages.length; idx++) {
        const img = validImages[idx];
        const payload = {
          product_id: productId!,
          image_url: img.image_url,
          caption: img.caption || null,
          alt_text: img.alt_text || null,
          is_primary: img.is_primary,
          sort_order: idx,
        };
        if (img.id) {
          await supabase.from("product_images").update(payload).eq("id", img.id);
        } else {
          const { data: inserted } = await supabase.from("product_images").insert(payload).select("id").single();
          if (inserted) img.id = inserted.id;
        }
      }
      setImages([...images]);

      // Invalidate BOTH admin and public-facing caches so leaving and re-entering
      // shows fresh data without a hard refresh.
      queryClient.invalidateQueries({ queryKey: ["admin-products"] });
      queryClient.invalidateQueries({ queryKey: ["admin-product", id] });
      queryClient.invalidateQueries({ queryKey: ["admin-product-images", productId] });
      queryClient.invalidateQueries({ queryKey: ["admin-all-products-for-tree"] });
      queryClient.invalidateQueries({ queryKey: ["product"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["pd-videos"] });
      queryClient.invalidateQueries({ queryKey: ["pd-files"] });
      queryClient.invalidateQueries({ queryKey: ["pd-vendors"] });
      queryClient.invalidateQueries({ queryKey: ["pd-notes"] });
      toast.success(isEditing ? "প্রোডাক্ট আপডেট হয়েছে" : "নতুন প্রোডাক্ট তৈরি হয়েছে");
      navigate(`/product/${productData.slug}`);
    } catch (err: any) {
      toast.error(err.message || "সেভ ব্যর্থ হয়েছে");
    } finally {
      setSaving(false);
    }
  };

  const parentCats = categories?.filter((c) => !c.parent_category_id) || [];
  const getSubCats = (pid: string) => categories?.filter((c) => c.parent_category_id === pid) || [];

  if (isEditing && isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => (window.history.length > 1 ? navigate(-1) : navigate("/admin/categories"))}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-2xl font-bold text-foreground">
            {isEditing ? "প্রোডাক্ট এডিট" : "নতুন প্রোডাক্ট"}
          </h1>
        </div>
        <Button onClick={handleSave} disabled={saving}>
          {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
          সেভ করুন
        </Button>
      </div>

      <Tabs defaultValue="general" className="space-y-4">
        <TabsList className="flex-wrap h-auto">
          <TabsTrigger value="general">মূল তথ্য</TabsTrigger>
          <TabsTrigger value="pricing">মূল্য</TabsTrigger>
          
          <TabsTrigger value="images">ইমেজ ({images.length})</TabsTrigger>
          <TabsTrigger value="videos" disabled={!id}>ভিডিও</TabsTrigger>
          <TabsTrigger value="voices" disabled={!id}>🎙 ভয়েস</TabsTrigger>
          <TabsTrigger value="files" disabled={!id}>Source Files</TabsTrigger>
          <TabsTrigger value="vendors" disabled={!id}>Vendor Quotes</TabsTrigger>
          <TabsTrigger value="specs" disabled={!id}>Specs</TabsTrigger>
          <TabsTrigger value="notes" disabled={!id}>নোট</TabsTrigger>
        </TabsList>

        <TabsContent value="general">
          <Card>
            <CardHeader><CardTitle>মূল তথ্য</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>নাম (ইংরেজি) *</Label>
                  <Input value={form.name} onChange={(e) => update("name", e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>নাম (বাংলা) *</Label>
                  <Input value={form.name_bn} onChange={(e) => update("name_bn", e.target.value)} />
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>Slug (URL)</Label>
                  <label className="flex items-center gap-2 text-xs text-muted-foreground">
                    <input type="checkbox" checked={slugManual} onChange={(e) => setSlugManual(e.target.checked)} />
                    ম্যানুয়াল
                  </label>
                </div>
                <Input value={form.slug} onChange={(e) => update("slug", e.target.value)} disabled={!slugManual} />
              </div>
              <div className="space-y-2">
                <Label>ক্যাটাগরি</Label>
                <Select value={form.category_id} onValueChange={(v) => update("category_id", v)}>
                  <SelectTrigger><SelectValue placeholder="ক্যাটাগরি সিলেক্ট করুন" /></SelectTrigger>
                  <SelectContent>
                    {parentCats.map((parent) => [
                      <SelectItem key={parent.id} value={parent.id} className="font-semibold">
                        {parent.name_bn}
                      </SelectItem>,
                      ...getSubCats(parent.id).map((sub) => (
                        <SelectItem key={sub.id} value={sub.id} className="pl-6">
                          ↳ {sub.name_bn}
                        </SelectItem>
                      )),
                    ])}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>SKU</Label>
                  <Input value={form.sku} onChange={(e) => update("sku", e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Sort Order</Label>
                  <Input type="number" value={form.sort_order} onChange={(e) => update("sort_order", parseInt(e.target.value) || 0)} />
                </div>
              </div>
              <div className="flex gap-6">
                <div className="flex items-center gap-2">
                  <Switch checked={form.is_active} onCheckedChange={(v) => update("is_active", v)} />
                  <Label>Active</Label>
                </div>
                <div className="flex items-center gap-2">
                  <Switch checked={form.is_featured} onCheckedChange={(v) => update("is_featured", v)} />
                  <Label>Featured</Label>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="pricing">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between flex-wrap gap-2">
                <CardTitle>নিজস্ব মূল্য (Sun Printing)</CardTitle>
                <Button size="sm" onClick={() => setPrices((p) => [...p, { price: "", details: "" }])}>
                  <Plus className="h-4 w-4 mr-1" /> এড করুন
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {prices.length === 0 && (
                <p className="text-sm text-muted-foreground">কোনো price নেই।</p>
              )}
              {prices.map((p, idx) => (
                <div key={idx} className="grid grid-cols-[1fr_1.5fr_auto] gap-2 items-start p-3 border rounded-lg">
                  <div className="space-y-1">
                    <Label className="text-xs">Price</Label>
                    <Input
                      value={p.price}
                      onChange={(e) => setPrices((arr) => arr.map((it, i) => i === idx ? { ...it, price: e.target.value } : it))}
                      placeholder="৳৫০০ / piece"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Details</Label>
                    <Input
                      value={p.details}
                      onChange={(e) => setPrices((arr) => arr.map((it, i) => i === idx ? { ...it, details: e.target.value } : it))}
                      placeholder="Tetron কাপড়ের জন্য (optional)"
                    />
                  </div>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-9 w-9 text-destructive mt-6"
                    onClick={() => setPrices((arr) => arr.filter((_, i) => i !== idx))}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>


        <TabsContent value="images">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between flex-wrap gap-2">
                <CardTitle>ইমেজ</CardTitle>
                <div className="flex gap-2">
                  <label className="inline-flex">
                    <Button asChild size="sm" variant="outline">
                      <span className="cursor-pointer">
                        <Plus className="h-4 w-4 mr-1" /> একাধিক আপলোড
                      </span>
                    </Button>
                    <input
                      type="file"
                      multiple
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const list = Array.from(e.target.files || []);
                        if (!list.length) return;
                        const startLen = images.length;
                        const newImgs: ImageItem[] = [];
                        let savedBytes = 0;
                        for (const original of list) {
                          const file = await compressImage(original, { maxDimension: 1600, targetBytes: 180 * 1024 });
                          savedBytes += Math.max(0, original.size - file.size);
                          const ext = file.name.split(".").pop() || "jpg";
                          const path = `products/${Date.now()}-${Math.random().toString(36).slice(2,7)}.${ext}`;
                          const { error } = await supabase.storage.from("product-images").upload(path, file, { contentType: file.type });
                          if (error) { toast.error(error.message); continue; }
                          const { data } = supabase.storage.from("product-images").getPublicUrl(path);
                          const isPrimary = startLen === 0 && newImgs.length === 0;
                          const sortOrder = startLen + newImgs.length;
                          let newId: string | undefined;
                          if (id) {
                            const { data: inserted } = await supabase.from("product_images").insert({
                              product_id: id, image_url: data.publicUrl, is_primary: isPrimary, sort_order: sortOrder,
                            }).select("id").single();
                            newId = inserted?.id;
                          }
                          newImgs.push({ id: newId, image_url: data.publicUrl, caption: "", alt_text: "", is_primary: isPrimary, sort_order: sortOrder });
                        }
                        if (newImgs.length) {
                          setImages((prev) => [...prev, ...newImgs]);
                          const savedTxt = savedBytes > 50 * 1024 ? ` (সেভ ${formatBytes(savedBytes)})` : "";
                          toast.success(`${newImgs.length} টি ইমেজ যোগ হয়েছে${savedTxt}`);
                        }
                        e.target.value = "";
                      }}
                    />
                  </label>
                  <Button
                    size="sm"
                    onClick={async () => {
                      const isPrimary = images.length === 0;
                      const sortOrder = images.length;
                      let newId: string | undefined;
                      if (id) {
                        const { data: inserted, error } = await supabase.from("product_images").insert({
                          product_id: id, image_url: "", is_primary: isPrimary, sort_order: sortOrder,
                        }).select("id").single();
                        if (error) { toast.error(error.message); return; }
                        newId = inserted?.id;
                      }
                      setImages((prev) => [...prev, { id: newId, image_url: "", caption: "", alt_text: "", is_primary: isPrimary, sort_order: sortOrder }]);
                    }}
                  >
                    <Plus className="h-4 w-4 mr-1" /> একটা যোগ
                  </Button>
                </div>
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              {images.length === 0 && <p className="text-muted-foreground text-sm">কোনো ইমেজ নেই।</p>}
              {images.map((img, idx) => (
                <div key={idx} className="p-3 border rounded-lg space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-muted-foreground">ইমেজ {idx + 1}</span>
                    <div className="flex gap-1">
                      {img.image_url && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => downloadFromUrl(img.image_url, `image-${idx + 1}.jpg`)}
                          title="ডাউনলোড"
                        >
                          <Download className="h-4 w-4" />
                        </Button>
                      )}
                      <Button
                        variant={img.is_primary ? "default" : "ghost"}
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => setImages((prev) => prev.map((im, i) => ({ ...im, is_primary: i === idx })))}
                        title="Primary"
                      >
                        <Star className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive"
                        onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>

                  </div>
                  <ImageUploader
                    value={img.image_url}
                    onChange={(url) => {
                      const next = [...images];
                      next[idx].image_url = url;
                      setImages(next);
                    }}
                    bucket="product-images"
                    folder="products"
                  />
                  <Textarea
                    value={img.caption}
                    onChange={(e) => {
                      const next = [...images];
                      next[idx].caption = e.target.value;
                      setImages(next);
                    }}
                    placeholder="Description / ক্যাপশন (ছবির নিচে দেখাবে)"
                    rows={2}
                    className="text-sm"
                  />
                  <MediaAttachmentsPanel mediaType="image" mediaId={img.id} productId={id} />
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        
        <TabsContent value="videos"><Card><CardHeader><CardTitle>ভিডিও</CardTitle></CardHeader><CardContent><VideoManager productId={id} /></CardContent></Card></TabsContent>
        <TabsContent value="voices"><Card><CardHeader><CardTitle>🎙 ভয়েস (Voice Notes)</CardTitle></CardHeader><CardContent><VoiceManager productId={id} /></CardContent></Card></TabsContent>
        <TabsContent value="files"><Card><CardHeader><CardTitle>Source Files (PSD/AI/PDF/Drive)</CardTitle></CardHeader><CardContent><SourceFileManager productId={id} /></CardContent></Card></TabsContent>
        <TabsContent value="vendors"><Card><CardHeader><CardTitle>Vendor Pricing Log</CardTitle></CardHeader><CardContent><VendorQuoteManager productId={id} /></CardContent></Card></TabsContent>
        <TabsContent value="specs"><Card><CardHeader><CardTitle>Specifications</CardTitle></CardHeader><CardContent><SpecManager productId={id} /></CardContent></Card></TabsContent>
        <TabsContent value="notes"><Card><CardHeader><CardTitle>অভ্যন্তরীণ নোট</CardTitle></CardHeader><CardContent><NotesManager productId={id} /></CardContent></Card></TabsContent>
      </Tabs>
    </div>
  );
}
