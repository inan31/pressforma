import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Trash2, Upload, Loader2, ArrowUp, ArrowDown, Pencil, Check, X } from "lucide-react";
import { normalizeUrl } from "@/utils/imageUtils";

const CustomerShowcasesAdmin = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [uploading, setUploading] = useState(false);
  const [companyName, setCompanyName] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [description, setDescription] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editUrl, setEditUrl] = useState("");
  const [editDesc, setEditDesc] = useState("");

  const queryKey = ["admin-client-logos"];

  const { data: logos = [], isLoading } = useQuery({
    queryKey,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("client_logos")
        .select("*")
        .order("sort_order");
      if (error) throw error;
      return data;
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("client_logos").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      toast({ title: "ডিলিট হয়েছে" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, name, website_url, description }: { id: string; name: string; website_url: string; description: string }) => {
      const { error } = await supabase
        .from("client_logos")
        .update({ name, website_url: normalizeUrl(website_url) || null, description: description || null })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      setEditingId(null);
      toast({ title: "আপডেট হয়েছে" });
    },
  });

  const reorderMutation = useMutation({
    mutationFn: async ({ id1, order1, id2, order2 }: { id1: string; order1: number; id2: string; order2: number }) => {
      const { error: e1 } = await supabase.from("client_logos").update({ sort_order: order2 }).eq("id", id1);
      if (e1) throw e1;
      const { error: e2 } = await supabase.from("client_logos").update({ sort_order: order1 }).eq("id", id2);
      if (e2) throw e2;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey }),
  });

  const handleMove = (index: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= logos.length) return;
    const current = logos[index];
    const target = logos[targetIndex];
    reorderMutation.mutate({
      id1: current.id,
      order1: current.sort_order ?? index,
      id2: target.id,
      order2: target.sort_order ?? targetIndex,
    });
  };

  const startEdit = (item: any) => {
    setEditingId(item.id);
    setEditName(item.name);
    setEditUrl(item.website_url || "");
    setEditDesc(item.description || "");
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0 || !companyName.trim()) {
      toast({ title: "কোম্পানির নাম দিন এবং লোগো বাছাই করুন", variant: "destructive" });
      return;
    }

    setUploading(true);
    try {
      for (const file of Array.from(files)) {
        const ext = file.name.split(".").pop();
        const path = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
        const { error: uploadErr } = await supabase.storage.from("customer-showcases").upload(path, file);
        if (uploadErr) throw uploadErr;

        const { data: urlData } = supabase.storage.from("customer-showcases").getPublicUrl(path);

        const { error: insertErr } = await supabase.from("client_logos").insert({
          name: companyName,
          logo_url: urlData.publicUrl,
          website_url: normalizeUrl(websiteUrl) || null,
          description: description || null,
        });
        if (insertErr) throw insertErr;
      }

      queryClient.invalidateQueries({ queryKey });
      setCompanyName("");
      setWebsiteUrl("");
      setDescription("");
      toast({ title: `${files.length}টি লোগো আপলোড সফল!` });
    } catch (err: any) {
      toast({ title: "ত্রুটি", description: err.message, variant: "destructive" });
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  return (
    <div className="p-6 max-w-4xl">
      <h1 className="text-2xl font-bold text-foreground mb-6">কাস্টমার লোগো ম্যানেজমেন্ট</h1>

      {/* Add Form */}
      <div className="bg-card border border-border rounded-xl p-5 mb-8 space-y-4">
        <h2 className="font-semibold text-foreground text-lg">নতুন কাস্টমার লোগো যোগ করুন</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <Label>কোম্পানির নাম *</Label>
            <Input value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="যেমন: Bank Asia" />
          </div>
          <div>
            <Label>ওয়েবসাইট URL (ঐচ্ছিক)</Label>
            <Input value={websiteUrl} onChange={(e) => setWebsiteUrl(e.target.value)} placeholder="https://example.com" />
          </div>
        </div>
        <div>
          <Label>ডেসক্রিপশন (ঐচ্ছিক)</Label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="কোম্পানি সম্পর্কে সংক্ষিপ্ত বিবরণ..."
            className="flex min-h-[60px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 mt-1"
            rows={2}
          />
        </div>
        <div>
          <Label>লোগো আপলোড</Label>
          <label className="flex items-center gap-2 cursor-pointer mt-2">
            <Button variant="outline" disabled={uploading} asChild>
              <span className="inline-flex items-center gap-2">
                {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                {uploading ? "আপলোড হচ্ছে..." : "লোগো বাছাই করুন"}
              </span>
            </Button>
            <input type="file" accept="image/*" multiple className="hidden" onChange={handleUpload} disabled={uploading} />
          </label>
        </div>
      </div>

      {/* List */}
      {isLoading ? (
        <div className="flex items-center justify-center py-10">
          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
        </div>
      ) : logos.length === 0 ? (
        <p className="text-muted-foreground text-center py-10">কোনো লোগো নেই। উপরের ফর্ম থেকে যোগ করুন।</p>
      ) : (
        <div className="space-y-2">
          {logos.map((item: any, index: number) => (
            <div key={item.id} className="flex items-center gap-3 bg-card border border-border rounded-xl p-3">
              {/* Logo thumbnail */}
              <div className="w-14 h-14 rounded-lg border border-border bg-muted/30 flex items-center justify-center flex-shrink-0 overflow-hidden">
                <img src={item.logo_url} alt={item.name} className="max-w-[80%] max-h-[80%] object-contain" />
              </div>

              {/* Info / Edit */}
              <div className="flex-1 min-w-0">
                {editingId === item.id ? (
                  <div className="flex flex-col gap-2">
                    <div className="flex flex-col sm:flex-row gap-2">
                      <Input value={editName} onChange={(e) => setEditName(e.target.value)} placeholder="নাম" className="h-8 text-sm" />
                      <Input value={editUrl} onChange={(e) => setEditUrl(e.target.value)} placeholder="URL" className="h-8 text-sm" />
                    </div>
                    <textarea value={editDesc} onChange={(e) => setEditDesc(e.target.value)} placeholder="ডেসক্রিপশন" className="w-full rounded-md border border-input bg-background px-2 py-1 text-xs" rows={2} />
                  </div>
                ) : (
                  <>
                    <p className="text-sm font-medium text-foreground truncate">{item.name}</p>
                    {item.website_url && <p className="text-xs text-muted-foreground truncate">{item.website_url}</p>}
                  </>
                )}
              </div>

              {/* Actions */}
              <div className="flex items-center gap-1 flex-shrink-0">
                {editingId === item.id ? (
                  <>
                    <Button size="icon" variant="ghost" className="w-8 h-8" onClick={() => updateMutation.mutate({ id: item.id, name: editName, website_url: editUrl, description: editDesc })}>
                      <Check className="w-4 h-4 text-green-600" />
                    </Button>
                    <Button size="icon" variant="ghost" className="w-8 h-8" onClick={() => setEditingId(null)}>
                      <X className="w-4 h-4" />
                    </Button>
                  </>
                ) : (
                  <>
                    <Button size="icon" variant="ghost" className="w-8 h-8" onClick={() => handleMove(index, "up")} disabled={index === 0}>
                      <ArrowUp className="w-4 h-4" />
                    </Button>
                    <Button size="icon" variant="ghost" className="w-8 h-8" onClick={() => handleMove(index, "down")} disabled={index === logos.length - 1}>
                      <ArrowDown className="w-4 h-4" />
                    </Button>
                    <Button size="icon" variant="ghost" className="w-8 h-8" onClick={() => startEdit(item)}>
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button size="icon" variant="ghost" className="w-8 h-8" onClick={() => deleteMutation.mutate(item.id)}>
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </Button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default CustomerShowcasesAdmin;
