import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import {
  Plus, Pencil, Trash2, ArrowUp, ArrowDown, X, Save, Search, Image as ImageIcon,
} from "lucide-react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader,
  AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Popover, PopoverContent, PopoverTrigger,
} from "@/components/ui/popover";
import { getIconByName, getAvailableIconNames } from "@/utils/iconMapping";
import { ScrollArea } from "@/components/ui/scroll-area";
import ImageUploader from "@/components/admin/ImageUploader";

interface PromoBanner {
  id: string;
  title: string;
  subtitle: string | null;
  icon_name: string | null;
  gradient: string | null;
  link: string | null;
  is_active: boolean | null;
  sort_order: number | null;
  created_at: string | null;
  image_url: string | null;
  mobile_image_url: string | null;
}

const QUERY_KEY = "admin-promo-banners";

const IconSelector = ({
  value,
  onChange,
}: {
  value: string;
  onChange: (name: string) => void;
}) => {
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const allIcons = getAvailableIconNames();
  const filtered = search
    ? allIcons.filter((n) => n.toLowerCase().includes(search.toLowerCase()))
    : allIcons;
  const SelectedIcon = getIconByName(value);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" className="w-full justify-start gap-2">
          <SelectedIcon className="h-4 w-4" />
          <span className="truncate">{value}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-72 p-2" align="start">
        <div className="relative mb-2">
          <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="আইকন সার্চ করুন..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8 h-9"
          />
        </div>
        <ScrollArea className="h-52">
          <div className="grid grid-cols-6 gap-1">
            {filtered.map((name) => {
              const Icon = getIconByName(name);
              return (
                <button
                  key={name}
                  onClick={() => { onChange(name); setOpen(false); setSearch(""); }}
                  className={`p-2 rounded-md hover:bg-muted transition-colors ${
                    name === value ? "bg-primary/10 ring-1 ring-primary" : ""
                  }`}
                  title={name}
                >
                  <Icon className="h-4 w-4 mx-auto" />
                </button>
              );
            })}
          </div>
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
};

type BannerType = "text" | "image";

const PromoBannersAdmin = () => {
  const queryClient = useQueryClient();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [bannerType, setBannerType] = useState<BannerType>("text");
  const [formData, setFormData] = useState({
    title: "", subtitle: "", icon_name: "Briefcase", gradient: "", link: "",
    image_url: "", mobile_image_url: "",
  });

  const { data: items = [], isLoading } = useQuery({
    queryKey: [QUERY_KEY],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("promo_banners")
        .select("*")
        .order("sort_order", { ascending: true });
      if (error) throw error;
      return data as PromoBanner[];
    },
  });

  const resetForm = () => {
    setFormData({ title: "", subtitle: "", icon_name: "Briefcase", gradient: "", link: "", image_url: "", mobile_image_url: "" });
    setBannerType("text");
    setShowForm(false);
  };

  const addMutation = useMutation({
    mutationFn: async (item: typeof formData & { type: BannerType }) => {
      const maxOrder = items.length > 0 ? Math.max(...items.map((i) => i.sort_order ?? 0)) : 0;
      const { error } = await supabase.from("promo_banners").insert({
        title: item.title,
        subtitle: item.subtitle || null,
        icon_name: item.type === "text" ? item.icon_name : null,
        gradient: item.type === "text" ? (item.gradient || null) : null,
        link: item.link || null,
        sort_order: maxOrder + 1,
        image_url: item.type === "image" ? (item.image_url || null) : null,
        mobile_image_url: item.type === "image" ? (item.mobile_image_url || null) : null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEY] });
      resetForm();
      toast.success("ব্যানার যোগ করা হয়েছে");
    },
    onError: () => toast.error("ব্যানার যোগ করতে সমস্যা হয়েছে"),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, ...data }: { id: string } & Partial<PromoBanner>) => {
      const { error } = await supabase.from("promo_banners").update(data).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEY] });
      setEditingId(null);
      toast.success("ব্যানার আপডেট হয়েছে");
    },
    onError: () => toast.error("আপডেট করতে সমস্যা হয়েছে"),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("promo_banners").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEY] });
      toast.success("ব্যানার ডিলিট হয়েছে");
    },
    onError: () => toast.error("ডিলিট করতে সমস্যা হয়েছে"),
  });

  const handleSwap = async (index: number, direction: "up" | "down") => {
    const { data: freshData } = await supabase
      .from("promo_banners").select("id, sort_order").order("sort_order", { ascending: true });
    if (!freshData) return;
    const currentItem = items[index];
    const freshIndex = freshData.findIndex(i => i.id === currentItem.id);
    const targetIndex = direction === "up" ? freshIndex - 1 : freshIndex + 1;
    if (targetIndex < 0 || targetIndex >= freshData.length) return;
    const current = freshData[freshIndex];
    const target = freshData[targetIndex];
    let sortA = current.sort_order ?? 0;
    let sortB = target.sort_order ?? 0;
    if (sortA === sortB) {
      sortB = direction === 'up' ? sortA - 1 : sortA + 1;
    }
    await Promise.all([
      supabase.from("promo_banners").update({ sort_order: sortB }).eq("id", current.id),
      supabase.from("promo_banners").update({ sort_order: sortA }).eq("id", target.id)
    ]);
    queryClient.invalidateQueries({ queryKey: [QUERY_KEY] });
  };

  if (isLoading) return <div className="p-6 text-muted-foreground">লোড হচ্ছে...</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">প্রোমো ব্যানার ম্যানেজমেন্ট</h1>
          <p className="text-muted-foreground text-sm">হোমপেজের প্রোমো ব্যানার ক্যারোসেল ম্যানেজ করুন</p>
        </div>
        <Button onClick={() => setShowForm(!showForm)} variant={showForm ? "outline" : "default"}>
          {showForm ? <><X className="h-4 w-4 mr-2" /> বাতিল</> : <><Plus className="h-4 w-4 mr-2" /> নতুন ব্যানার</>}
        </Button>
      </div>

      {showForm && (
        <div className="bg-card border border-border rounded-lg p-4 space-y-4">
          <h3 className="font-semibold text-foreground">নতুন ব্যানার যোগ করুন</h3>

          {/* Banner Type Selector */}
          <div className="flex gap-2">
            <Button
              variant={bannerType === "text" ? "default" : "outline"}
              size="sm"
              onClick={() => setBannerType("text")}
            >
              টেক্সট ব্যানার
            </Button>
            <Button
              variant={bannerType === "image" ? "default" : "outline"}
              size="sm"
              onClick={() => setBannerType("image")}
            >
              <ImageIcon className="h-4 w-4 mr-1" /> ইমেজ ব্যানার
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>টাইটেল *</Label>
              <Input value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} placeholder="ব্যানার টাইটেল..." />
            </div>
            <div className="space-y-2">
              <Label>লিংক</Label>
              <Input value={formData.link} onChange={(e) => setFormData({ ...formData, link: e.target.value })} placeholder="/printing-products-service-bd" />
            </div>

            {bannerType === "text" ? (
              <>
                <div className="space-y-2">
                  <Label>সাবটাইটেল</Label>
                  <Input value={formData.subtitle} onChange={(e) => setFormData({ ...formData, subtitle: e.target.value })} placeholder="সাবটাইটেল..." />
                </div>
                <div className="space-y-2">
                  <Label>আইকন</Label>
                  <IconSelector value={formData.icon_name} onChange={(name) => setFormData({ ...formData, icon_name: name })} />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label>গ্র্যাডিয়েন্ট CSS</Label>
                  <Input value={formData.gradient} onChange={(e) => setFormData({ ...formData, gradient: e.target.value })} placeholder="linear-gradient(135deg, hsl(270 60% 30%) 0%, hsl(280 70% 45%) 100%)" />
                  {formData.gradient && (
                    <div className="h-10 rounded-lg" style={{ background: formData.gradient }} />
                  )}
                </div>
              </>
            ) : (
              <>
                <div className="space-y-2 md:col-span-2">
                  <Label>ডেস্কটপ ব্যানার ইমেজ * (1400×400 px)</Label>
                  <ImageUploader
                    value={formData.image_url}
                    onChange={(url) => setFormData({ ...formData, image_url: url })}
                    bucket="product-images"
                    folder="promo-banners"
                    label="ডেস্কটপ ব্যানার আপলোড করুন"
                    aspectRatio="cover"
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label>মোবাইল ব্যানার ইমেজ (800×320 px) — অপশনাল</Label>
                  <ImageUploader
                    value={formData.mobile_image_url}
                    onChange={(url) => setFormData({ ...formData, mobile_image_url: url })}
                    bucket="product-images"
                    folder="promo-banners"
                    label="মোবাইল ব্যানার আপলোড করুন (অপশনাল)"
                    aspectRatio="cover"
                  />
                </div>
              </>
            )}
          </div>
          <Button
            onClick={() => addMutation.mutate({ ...formData, type: bannerType })}
            disabled={!formData.title || (bannerType === "image" && !formData.image_url) || addMutation.isPending}
          >
            <Save className="h-4 w-4 mr-2" /> সংরক্ষণ করুন
          </Button>
        </div>
      )}

      <div className="space-y-3">
        {items.map((item, index) => {
          const Icon = getIconByName(item.icon_name || "Briefcase");
          const isImageBanner = !!item.image_url;
          return (
            <div key={item.id} className="bg-card border border-border rounded-lg p-4">
              {editingId === item.id ? (
                <EditForm
                  item={item}
                  onSave={(data) => updateMutation.mutate({ id: item.id, ...data })}
                  onCancel={() => setEditingId(null)}
                  isPending={updateMutation.isPending}
                />
              ) : (
                <div className="flex items-center gap-3">
                  <div className="flex flex-col gap-1">
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleSwap(index, "up")} disabled={index === 0}>
                      <ArrowUp className="h-3.5 w-3.5" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleSwap(index, "down")} disabled={index === items.length - 1}>
                      <ArrowDown className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                  {isImageBanner ? (
                    <div className="h-16 w-28 rounded-lg overflow-hidden shrink-0 border">
                      <img src={item.image_url!} alt={item.title} className="h-full w-full object-cover" />
                    </div>
                  ) : (
                    <div className="h-12 w-12 rounded-lg flex items-center justify-center text-white shrink-0" style={{ background: item.gradient || "hsl(var(--primary))" }}>
                      <Icon className="h-5 w-5" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-foreground text-sm">{item.title}</p>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${isImageBanner ? "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300" : "bg-muted text-muted-foreground"}`}>
                        {isImageBanner ? "ইমেজ" : "টেক্সট"}
                      </span>
                    </div>
                    {item.subtitle && <p className="text-muted-foreground text-xs mt-0.5">{item.subtitle}</p>}
                    {item.link && <p className="text-primary text-xs mt-0.5 truncate">{item.link}</p>}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Switch checked={item.is_active ?? true} onCheckedChange={(checked) => updateMutation.mutate({ id: item.id, is_active: checked })} />
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setEditingId(item.id)}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>নিশ্চিত করুন</AlertDialogTitle>
                          <AlertDialogDescription>এই ব্যানারটি স্থায়ীভাবে মুছে ফেলা হবে।</AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>বাতিল</AlertDialogCancel>
                          <AlertDialogAction onClick={() => deleteMutation.mutate(item.id)}>ডিলিট</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              )}
            </div>
          );
        })}
        {items.length === 0 && (
          <p className="text-center text-muted-foreground py-8">কোনো ব্যানার নেই। উপরের বাটনে ক্লিক করে যোগ করুন।</p>
        )}
      </div>
    </div>
  );
};

const EditForm = ({
  item, onSave, onCancel, isPending,
}: {
  item: PromoBanner;
  onSave: (data: Partial<PromoBanner>) => void;
  onCancel: () => void;
  isPending: boolean;
}) => {
  const isImageBanner = !!item.image_url;
  const [bannerType, setBannerType] = useState<BannerType>(isImageBanner ? "image" : "text");
  const [title, setTitle] = useState(item.title);
  const [subtitle, setSubtitle] = useState(item.subtitle ?? "");
  const [iconName, setIconName] = useState(item.icon_name ?? "Briefcase");
  const [gradient, setGradient] = useState(item.gradient ?? "");
  const [link, setLink] = useState(item.link ?? "");
  const [imageUrl, setImageUrl] = useState(item.image_url ?? "");
  const [mobileImageUrl, setMobileImageUrl] = useState(item.mobile_image_url ?? "");

  const handleSave = () => {
    onSave({
      title,
      subtitle: subtitle || null,
      icon_name: bannerType === "text" ? iconName : null,
      gradient: bannerType === "text" ? (gradient || null) : null,
      link: link || null,
      image_url: bannerType === "image" ? (imageUrl || null) : null,
      mobile_image_url: bannerType === "image" ? (mobileImageUrl || null) : null,
    });
  };

  return (
    <div className="space-y-3">
      <div className="flex gap-2 mb-2">
        <Button variant={bannerType === "text" ? "default" : "outline"} size="sm" onClick={() => setBannerType("text")}>
          টেক্সট
        </Button>
        <Button variant={bannerType === "image" ? "default" : "outline"} size="sm" onClick={() => setBannerType("image")}>
          <ImageIcon className="h-4 w-4 mr-1" /> ইমেজ
        </Button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label>টাইটেল</Label>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div className="space-y-1">
          <Label>লিংক</Label>
          <Input value={link} onChange={(e) => setLink(e.target.value)} />
        </div>

        {bannerType === "text" ? (
          <>
            <div className="space-y-1">
              <Label>সাবটাইটেল</Label>
              <Input value={subtitle} onChange={(e) => setSubtitle(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>আইকন</Label>
              <IconSelector value={iconName} onChange={setIconName} />
            </div>
            <div className="space-y-1 md:col-span-2">
              <Label>গ্র্যাডিয়েন্ট</Label>
              <Input value={gradient} onChange={(e) => setGradient(e.target.value)} />
              {gradient && <div className="h-8 rounded-lg" style={{ background: gradient }} />}
            </div>
          </>
        ) : (
          <>
            <div className="space-y-1 md:col-span-2">
              <Label>ডেস্কটপ ব্যানার (1400×400 px)</Label>
              <ImageUploader
                value={imageUrl}
                onChange={setImageUrl}
                bucket="product-images"
                folder="promo-banners"
                label="ডেস্কটপ ব্যানার আপলোড"
                aspectRatio="cover"
              />
            </div>
            <div className="space-y-1 md:col-span-2">
              <Label>মোবাইল ব্যানার (800×320 px) — অপশনাল</Label>
              <ImageUploader
                value={mobileImageUrl}
                onChange={setMobileImageUrl}
                bucket="product-images"
                folder="promo-banners"
                label="মোবাইল ব্যানার আপলোড (অপশনাল)"
                aspectRatio="cover"
              />
            </div>
          </>
        )}
      </div>
      <div className="flex gap-2">
        <Button size="sm" onClick={handleSave} disabled={isPending || !title || (bannerType === "image" && !imageUrl)}>
          <Save className="h-4 w-4 mr-1" /> সংরক্ষণ
        </Button>
        <Button size="sm" variant="outline" onClick={onCancel}>বাতিল</Button>
      </div>
    </div>
  );
};

export default PromoBannersAdmin;
