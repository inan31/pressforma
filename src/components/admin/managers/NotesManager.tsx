import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, Plus, Trash2, Save, Copy, Share2, CheckSquare, Square } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import LinkedText from "./LinkedText";
import { extractLinks } from "@/utils/extractLinks";
import { shareNative, joinShareText } from "@/utils/share";

interface Props { productId: string | undefined; }

type DraftNote = { id: string; content: string; updated_at: string; isDraft: true };
type Note = { id: string; content: string; updated_at: string; isDraft?: false };

function NoteCard({ note, productId, userId, onRemoveDraft, onSaved, selected, onToggleSelect }: {
  note: Note | DraftNote;
  productId: string;
  userId: string | undefined;
  onRemoveDraft: (id: string) => void;
  onSaved: () => void;
  selected: boolean;
  onToggleSelect: () => void;
}) {
  const [content, setContent] = useState(note.content || "");
  const [saving, setSaving] = useState(false);
  const isDraft = (note as DraftNote).isDraft === true;
  const dirty = content !== (note.content || "");

  const save = async () => {
    if (!content.trim() && isDraft) { toast.error("নোট খালি"); return; }
    setSaving(true);
    if (isDraft) {
      const { error } = await supabase.from("product_internal_notes").insert({
        product_id: productId, content, updated_by: userId || null,
      });
      setSaving(false);
      if (error) return toast.error(error.message);
      toast.success("নোট সেভ হয়েছে"); onRemoveDraft(note.id); onSaved();
    } else {
      const { error } = await supabase.from("product_internal_notes")
        .update({ content, updated_at: new Date().toISOString() }).eq("id", note.id);
      setSaving(false);
      if (error) return toast.error(error.message);
      toast.success("সেভ হয়েছে"); onSaved();
    }
  };

  const del = async () => {
    if (isDraft) { onRemoveDraft(note.id); return; }
    if (!confirm("ডিলিট?")) return;
    await supabase.from("product_internal_notes").delete().eq("id", note.id);
    onSaved();
  };

  const share = async () => {
    if (!content.trim()) return toast.error("খালি");
    await shareNative({ text: content });
  };

  return (
    <div className={`border rounded-lg p-3 space-y-2 ${isDraft ? "bg-primary/5 border-primary/40" : "bg-card"}`}>
      <div className="flex items-start gap-2">
        {!isDraft && (
          <button onClick={onToggleSelect} className="mt-1 shrink-0" title="Select">
            {selected ? <CheckSquare className="h-4 w-4 text-primary" /> : <Square className="h-4 w-4 text-muted-foreground" />}
          </button>
        )}
        <Textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          rows={6}
          className="font-mono text-sm flex-1"
          placeholder={isDraft ? "নতুন নোট লিখুন..." : ""}
          autoFocus={isDraft}
        />
      </div>
      {extractLinks(content).length > 0 && (
        <div className="text-sm p-2 rounded-md bg-muted/50 border">
          <LinkedText text={content} />
        </div>
      )}
      <div className="flex items-center justify-between flex-wrap gap-1">
        <span className="text-[10px] text-muted-foreground">
          {isDraft ? "Draft (সেভ করুন)" : new Date(note.updated_at).toLocaleString("bn-BD")}
        </span>
        <div className="flex gap-1">
          <Button size="sm" variant="ghost" className="h-8 px-2 text-xs text-primary" onClick={share} title="Share">
            <Share2 className="h-3.5 w-3.5 mr-1" /> Share
          </Button>
          <Button
            size="sm" variant="ghost" className="h-8 px-2 text-xs"
            onClick={async () => {
              if (!content.trim()) return toast.error("খালি");
              try { await navigator.clipboard.writeText(content); toast.success("কপি হয়েছে"); }
              catch { toast.error("কপি ব্যর্থ"); }
            }}
            title="কপি"
          >
            <Copy className="h-3.5 w-3.5 mr-1" /> কপি
          </Button>
          <Button size="sm" variant={isDraft ? "default" : "outline"} onClick={save} disabled={(!dirty && !isDraft) || saving}>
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
  const [drafts, setDrafts] = useState<DraftNote[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const { data: notes = [], isLoading } = useQuery({
    queryKey: ["notes", productId],
    enabled: !!productId,
    queryFn: async () => {
      const { data } = await supabase
        .from("product_internal_notes")
        .select("*")
        .eq("product_id", productId!)
        .order("created_at", { ascending: true });
      return data || [];
    },
  });

  if (!productId) return <p className="text-sm text-muted-foreground">প্রথমে প্রোডাক্ট সেভ করুন।</p>;

  const refresh = () => qc.invalidateQueries({ queryKey: ["notes", productId] });
  const addDraft = () => {
    setDrafts((prev) => [...prev, {
      id: `draft-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      content: "", updated_at: new Date().toISOString(), isDraft: true,
    }]);
  };
  const removeDraft = (id: string) => setDrafts((prev) => prev.filter((d) => d.id !== id));

  const toggleSel = (id: string) => setSelected((prev) => {
    const n = new Set(prev); if (n.has(id)) n.delete(id); else n.add(id); return n;
  });

  const shareAll = async () => {
    const text = joinShareText((notes as Note[]).map((n) => n.content));
    if (!text) return toast.error("কোনো নোট নেই");
    await shareNative({ text });
  };
  const shareSelected = async () => {
    const items = (notes as Note[]).filter((n) => selected.has(n.id));
    const text = joinShareText(items.map((n) => n.content));
    if (!text) return;
    await shareNative({ text });
  };

  const combined: (Note | DraftNote)[] = [...(notes as Note[]), ...drafts];

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 flex-wrap">
        <Button size="sm" variant="outline" onClick={addDraft}>
          <Plus className="h-4 w-4 mr-1" /> নতুন নোট
        </Button>
        {notes.length > 0 && (
          <Button size="sm" variant="outline" className="text-primary" onClick={shareAll}>
            <Share2 className="h-4 w-4 mr-1" /> Share All ({notes.length})
          </Button>
        )}
      </div>

      {selected.size > 0 && (
        <div className="flex items-center justify-between gap-2 bg-primary/10 border border-primary/30 rounded-lg p-2">
          <span className="text-xs font-semibold text-primary">{selected.size} টা সিলেক্টেড</span>
          <div className="flex gap-1.5">
            <Button size="sm" variant="default" onClick={shareSelected}>
              <Share2 className="h-3.5 w-3.5 mr-1" /> Selected Share
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())}>Clear</Button>
          </div>
        </div>
      )}

      {isLoading ? (
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      ) : combined.length === 0 ? (
        <p className="text-sm text-muted-foreground">কোনো নোট নেই।</p>
      ) : (
        <div className="space-y-3">
          {combined.map((n) => (
            <NoteCard
              key={n.id}
              note={n}
              productId={productId}
              userId={user?.id}
              onRemoveDraft={removeDraft}
              onSaved={refresh}
              selected={selected.has(n.id)}
              onToggleSelect={() => toggleSel(n.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
