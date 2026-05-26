import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import {
  Plus,
  Pencil,
  Trash2,
  ArrowUp,
  ArrowDown,
  X,
  Save,
} from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

interface TickerItem {
  id: string;
  headline: string;
  link: string | null;
  sort_order: number | null;
  is_active: boolean | null;
  created_at: string | null;
}

const OffersTickerAdmin = () => {
  const queryClient = useQueryClient();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({ headline: "", link: "" });

  const { data: items = [], isLoading } = useQuery({
    queryKey: ["admin-news-ticker"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("news_ticker")
        .select("*")
        .order("sort_order", { ascending: true });
      if (error) throw error;
      return data as TickerItem[];
    },
  });

  const addMutation = useMutation({
    mutationFn: async (item: { headline: string; link: string }) => {
      const maxOrder = items.length > 0 ? Math.max(...items.map((i) => i.sort_order ?? 0)) : 0;
      const { error } = await supabase
        .from("news_ticker")
        .insert({ headline: item.headline, link: item.link || null, sort_order: maxOrder + 1 });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-news-ticker"] });
      setShowForm(false);
      setFormData({ headline: "", link: "" });
      toast.success("অফার যোগ করা হয়েছে");
    },
    onError: () => toast.error("অফার যোগ করতে সমস্যা হয়েছে"),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, ...data }: { id: string; headline?: string; link?: string | null; is_active?: boolean; sort_order?: number }) => {
      const { error } = await supabase.from("news_ticker").update(data).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-news-ticker"] });
      setEditingId(null);
      toast.success("অফার আপডেট হয়েছে");
    },
    onError: () => toast.error("আপডেট করতে সমস্যা হয়েছে"),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("news_ticker").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-news-ticker"] });
      toast.success("অফার ডিলিট হয়েছে");
    },
    onError: () => toast.error("ডিলিট করতে সমস্যা হয়েছে"),
  });

  const handleSwap = async (index: number, direction: "up" | "down") => {
    const { data: freshData } = await supabase
      .from("news_ticker").select("id, sort_order").order("sort_order", { ascending: true });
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
      supabase.from("news_ticker").update({ sort_order: sortB }).eq("id", current.id),
      supabase.from("news_ticker").update({ sort_order: sortA }).eq("id", target.id)
    ]);
    queryClient.invalidateQueries({ queryKey: ["admin-news-ticker"] });
  };

  if (isLoading) {
    return <div className="p-6 text-muted-foreground">লোড হচ্ছে...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">অফার টিকার ম্যানেজমেন্ট</h1>
          <p className="text-muted-foreground text-sm">নিউজ টিকারে অফার যোগ, এডিট এবং ডিলিট করুন</p>
        </div>
        <Button onClick={() => setShowForm(!showForm)} variant={showForm ? "outline" : "default"}>
          {showForm ? <><X className="h-4 w-4 mr-2" /> বাতিল</> : <><Plus className="h-4 w-4 mr-2" /> নতুন অফার</>}
        </Button>
      </div>

      {showForm && (
        <div className="bg-card border border-border rounded-lg p-4 space-y-4">
          <h3 className="font-semibold text-foreground">নতুন অফার যোগ করুন</h3>
          <div className="space-y-2">
            <Label>হেডলাইন</Label>
            <Input
              value={formData.headline}
              onChange={(e) => setFormData({ ...formData, headline: e.target.value })}
              placeholder="অফারের হেডলাইন লিখুন..."
            />
          </div>
          <div className="space-y-2">
            <Label>লিংক (ঐচ্ছিক)</Label>
            <Input
              value={formData.link}
              onChange={(e) => setFormData({ ...formData, link: e.target.value })}
              placeholder="https://..."
            />
          </div>
          <Button
            onClick={() => addMutation.mutate(formData)}
            disabled={!formData.headline || addMutation.isPending}
          >
            <Save className="h-4 w-4 mr-2" /> সংরক্ষণ করুন
          </Button>
        </div>
      )}

      <div className="space-y-3">
        {items.map((item, index) => (
          <div key={item.id} className="bg-card border border-border rounded-lg p-4">
            {editingId === item.id ? (
              <EditForm
                item={item}
                onSave={(data) => updateMutation.mutate({ id: item.id, ...data })}
                onCancel={() => setEditingId(null)}
                isPending={updateMutation.isPending}
              />
            ) : (
              <div className="flex items-start gap-3">
                <div className="flex flex-col gap-1">
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleSwap(index, "up")} disabled={index === 0}>
                    <ArrowUp className="h-3.5 w-3.5" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleSwap(index, "down")} disabled={index === items.length - 1}>
                    <ArrowDown className="h-3.5 w-3.5" />
                  </Button>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-foreground text-sm">{item.headline}</p>
                  {item.link && (
                    <a href={item.link} target="_blank" rel="noopener noreferrer" className="text-primary text-xs mt-1 hover:underline truncate block">
                      {item.link}
                    </a>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Switch
                    checked={item.is_active ?? true}
                    onCheckedChange={(checked) => updateMutation.mutate({ id: item.id, is_active: checked })}
                  />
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
                        <AlertDialogDescription>এই অফারটি স্থায়ীভাবে মুছে ফেলা হবে।</AlertDialogDescription>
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
        ))}
        {items.length === 0 && (
          <p className="text-center text-muted-foreground py-8">কোনো অফার নেই। উপরের বাটনে ক্লিক করে যোগ করুন।</p>
        )}
      </div>
    </div>
  );
};

const EditForm = ({
  item,
  onSave,
  onCancel,
  isPending,
}: {
  item: TickerItem;
  onSave: (data: { headline: string; link: string | null }) => void;
  onCancel: () => void;
  isPending: boolean;
}) => {
  const [headline, setHeadline] = useState(item.headline);
  const [link, setLink] = useState(item.link ?? "");

  return (
    <div className="space-y-3">
      <div className="space-y-1">
        <Label>হেডলাইন</Label>
        <Input value={headline} onChange={(e) => setHeadline(e.target.value)} />
      </div>
      <div className="space-y-1">
        <Label>লিংক (ঐচ্ছিক)</Label>
        <Input value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://..." />
      </div>
      <div className="flex gap-2">
        <Button size="sm" onClick={() => onSave({ headline, link: link || null })} disabled={isPending || !headline}>
          <Save className="h-4 w-4 mr-1" /> সংরক্ষণ
        </Button>
        <Button size="sm" variant="outline" onClick={onCancel}>
          বাতিল
        </Button>
      </div>
    </div>
  );
};

export default OffersTickerAdmin;
