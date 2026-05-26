import { useState, useEffect, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { Check, Search } from "lucide-react";
import { getAvailableIconNames, getIconByName } from "@/utils/iconMapping";
import type { ProductCategory } from "@/hooks/useProductCategories";

interface CategoryEditorProps {
  category: ProductCategory | null;
  parentId: string | null;
  parents: ProductCategory[];
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

const PRESET_COLORS = [
  "#3B82F6", "#2563EB", "#1D4ED8",
  "#10B981", "#059669", "#047857",
  "#F59E0B", "#D97706", "#B45309",
  "#EF4444", "#DC2626", "#B91C1C",
  "#8B5CF6", "#7C3AED", "#6D28D9",
  "#EC4899", "#DB2777", "#BE185D",
  "#06B6D4", "#0891B2", "#0E7490",
  "#1a1a2e", "#16213e", "#0f3460",
];

export default function CategoryEditor({ category, parentId, parents, open, onClose, onSaved }: CategoryEditorProps) {
  const isEditing = !!category;
  const isSubCategory = !!parentId;
  const parentCategory = isSubCategory ? parents.find(p => p.id === parentId) : null;

  const [form, setForm] = useState({
    name: "",
    name_bn: "",
    slug: "",
    description_bn: "",
    icon: "",
    header_color: "",
    is_active: true,
  });

  const [slugManual, setSlugManual] = useState(false);
  const [saving, setSaving] = useState(false);
  const [iconSearch, setIconSearch] = useState("");

  const allIconNames = useMemo(() => getAvailableIconNames(), []);
  const filteredIcons = useMemo(() => {
    if (!iconSearch.trim()) return allIconNames;
    const q = iconSearch.toLowerCase();
    return allIconNames.filter(name => name.toLowerCase().includes(q));
  }, [allIconNames, iconSearch]);

  useEffect(() => {
    if (category) {
      setForm({
        name: category.name || "",
        name_bn: category.name_bn || "",
        slug: category.slug || "",
        description_bn: category.description_bn || "",
        icon: category.icon || "",
        header_color: category.header_color || "",
        is_active: category.is_active !== false,
      });
      setSlugManual(true);
    } else {
      setForm({
        name: "",
        name_bn: "",
        slug: "",
        description_bn: "",
        icon: "",
        header_color: "",
        is_active: true,
      });
      setSlugManual(false);
    }
    setIconSearch("");
  }, [category, open]);

  const handleNameChange = (name: string) => {
    setForm(f => ({
      ...f,
      name,
      slug: slugManual ? f.slug : slugify(name),
    }));
  };

  const handleSave = async () => {
    if (!form.name.trim() || !form.name_bn.trim()) {
      toast.error("ইংরেজি ও বাংলা নাম দিন");
      return;
    }
    if (!form.slug.trim()) {
      toast.error("Slug দিন");
      return;
    }

    setSaving(true);
    try {
      const payload: any = {
        name: form.name.trim(),
        name_bn: form.name_bn.trim(),
        slug: form.slug.trim(),
        description_bn: form.description_bn || null,
        parent_category_id: parentId || null,
        is_active: form.is_active,
      };

      if (isSubCategory && parentCategory) {
        payload.icon = parentCategory.icon || null;
        payload.header_color = parentCategory.header_color || null;
      } else {
        payload.icon = form.icon || null;
        payload.header_color = form.header_color || null;
      }

      if (isEditing) {
        const { error } = await supabase.from("product_categories").update(payload).eq("id", category!.id);
        if (error) throw error;
        toast.success("ক্যাটাগরি আপডেট হয়েছে");
      } else {
        const { error } = await supabase.from("product_categories").insert(payload);
        if (error) throw error;
        toast.success("নতুন ক্যাটাগরি তৈরি হয়েছে");
      }
      onSaved();
    } catch (err: any) {
      toast.error(err.message || "সমস্যা হয়েছে");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={() => onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEditing ? "ক্যাটাগরি এডিট করুন" : "নতুন ক্যাটাগরি তৈরি করুন"}</DialogTitle>
        </DialogHeader>

        <div className="grid gap-4 py-4">
          {/* Parent category info for sub-categories */}
          {isSubCategory && parentCategory && (
            <div className="rounded-md bg-muted p-3">
              <Label className="text-xs text-muted-foreground">প্যারেন্ট ক্যাটাগরি</Label>
              <p className="font-medium">{parentCategory.name_bn || parentCategory.name}</p>
            </div>
          )}

          {/* Name fields */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>ইংরেজি নাম *</Label>
              <Input value={form.name} onChange={e => handleNameChange(e.target.value)} placeholder="Signboard" />
            </div>
            <div>
              <Label>বাংলা নাম *</Label>
              <Input value={form.name_bn} onChange={e => setForm(f => ({ ...f, name_bn: e.target.value }))} placeholder="সাইনবোর্ড" />
            </div>
          </div>

          {/* Slug */}
          <div>
            <Label>URL Slug</Label>
            <Input
              value={form.slug}
              onChange={e => { setSlugManual(true); setForm(f => ({ ...f, slug: e.target.value })); }}
              placeholder="signboard"
            />
            <p className="text-xs text-muted-foreground mt-1">ইংরেজি নাম থেকে অটো তৈরি হয়</p>
          </div>

          {/* Description */}
          <div>
            <Label>বর্ণনা</Label>
            <Textarea
              value={form.description_bn}
              onChange={e => setForm(f => ({ ...f, description_bn: e.target.value }))}
              rows={2}
              placeholder="ক্যাটাগরির বর্ণনা লিখুন..."
            />
          </div>

          {/* Icon Picker - only for parent categories */}
          {!isSubCategory && (
            <div>
              <Label className="mb-2 block">আইকন সিলেক্ট করুন</Label>
              <div className="relative mb-2">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  value={iconSearch}
                  onChange={e => setIconSearch(e.target.value)}
                  placeholder="আইকন খুঁজুন..."
                  className="pl-9"
                />
              </div>
              <div className="grid grid-cols-8 gap-1.5 max-h-48 overflow-y-auto rounded-md border p-2">
                {filteredIcons.map(name => {
                  const IconComp = getIconByName(name);
                  const isSelected = form.icon === name;
                  return (
                    <button
                      key={name}
                      type="button"
                      title={name}
                      onClick={() => setForm(f => ({ ...f, icon: name }))}
                      className={`flex items-center justify-center p-2 rounded-md transition-colors ${
                        isSelected
                          ? "bg-primary text-primary-foreground ring-2 ring-primary"
                          : "hover:bg-muted"
                      }`}
                    >
                      <IconComp size={20} />
                    </button>
                  );
                })}
                {filteredIcons.length === 0 && (
                  <p className="col-span-8 text-center text-sm text-muted-foreground py-4">কোনো আইকন পাওয়া যায়নি</p>
                )}
              </div>
              {form.icon && (
                <p className="text-xs text-muted-foreground mt-1">সিলেক্টেড: <span className="font-medium">{form.icon}</span></p>
              )}
            </div>
          )}

          {/* Color Picker - only for parent categories */}
          {!isSubCategory && (
            <div>
              <Label className="mb-2 block">রঙ সিলেক্ট করুন</Label>
              <div className="flex flex-wrap gap-2">
                {PRESET_COLORS.map(color => {
                  const isSelected = form.header_color === color;
                  return (
                    <button
                      key={color}
                      type="button"
                      title={color}
                      onClick={() => setForm(f => ({ ...f, header_color: color }))}
                      className="w-9 h-9 rounded-lg border-2 flex items-center justify-center transition-transform hover:scale-110"
                      style={{
                        backgroundColor: color,
                        borderColor: isSelected ? "hsl(var(--primary))" : "transparent",
                      }}
                    >
                      {isSelected && <Check size={16} className="text-white drop-shadow" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Active switch */}
          <div className="flex items-center gap-2 pt-2">
            <Switch checked={form.is_active} onCheckedChange={v => setForm(f => ({ ...f, is_active: v }))} />
            <Label>সক্রিয়</Label>
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={onClose}>বাতিল</Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? "সেভ হচ্ছে..." : isEditing ? "আপডেট করুন" : "তৈরি করুন"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
