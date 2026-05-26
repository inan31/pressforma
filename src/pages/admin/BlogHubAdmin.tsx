import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Save, Plus, X, ArrowUp, ArrowDown, Tag, Loader2 } from "lucide-react";

const BlogHubAdmin = () => {
  const [title, setTitle] = useState("ব্লগ");
  const [subtitle, setSubtitle] = useState("প্রিন্টিং, ডিজাইন ও ব্যবসা বিষয়ক আর্টিকেল");
  const [icon, setIcon] = useState("📚");
  const [filterTags, setFilterTags] = useState<string[]>([]);
  const [newTag, setNewTag] = useState("");
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  

  useEffect(() => {
    fetchSettings();
    
  }, []);

  const fetchSettings = async () => {
    const { data } = await supabase.from("site_settings").select("*");
    if (data) {
      const map: Record<string, string> = {};
      data.forEach((s: any) => { map[s.key] = s.value; });
      if (map.blog_hub_title) setTitle(map.blog_hub_title);
      if (map.blog_hub_subtitle) setSubtitle(map.blog_hub_subtitle);
      if (map.blog_hub_icon) setIcon(map.blog_hub_icon);
      if (map.blog_hub_filter_tags) {
        try { setFilterTags(JSON.parse(map.blog_hub_filter_tags)); } catch {}
      }
    }
    setLoading(false);
  };


  const upsertSetting = async (key: string, value: string) => {
    const { data: existing } = await supabase.from("site_settings").select("id").eq("key", key).maybeSingle();
    if (existing) {
      await supabase.from("site_settings").update({ value }).eq("key", key);
    } else {
      await supabase.from("site_settings").insert({ key, value });
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await Promise.all([
        upsertSetting("blog_hub_title", title),
        upsertSetting("blog_hub_subtitle", subtitle),
        upsertSetting("blog_hub_icon", icon),
        upsertSetting("blog_hub_filter_tags", JSON.stringify(filterTags)),
      ]);
      toast.success("ব্লগ হাব সেটিংস সেভ হয়েছে!");
    } catch {
      toast.error("সেভ করতে সমস্যা হয়েছে");
    }
    setSaving(false);
  };

  const addTag = (tag: string) => {
    const trimmed = tag.trim();
    if (trimmed && !filterTags.includes(trimmed)) {
      setFilterTags([...filterTags, trimmed]);
      setNewTag("");
    }
  };

  const removeTag = (index: number) => {
    setFilterTags(filterTags.filter((_, i) => i !== index));
  };

  const moveTag = (index: number, direction: -1 | 1) => {
    const newIndex = index + direction;
    if (newIndex < 0 || newIndex >= filterTags.length) return;
    const updated = [...filterTags];
    [updated[index], updated[newIndex]] = [updated[newIndex], updated[index]];
    setFilterTags(updated);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">ব্লগ হাব সেটিংস</h1>
          <p className="text-sm text-muted-foreground mt-1">ব্লগ পেজের ব্যানার ও ফিল্টার ট্যাগ পরিচালনা করুন</p>
        </div>
        <Button onClick={handleSave} disabled={saving}>
          {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
          সেভ করুন
        </Button>
      </div>

      {/* Banner Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">ব্যানার সেটিংস</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-foreground mb-1.5 block">হাব টাইটেল</label>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="ব্লগ" />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-1.5 block">আইকন (ইমোজি)</label>
              <Input value={icon} onChange={(e) => setIcon(e.target.value)} placeholder="📚" className="w-32" />
            </div>
          </div>
          <div>
            <label className="text-sm font-medium text-foreground mb-1.5 block">সাবটাইটেল</label>
            <Input value={subtitle} onChange={(e) => setSubtitle(e.target.value)} placeholder="প্রিন্টিং, ডিজাইন ও ব্যবসা বিষয়ক আর্টিকেল" />
          </div>

          {/* Preview */}
          <div className="mt-4 p-4 rounded-xl bg-gradient-to-br from-[hsl(38,92%,50%)] via-[hsl(32,90%,48%)] to-[hsl(25,88%,45%)] text-center">
            <div className="w-16 h-16 mx-auto rounded-xl bg-white/15 border-2 border-white/30 flex items-center justify-center mb-2">
              <span className="text-3xl">{icon || "📚"}</span>
            </div>
            <h2 className="text-xl font-extrabold text-white">{title || "ব্লগ"}</h2>
            <p className="text-sm text-white/80 mt-1">{subtitle || "সাবটাইটেল"}</p>
          </div>
        </CardContent>
      </Card>

      {/* Filter Tags */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Tag className="h-5 w-5" />
            ফিল্টার ট্যাগ ম্যানেজমেন্ট
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Add new tag */}
          <div className="flex gap-2">
            <Input
              value={newTag}
              onChange={(e) => setNewTag(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addTag(newTag)}
              placeholder="নতুন ট্যাগ লিখুন..."
              className="flex-1"
            />
            <Button onClick={() => addTag(newTag)} variant="outline" size="sm">
              <Plus className="h-4 w-4 mr-1" /> যোগ করুন
            </Button>
          </div>

          {/* Current tags list */}
          {filterTags.length > 0 ? (
            <div className="space-y-2">
              <p className="text-sm font-medium text-muted-foreground">বর্তমান ট্যাগ ({filterTags.length}টি):</p>
              <div className="space-y-1">
                {filterTags.map((tag, index) => (
                  <div key={index} className="flex items-center gap-2 bg-muted/50 rounded-lg px-3 py-2">
                    <span className="text-xs text-muted-foreground w-6">{index + 1}.</span>
                    <span className="flex-1 text-sm font-medium">{tag}</span>
                    <button onClick={() => moveTag(index, -1)} disabled={index === 0} className="p-1 hover:bg-muted rounded disabled:opacity-30">
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button onClick={() => moveTag(index, 1)} disabled={index === filterTags.length - 1} className="p-1 hover:bg-muted rounded disabled:opacity-30">
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button onClick={() => removeTag(index)} className="p-1 hover:bg-destructive/10 text-destructive rounded">
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-4">কোনো ফিল্টার ট্যাগ নেই। উপরে থেকে যোগ করুন।</p>
          )}

        </CardContent>
      </Card>
    </div>
  );
};

export default BlogHubAdmin;
