// Edit Press Tray paper-size library.

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Paper } from "@/lib/tray/storage";

export function EditPapersDialog({
  open, onOpenChange, papers, onSave, onReset, bn,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  papers: Paper[];
  onSave: (next: Paper[]) => void;
  onReset: () => void;
  bn: boolean;
}) {
  const [draft, setDraft] = useState<Paper[]>(papers);

  function add() {
    setDraft((d) => [...d, { id: `p-${Date.now()}`, w: 20, h: 30, label: bn ? "নতুন কাগজ" : "New paper" }]);
  }
  function update(i: number, patch: Partial<Paper>) {
    setDraft((d) => d.map((p, j) => (i === j ? { ...p, ...patch } : p)));
  }
  function remove(i: number) {
    setDraft((d) => (d.length <= 1 ? d : d.filter((_, j) => j !== i)));
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={bn ? "font-bn max-w-lg" : "max-w-lg"}>
        <DialogHeader>
          <DialogTitle>{bn ? "কাগজের সাইজ সম্পাদনা" : "Edit paper sizes"}</DialogTitle>
        </DialogHeader>

        <div className="space-y-2 max-h-[50vh] overflow-y-auto">
          {draft.map((p, i) => (
            <div key={p.id} className="flex items-end gap-2">
              <div className="flex-1">
                <Label className="text-xs">{bn ? "নাম" : "Label"}</Label>
                <Input value={p.label} onChange={(e) => update(i, { label: e.target.value })} className="h-8" />
              </div>
              <div className="w-20">
                <Label className="text-xs">W</Label>
                <Input type="number" step="0.5" value={p.w}
                  onChange={(e) => update(i, { w: Number(e.target.value) })} className="h-8" />
              </div>
              <div className="w-20">
                <Label className="text-xs">H</Label>
                <Input type="number" step="0.5" value={p.h}
                  onChange={(e) => update(i, { h: Number(e.target.value) })} className="h-8" />
              </div>
              <button onClick={() => remove(i)}
                className="h-8 w-8 grid place-items-center rounded border border-border text-muted-foreground hover:text-destructive">
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}
          <button onClick={add}
            className="w-full mt-2 flex items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-border py-2 text-sm text-muted-foreground hover:border-primary hover:text-primary">
            <Plus className="h-4 w-4" /> {bn ? "নতুন কাগজ" : "Add paper"}
          </button>
        </div>

        <DialogFooter className="gap-2 sm:gap-2">
          <button onClick={() => { onReset(); setDraft(papers); }}
            className="text-sm text-muted-foreground hover:underline mr-auto">
            {bn ? "ডিফল্টে ফেরান" : "Reset to default"}
          </button>
          <button onClick={() => onOpenChange(false)}
            className="rounded border border-border px-3 py-1.5 text-sm">
            {bn ? "বাতিল" : "Cancel"}
          </button>
          <button onClick={() => { onSave(draft); onOpenChange(false); }}
            className="rounded bg-primary text-primary-foreground px-3 py-1.5 text-sm font-semibold">
            {bn ? "সংরক্ষণ" : "Save"}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
