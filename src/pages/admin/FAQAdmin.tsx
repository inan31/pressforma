import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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
import VideoManager from "@/components/admin/VideoManager";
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

interface FAQ {
  id: string;
  question: string;
  answer: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
}

const FAQAdmin = () => {
  const queryClient = useQueryClient();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({ question: "", answer: "" });

  const { data: faqs = [], isLoading } = useQuery({
    queryKey: ["admin-faqs"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("faqs")
        .select("*")
        .order("sort_order", { ascending: true });
      if (error) throw error;
      return data as FAQ[];
    },
  });

  const addMutation = useMutation({
    mutationFn: async (faq: { question: string; answer: string }) => {
      const maxOrder = faqs.length > 0 ? Math.max(...faqs.map((f) => f.sort_order)) : 0;
      const { error } = await supabase
        .from("faqs")
        .insert({ ...faq, sort_order: maxOrder + 1 });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-faqs"] });
      setShowForm(false);
      setFormData({ question: "", answer: "" });
      toast.success("FAQ যোগ করা হয়েছে");
    },
    onError: () => toast.error("FAQ যোগ করতে সমস্যা হয়েছে"),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, ...data }: { id: string; question?: string; answer?: string; is_active?: boolean; sort_order?: number }) => {
      const { error } = await supabase.from("faqs").update(data).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-faqs"] });
      setEditingId(null);
      toast.success("FAQ আপডেট হয়েছে");
    },
    onError: () => toast.error("আপডেট করতে সমস্যা হয়েছে"),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("faqs").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-faqs"] });
      toast.success("FAQ ডিলিট হয়েছে");
    },
    onError: () => toast.error("ডিলিট করতে সমস্যা হয়েছে"),
  });

  const handleSwap = async (index: number, direction: "up" | "down") => {
    const { data: freshData } = await supabase
      .from("faqs").select("id, sort_order").order("sort_order", { ascending: true });
    if (!freshData) return;
    const currentItem = faqs[index];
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
      supabase.from("faqs").update({ sort_order: sortB }).eq("id", current.id),
      supabase.from("faqs").update({ sort_order: sortA }).eq("id", target.id)
    ]);
    queryClient.invalidateQueries({ queryKey: ["admin-faqs"] });
  };

  if (isLoading) {
    return <div className="p-6 text-muted-foreground">লোড হচ্ছে...</div>;
  }

  return (
    <div className="space-y-8">
      {/* Video Management */}
      <VideoManager />

      <div className="border-t border-border pt-6" />
      
      <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">FAQ ম্যানেজমেন্ট</h1>
          <p className="text-muted-foreground text-sm">সচরাচর জিজ্ঞাসা যোগ, এডিট এবং ডিলিট করুন</p>
        </div>
        <Button onClick={() => setShowForm(!showForm)} variant={showForm ? "outline" : "default"}>
          {showForm ? <><X className="h-4 w-4 mr-2" /> বাতিল</> : <><Plus className="h-4 w-4 mr-2" /> নতুন FAQ</>}
        </Button>
      </div>

      {showForm && (
        <div className="bg-card border border-border rounded-lg p-4 space-y-4">
          <h3 className="font-semibold text-foreground">নতুন FAQ যোগ করুন</h3>
          <div className="space-y-2">
            <Label>প্রশ্ন</Label>
            <Input
              value={formData.question}
              onChange={(e) => setFormData({ ...formData, question: e.target.value })}
              placeholder="প্রশ্ন লিখুন..."
            />
          </div>
          <div className="space-y-2">
            <Label>উত্তর</Label>
            <Textarea
              value={formData.answer}
              onChange={(e) => setFormData({ ...formData, answer: e.target.value })}
              placeholder="উত্তর লিখুন..."
              rows={3}
            />
          </div>
          <Button
            onClick={() => addMutation.mutate(formData)}
            disabled={!formData.question || !formData.answer || addMutation.isPending}
          >
            <Save className="h-4 w-4 mr-2" /> সংরক্ষণ করুন
          </Button>
        </div>
      )}

      <div className="space-y-3">
        {faqs.map((faq, index) => (
          <div key={faq.id} className="bg-card border border-border rounded-lg p-4">
            {editingId === faq.id ? (
              <EditForm
                faq={faq}
                onSave={(data) => updateMutation.mutate({ id: faq.id, ...data })}
                onCancel={() => setEditingId(null)}
                isPending={updateMutation.isPending}
              />
            ) : (
              <div className="flex items-start gap-3">
                <div className="flex flex-col gap-1">
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleSwap(index, "up")} disabled={index === 0}>
                    <ArrowUp className="h-3.5 w-3.5" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleSwap(index, "down")} disabled={index === faqs.length - 1}>
                    <ArrowDown className="h-3.5 w-3.5" />
                  </Button>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-foreground text-sm">{faq.question}</p>
                  <p className="text-muted-foreground text-xs mt-1 line-clamp-2">{faq.answer}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Switch
                    checked={faq.is_active}
                    onCheckedChange={(checked) => updateMutation.mutate({ id: faq.id, is_active: checked })}
                  />
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setEditingId(faq.id)}>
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
                        <AlertDialogDescription>এই FAQ টি স্থায়ীভাবে মুছে ফেলা হবে।</AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>বাতিল</AlertDialogCancel>
                        <AlertDialogAction onClick={() => deleteMutation.mutate(faq.id)}>ডিলিট</AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </div>
            )}
          </div>
        ))}
        {faqs.length === 0 && (
          <p className="text-center text-muted-foreground py-8">কোনো FAQ নেই। উপরের বাটনে ক্লিক করে যোগ করুন।</p>
        )}
      </div>
    </div>
    </div>
  );
};

const EditForm = ({
  faq,
  onSave,
  onCancel,
  isPending,
}: {
  faq: FAQ;
  onSave: (data: { question: string; answer: string }) => void;
  onCancel: () => void;
  isPending: boolean;
}) => {
  const [q, setQ] = useState(faq.question);
  const [a, setA] = useState(faq.answer);

  return (
    <div className="space-y-3">
      <div className="space-y-1">
        <Label>প্রশ্ন</Label>
        <Input value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <div className="space-y-1">
        <Label>উত্তর</Label>
        <Textarea value={a} onChange={(e) => setA(e.target.value)} rows={3} />
      </div>
      <div className="flex gap-2">
        <Button size="sm" onClick={() => onSave({ question: q, answer: a })} disabled={isPending}>
          <Save className="h-4 w-4 mr-1" /> সংরক্ষণ
        </Button>
        <Button size="sm" variant="outline" onClick={onCancel}>
          বাতিল
        </Button>
      </div>
    </div>
  );
};

export default FAQAdmin;
