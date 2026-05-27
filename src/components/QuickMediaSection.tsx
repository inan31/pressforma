import { useState, useMemo } from "react";
import { Images, Search, Download, Play, Mic, FileText, Send, CheckSquare, Square } from "lucide-react";
import { useQuickMediaGroups, useAllQuickMediaItems, type QuickMediaItem } from "@/hooks/useQuickMedia";
import { Input } from "@/components/ui/input";
import { downloadFromUrl } from "@/utils/downloadFile";
import { shareMediaToWhatsApp, openWhatsApp, getLastPhone, setLastPhone } from "@/utils/share";
import { toast } from "@/hooks/use-toast";

const TypeIcon = ({ type, className }: { type: string; className?: string }) => {
  if (type === "voice") return <Mic className={className} />;
  if (type === "video") return <Play className={className} />;
  if (type === "file") return <FileText className={className} />;
  return <Images className={className} />;
};

const ItemTile = ({ item, selected, onToggle }: { item: QuickMediaItem; selected: boolean; onToggle: () => void }) => {
  const filename = item.url.split("/").pop()?.split("?")[0];

  const handleDownload = () => downloadFromUrl(item.url, filename);

  const handleWA = async () => {
    const phone = prompt("WhatsApp number (optional, e.g. 01XXXXXXXXX):", getLastPhone()) ?? "";
    if (phone.trim()) setLastPhone(phone.trim());
    toast({ title: "Preparing share..." });
    await shareMediaToWhatsApp({
      urls: [{ url: item.url, filename }],
      text: item.caption || "",
      phone: phone.trim() || undefined,
    });
  };

  return (
    <div className="relative bg-background border border-border rounded-lg overflow-hidden group hover:border-primary/40 transition">
      <button
        onClick={onToggle}
        className="absolute top-1.5 left-1.5 z-10 p-1 rounded bg-background/90 border border-border shadow-sm"
        title="Select"
      >
        {selected ? <CheckSquare className="h-4 w-4 text-primary" /> : <Square className="h-4 w-4 text-muted-foreground" />}
      </button>

      <div className="aspect-square bg-muted flex items-center justify-center">
        {item.type === "image" ? (
          <img src={item.url} alt={item.caption || ""} className="w-full h-full object-cover" loading="lazy" />
        ) : item.type === "video" ? (
          <video src={item.url} className="w-full h-full object-cover" controls />
        ) : item.type === "voice" ? (
          <div className="p-3 w-full flex flex-col items-center gap-2">
            <Mic className="h-8 w-8 text-primary" />
            <audio src={item.url} controls className="w-full" />
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 text-muted-foreground">
            <FileText className="h-10 w-10" />
            <span className="text-[10px] truncate max-w-[120px]">{filename}</span>
          </div>
        )}
      </div>

      {item.caption && (
        <p className="px-2 pt-2 text-[11px] text-foreground line-clamp-2">{item.caption}</p>
      )}

      <div className="p-2 flex gap-1">
        <button
          onClick={handleWA}
          className="flex-1 flex items-center justify-center gap-1 text-[10px] font-medium px-1.5 py-1 rounded-md bg-green-600 hover:bg-green-700 text-white"
          title="Share to WhatsApp"
        >
          <Send className="h-3 w-3" /> WhatsApp
        </button>
        <button
          onClick={handleDownload}
          className="flex items-center gap-1 text-[10px] font-medium px-1.5 py-1 rounded-md bg-muted hover:bg-muted/70 text-foreground border border-border"
          title="Download"
        >
          <Download className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
};

const QuickMediaSection = () => {
  const { data: groups = [] } = useQuickMediaGroups();
  const { data: allItems = [] } = useAllQuickMediaItems();
  const [query, setQuery] = useState("");
  const [activeGroup, setActiveGroup] = useState<string>("all");
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allItems.filter((it) => {
      if (activeGroup !== "all" && it.group_id !== activeGroup) return false;
      if (!q) return true;
      return (it.caption || "").toLowerCase().includes(q);
    });
  }, [allItems, query, activeGroup]);

  const toggle = (id: string) => {
    setSelected((prev) => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id); else n.add(id);
      return n;
    });
  };

  const clearSel = () => setSelected(new Set());

  const shareSelected = async () => {
    const items = allItems.filter((i) => selected.has(i.id));
    if (!items.length) return;
    const phone = prompt("WhatsApp number (optional):", getLastPhone()) ?? "";
    if (phone.trim()) setLastPhone(phone.trim());
    const text = items.map((i) => i.caption).filter(Boolean).join("\n\n");
    toast({ title: `Preparing ${items.length} files...` });
    await shareMediaToWhatsApp({
      urls: items.map((i) => ({ url: i.url, filename: i.url.split("/").pop()?.split("?")[0] })),
      text,
      phone: phone.trim() || undefined,
    });
    clearSel();
  };

  const downloadSelected = () => {
    const items = allItems.filter((i) => selected.has(i.id));
    items.forEach((i, idx) => {
      setTimeout(() => downloadFromUrl(i.url, i.url.split("/").pop()?.split("?")[0]), idx * 300);
    });
  };

  if (groups.length === 0 && allItems.length === 0) return null;

  return (
    <section className="bg-card border border-border rounded-xl p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3 flex-wrap mb-3">
        <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
          <Images className="h-4 w-4 text-primary" />
          কুইক Media — ছবি, ভিডিও, ভয়েস
        </h2>
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="caption খুঁজুন..."
            className="pl-7 h-8 text-xs"
          />
        </div>
      </div>

      {groups.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-3">
          <button
            onClick={() => setActiveGroup("all")}
            className={`text-[11px] px-2.5 py-1 rounded-full border transition-colors ${
              activeGroup === "all"
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-background text-muted-foreground border-border hover:border-primary/40"
            }`}
          >
            সব ({allItems.length})
          </button>
          {groups.map((g) => {
            const count = allItems.filter((i) => i.group_id === g.id).length;
            return (
              <button
                key={g.id}
                onClick={() => setActiveGroup(g.id)}
                className={`text-[11px] px-2.5 py-1 rounded-full border transition-colors ${
                  activeGroup === g.id
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-background text-muted-foreground border-border hover:border-primary/40"
                }`}
              >
                {g.title} ({count})
              </button>
            );
          })}
        </div>
      )}

      {selected.size > 0 && (
        <div className="mb-3 flex items-center justify-between gap-2 bg-primary/10 border border-primary/30 rounded-lg p-2">
          <span className="text-xs font-semibold text-primary">{selected.size} টা সিলেক্টেড</span>
          <div className="flex gap-1.5">
            <button onClick={shareSelected} className="flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-md bg-green-600 hover:bg-green-700 text-white font-medium">
              <Send className="h-3 w-3" /> WhatsApp এ পাঠান
            </button>
            <button onClick={downloadSelected} className="flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-md bg-muted border border-border font-medium">
              <Download className="h-3 w-3" /> Download
            </button>
            <button onClick={clearSel} className="text-[11px] px-2.5 py-1 rounded-md border border-border">Clear</button>
          </div>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="text-xs text-muted-foreground py-6 text-center">কোনো media পাওয়া যায়নি।</div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
          {filtered.map((item) => (
            <ItemTile key={item.id} item={item} selected={selected.has(item.id)} onToggle={() => toggle(item.id)} />
          ))}
        </div>
      )}
    </section>
  );
};

export default QuickMediaSection;
