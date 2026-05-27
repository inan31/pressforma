import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2, Save, Loader2, GripVertical, Eye, EyeOff } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useQuickSnippets, type QuickSnippet } from "@/hooks/useQuickSnippets";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";

type Draft = Partial<QuickSnippet> & { _dirty?: boolean };

const SnippetsAdmin = () => {
  const qc = useQueryClient();
  const { data: snippets = [], isLoading } = useQuickSnippets(true);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  const getVal = <K extends keyof QuickSnippet>(s: QuickSnippet, key: K): QuickSnippet[K] => {
    const d = drafts[s.id];
    return (d && key in d ? (d as any)[key] : s[key]) as QuickSnippet[K];
  };

  const setVal = (id: string, patch: Partial<QuickSnippet>) =>
    setDrafts((p) => ({ ...p, [id]: { ...(p[id] || {}), ...patch, _dirty: true } }));

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["quick-snippets"] });
  };

  const handleAdd = async () => {
    const maxOrder = snippets.reduce((m, s) => Math.max(m, s.sort_order), -1);
    const { error } = await supabase
      .from("quick_snippets")
      .insert({ title: "নতুন Snippet", content: "", sort_order: maxOrder + 1, is_active: true });
    if (error) toast({ title: "যোগ করা যায়নি", description: error.message, variant: "destructive" });
    else invalidate();
  };

  const handleSave = async (s: QuickSnippet) => {
    const d = drafts[s.id];
    if (!d?._dirty) return;
    setSavingId(s.id);
    const { _dirty, ...patch } = d;
    const { error } = await supabase.from("quick_snippets").update(patch).eq("id", s.id);
    setSavingId(null);
    if (error) {
      toast({ title: "সেভ হয়নি", description: error.message, variant: "destructive" });
    } else {
      setDrafts((p) => {
        const c = { ...p };
        delete c[s.id];
        return c;
      });
      toast({ title: "সেভ হয়েছে" });
      invalidate();
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("এই snippet টা delete করবেন?")) return;
    const { error } = await supabase.from("quick_snippets").delete().eq("id", id);
    if (error) toast({ title: "Delete হয়নি", description: error.message, variant: "destructive" });
    else invalidate();
  };

  const handleToggleActive = async (s: QuickSnippet) => {
    const { error } = await supabase
      .from("quick_snippets")
      .update({ is_active: !s.is_active })
      .eq("id", s.id);
    if (error) toast({ title: "পরিবর্তন হয়নি", description: error.message, variant: "destructive" });
    else invalidate();
  };

  const handleMove = async (s: QuickSnippet, dir: -1 | 1) => {
    const idx = snippets.findIndex((x) => x.id === s.id);
    const swap = snippets[idx + dir];
    if (!swap) return;
    await supabase.from("quick_snippets").update({ sort_order: swap.sort_order }).eq("id", s.id);
    await supabase.from("quick_snippets").update({ sort_order: s.sort_order }).eq("id", swap.id);
    invalidate();
  };

  return (
    <div className="max-w-5xl mx-auto p-4 sm:p-6 space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-xl font-bold text-foreground">কুইক Snippets</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            পেমেন্ট, ব্যাংক, মেশিন ইনফো — যা বারবার কাস্টমার কে পাঠাতে হয়।
          </p>
        </div>
        <Button onClick={handleAdd} size="sm">
          <Plus className="h-4 w-4 mr-1" /> নতুন Snippet
        </Button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-10">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : snippets.length === 0 ? (
        <div className="bg-card border border-border rounded-xl p-8 text-center text-sm text-muted-foreground">
          এখনো কোনো snippet নেই। উপরের বাটন থেকে যোগ করুন।
        </div>
      ) : (
        <div className="space-y-3">
          {snippets.map((s, i) => {
            const dirty = !!drafts[s.id]?._dirty;
            const active = getVal(s, "is_active");
            return (
              <div
                key={s.id}
                className={`bg-card border rounded-xl p-3 sm:p-4 space-y-2 ${
                  active ? "border-border" : "border-border opacity-60"
                }`}
              >
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="flex flex-col -space-y-1">
                    <button
                      onClick={() => handleMove(s, -1)}
                      disabled={i === 0}
                      className="text-muted-foreground hover:text-foreground disabled:opacity-30 text-xs"
                    >
                      ▲
                    </button>
                    <button
                      onClick={() => handleMove(s, 1)}
                      disabled={i === snippets.length - 1}
                      className="text-muted-foreground hover:text-foreground disabled:opacity-30 text-xs"
                    >
                      ▼
                    </button>
                  </div>
                  <GripVertical className="h-4 w-4 text-muted-foreground" />
                  <Input
                    value={getVal(s, "title") || ""}
                    onChange={(e) => setVal(s.id, { title: e.target.value })}
                    placeholder="টাইটেল (যেমন: বিকাশ পেমেন্ট)"
                    className="flex-1 min-w-[180px] h-9 text-sm font-semibold"
                  />
                  <Input
                    value={getVal(s, "category") || ""}
                    onChange={(e) => setVal(s.id, { category: e.target.value })}
                    placeholder="ক্যাটাগরি (optional)"
                    className="w-40 h-9 text-xs"
                  />
                  <button
                    onClick={() => handleToggleActive(s)}
                    title={active ? "Hide করুন" : "Show করুন"}
                    className="p-2 rounded-md hover:bg-muted text-muted-foreground"
                  >
                    {active ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                  </button>
                  <Button
                    onClick={() => handleSave(s)}
                    disabled={!dirty || savingId === s.id}
                    size="sm"
                    variant={dirty ? "default" : "outline"}
                  >
                    {savingId === s.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <>
                        <Save className="h-3.5 w-3.5 mr-1" />
                        Save
                      </>
                    )}
                  </Button>
                  <button
                    onClick={() => handleDelete(s.id)}
                    className="p-2 rounded-md hover:bg-destructive/10 text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <Textarea
                  value={getVal(s, "content") || ""}
                  onChange={(e) => setVal(s.id, { content: e.target.value })}
                  placeholder="এখানে পুরো টেক্সট লিখুন — যেটা কাস্টমার কে কপি করে পাঠাবেন।"
                  rows={5}
                  className="text-sm font-mono"
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default SnippetsAdmin;
