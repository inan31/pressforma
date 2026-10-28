// Several written notes kept inside one text field (joined by a marker line), styled like Notes page "লিখিত নোট".
import { useState } from "react";
import { ArrowDown, ArrowUp, Copy, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import Linkify from "@/components/Linkify";
import { joinNotes, splitNotes } from "@/lib/writtenNotes";

export default function WrittenNotes({ value, onChange, bn, title }: { value: string; onChange: (next: string) => void; bn: boolean; title?: string }) {
  const list = splitNotes(value);
  const [writing, setWriting] = useState(false);
  const [draft, setDraft] = useState("");
  const [editIdx, setEditIdx] = useState<number | null>(null);
  const [editBody, setEditBody] = useState("");
  const save = (next: string[]) => onChange(joinNotes(next));
  const move = (i: number, d: number) => { const j = i + d; if (j < 0 || j >= list.length) return; const n = [...list]; [n[i], n[j]] = [n[j], n[i]]; save(n); };

  return (
    <section className="rounded-lg border-2 border-accent/50 bg-accent/5 p-3">
      <div className="mb-3 flex items-center gap-2">
        <h3 className="mr-auto text-sm font-bold">{title ?? (bn ? "লিখিত নোট" : "Written notes")} <span className="rounded-full bg-muted px-2 py-0.5 text-xs">{list.length}</span></h3>
        {!writing && <Button size="sm" type="button" onClick={() => setWriting(true)}><Plus className="mr-1 h-4 w-4" />{bn ? "নতুন নোট" : "New note"}</Button>}
      </div>
      {writing && <div className="mb-3 space-y-2">
        <Textarea data-no-tx autoFocus rows={5} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={bn ? "এখানে লিখুন..." : "Write here..."} />
        <div className="flex gap-2">
          <Button size="sm" type="button" onClick={() => { if (!draft.trim()) return; save([...list, draft.trim()]); setDraft(""); setWriting(false); }}>{bn ? "সেভ" : "Save"}</Button>
          <Button size="sm" type="button" variant="outline" onClick={() => { setWriting(false); setDraft(""); }}>{bn ? "বাতিল" : "Cancel"}</Button>
        </div>
      </div>}
      {list.length ? <div className="space-y-2">{list.map((body, i) => (
        <div key={i} className="rounded-lg border-2 border-border bg-card p-3">
          {editIdx === i ? <div className="space-y-2">
            <Textarea data-no-tx rows={6} value={editBody} onChange={(e) => setEditBody(e.target.value)} />
            <div className="flex gap-2">
              <Button size="sm" type="button" onClick={() => { const n = [...list]; n[i] = editBody.trim(); save(n.filter(Boolean)); setEditIdx(null); }}>{bn ? "সেভ" : "Save"}</Button>
              <Button size="sm" type="button" variant="outline" onClick={() => setEditIdx(null)}>{bn ? "বাতিল" : "Cancel"}</Button>
            </div>
          </div> : <>
            <p data-no-tx className="whitespace-pre-wrap break-words text-sm leading-relaxed"><Linkify text={body} /></p>
            <div className="mt-3 flex items-center justify-end gap-1 border-t border-border pt-2">
              <Button size="icon" type="button" variant="ghost" data-ro-ok onClick={() => { void navigator.clipboard.writeText(body); toast.success(bn ? "কপি হয়েছে" : "Copied"); }} aria-label="Copy"><Copy className="h-4 w-4" /></Button>
              <Button size="icon" type="button" variant="ghost" onClick={() => move(i, -1)} aria-label="Up"><ArrowUp className="h-4 w-4" /></Button>
              <Button size="icon" type="button" variant="ghost" onClick={() => move(i, 1)} aria-label="Down"><ArrowDown className="h-4 w-4" /></Button>
              <Button size="icon" type="button" variant="ghost" onClick={() => { setEditIdx(i); setEditBody(body); }} aria-label="Edit"><Pencil className="h-4 w-4" /></Button>
              <Button size="icon" type="button" variant="ghost" className="text-destructive" onClick={() => { if (window.confirm(bn ? "এই নোট মুছবেন?" : "Delete this note?")) save(list.filter((_, k) => k !== i)); }} aria-label="Delete"><Trash2 className="h-4 w-4" /></Button>
            </div>
          </>}
        </div>
      ))}</div> : <p className="py-4 text-center text-sm text-muted-foreground">{bn ? "কোনো লিখিত নোট নেই" : "No written notes"}</p>}
    </section>
  );
}
