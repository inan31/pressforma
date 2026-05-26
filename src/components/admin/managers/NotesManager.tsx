import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, Save } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

interface Props { productId: string | undefined; }

export default function NotesManager({ productId }: Props) {
  const { user } = useAuth();
  const [content, setContent] = useState("");
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["notes", productId],
    enabled: !!productId,
    queryFn: async () => {
      const { data } = await supabase.from("product_internal_notes").select("*").eq("product_id", productId!).maybeSingle();
      return data;
    },
  });

  useEffect(() => {
    if (data) setContent(data.content || "");
  }, [data]);

  if (!productId) return <p className="text-sm text-muted-foreground">প্রথমে প্রোডাক্ট সেভ করুন।</p>;

  const save = async () => {
    if (!dirty) return;
    setSaving(true);
    try {
      const { error } = await supabase.from("product_internal_notes").upsert({
        product_id: productId, content, updated_by: user?.id || null,
      }, { onConflict: "product_id" });
      if (error) throw error;
      toast.success("সেভ হয়েছে");
      setDirty(false);
    } catch (e: any) { toast.error(e.message); } finally { setSaving(false); }
  };

  if (isLoading) return <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />;

  return (
    <div className="space-y-3">
      <Textarea
        value={content}
        onChange={(e) => { setContent(e.target.value); setDirty(true); }}
        onBlur={save}
        rows={14}
        placeholder="অভ্যন্তরীণ নোট — vendor contact, special instructions, history..."
        className="font-mono text-sm"
      />
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>{dirty ? "অপরিবর্তিত পরিবর্তন আছে" : data ? `সর্বশেষ আপডেট: ${new Date(data.updated_at).toLocaleString("bn-BD")}` : "নতুন"}</span>
        {saving && <span className="flex items-center gap-1"><Loader2 className="h-3 w-3 animate-spin" /> সেভ হচ্ছে</span>}
      </div>
    </div>
  );
}
