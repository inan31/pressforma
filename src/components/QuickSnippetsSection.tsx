import { useState, useMemo } from "react";
import { Copy, Check, StickyNote, Search } from "lucide-react";
import { useQuickSnippets } from "@/hooks/useQuickSnippets";
import { toast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import ShareMenu from "@/components/ShareMenu";

const QuickSnippetsSection = () => {
  const { data: snippets = [], isLoading } = useQuickSnippets();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("all");

  const categories = useMemo(() => {
    const set = new Set<string>();
    snippets.forEach((s) => s.category && set.add(s.category));
    return Array.from(set);
  }, [snippets]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return snippets.filter((s) => {
      if (activeCategory !== "all" && s.category !== activeCategory) return false;
      if (!q) return true;
      return (
        s.title.toLowerCase().includes(q) ||
        s.content.toLowerCase().includes(q) ||
        (s.category || "").toLowerCase().includes(q)
      );
    });
  }, [snippets, query, activeCategory]);

  const handleCopy = async (id: string, content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedId(id);
      toast({ title: "কপি হয়েছে!", description: "টেক্সট ক্লিপবোর্ডে কপি হয়েছে।" });
      setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1500);
    } catch {
      toast({ title: "কপি করা যায়নি", variant: "destructive" });
    }
  };

  if (isLoading) return null;
  if (snippets.length === 0) return null;

  return (
    <section className="bg-card border border-border rounded-xl p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3 flex-wrap mb-3">
        <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
          <StickyNote className="h-4 w-4 text-primary" />
          কুইক নোট / Snippets
        </h2>
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="খুঁজুন..."
            className="pl-7 h-8 text-xs"
          />
        </div>
      </div>

      {categories.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-3">
          <button
            onClick={() => setActiveCategory("all")}
            className={`text-[11px] px-2.5 py-1 rounded-full border transition-colors ${
              activeCategory === "all"
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-background text-muted-foreground border-border hover:border-primary/40"
            }`}
          >
            সব
          </button>
          {categories.map((c) => (
            <button
              key={c}
              onClick={() => setActiveCategory(c)}
              className={`text-[11px] px-2.5 py-1 rounded-full border transition-colors ${
                activeCategory === c
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-background text-muted-foreground border-border hover:border-primary/40"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="text-xs text-muted-foreground py-6 text-center">কোনো snippet পাওয়া যায়নি।</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filtered.map((s) => {
            const copied = copiedId === s.id;
            return (
              <div
                key={s.id}
                className="bg-background border border-border rounded-lg p-3 flex flex-col gap-2 hover:border-primary/40 transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-foreground truncate">{s.title}</h3>
                    {s.category && (
                      <span className="text-[10px] text-muted-foreground">{s.category}</span>
                    )}
                  </div>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <ShareMenu text={s.content} subject={s.title} />
                    <button
                      onClick={() => handleCopy(s.id, s.content)}
                      className={`flex items-center gap-1 text-[11px] font-medium px-2 py-1 rounded-md border transition-colors ${
                        copied
                          ? "bg-green-100 border-green-300 text-green-700"
                          : "bg-muted border-border text-foreground hover:bg-muted/70"
                      }`}
                    >
                      {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                      {copied ? "Copied" : "Copy"}
                    </button>
                  </div>
                </div>
                <pre className="text-xs text-muted-foreground whitespace-pre-wrap font-sans bg-muted/40 rounded-md p-2 max-h-32 overflow-y-auto leading-relaxed">
                  {s.content}
                </pre>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};

export default QuickSnippetsSection;
