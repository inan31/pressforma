import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, Plus, Trash2, Save } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

interface Props { productId: string | undefined; }

function NoteCard({ note, onSaved }: { note: any; onSaved: () => void }) {
  const [content, setContent] = useState(note.content || "");
  const [saving, setSaving] = useState(false);
  const dirty = content !== (note.content || "");

  const save = async () => {
    if (!dirty) return;
    setSaving(true);
    const { error } = await supabase.from("product_internal_notes").update({ content, updated_at: new Date().toISOString() }).eq("id", note.id);
    setSaving(false);
    if (error) toast.error(error.message);
    else { toast.success("সেভ হয়েছে"); onSaved(); }
  };

  const del = async () => {
    if (!confirm("ডিলিট?")) return;
    await supabase.from("product_internal_notes").delete().eq("id", note.id);
    onSaved();
  };

  return (
    <div className="border rounded-lg p-3 space-y-2 bg-card">
      <Textarea value={content} onChange={(e) => setContent(e.target.value)} rows={6} className="font-mono text-sm" />
      <div className="flex items-center justify-between">
        <span className="text-[10px] text-muted-foreground">{new Date(note.updated_at).toLocaleString("bn-BD")}</span>
        <div className="flex gap-1">
          <Button size="sm" variant="outline" onClick={save} disabled={!dirty || saving}>
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
          </Button>
          <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive" onClick={del}>
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function NotesManager({ productId }: Props) {
  const qc = useQueryClient();
  const { user } = useAuth();
  const [adding, setAdding] = useState(false);

  const { data: notes = [], isLoading } = useQuery({
    queryKey: ["notes", productId],
    enabled: !!productId,
    queryFn: async () => {
      const { data } = await supabase.from("product_internal_notes").select("*").eq("product_id", productId!).order("created_at", { ascending: false });
      return data || [];
    },
  });

  if (!productId) return <p className="text-sm text-muted-foreground">প্রথমে প্রোডাক্ট সেভ করুন।</p>;

  const refresh = () => qc.invalidateQueries({ queryKey: ["notes", productId] });

  const add = async () => {
    setAdding(true);
    const { error } = await supabase.from("product_internal_notes").insert({
      product_id: productId, content: "", updated_by: user?.id || null,
    });
    setAdding(false);
    if (error) toast.error(error.message); else refresh();
  };

  return (
    <div className="space-y-3">
      <Button size="sm" variant="outline" onClick={add} disabled={adding}>
        {adding ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Plus className="h-4 w-4 mr-1" />}
        নতুন নোট যোগ করুন
      </Button>
      {isLoading ? (
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      ) : notes.length === 0 ? (
        <p className="text-sm text-muted-foreground">কোনো নোট নেই।</p>
      ) : (
        <div className="space-y-3">
          {notes.map((n: any) => <NoteCard key={n.id} note={n} onSaved={refresh} />)}
        </div>
      )}
    </div>
  );
}
