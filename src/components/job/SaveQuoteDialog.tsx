// Stage 9 — save / update quote dialog.
import { useEffect, useState } from "react";
import { Save, X } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  bn: boolean;
  initial?: { customerName: string; customerPhone: string; notes?: string };
  isUpdate?: boolean;
  onSubmit: (data: { customerName: string; customerPhone: string; notes?: string }) => void;
}

export default function SaveQuoteDialog({
  open,
  onOpenChange,
  bn,
  initial,
  isUpdate,
  onSubmit,
}: Props) {
  const [name, setName] = useState(initial?.customerName ?? "");
  const [phone, setPhone] = useState(initial?.customerPhone ?? "");
  const [notes, setNotes] = useState(initial?.notes ?? "");

  useEffect(() => {
    if (open) {
      setName(initial?.customerName ?? "");
      setPhone(initial?.customerPhone ?? "");
      setNotes(initial?.notes ?? "");
    }
  }, [open, initial]);

  if (!open) return null;

  const submit = () => {
    if (!name.trim()) {
      toast.error(bn ? "নাম লিখুন" : "Customer name required");
      return;
    }
    onSubmit({ customerName: name.trim(), customerPhone: phone.trim(), notes: notes.trim() || undefined });
    onOpenChange(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm grid place-items-center p-4 animate-in fade-in"
      onClick={() => onOpenChange(false)}
    >
      <div
        className="w-full max-w-md rounded-xl border-2 border-primary/30 bg-background p-5 shadow-2xl space-y-4 animate-in slide-in-from-bottom-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2">
            <div className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-primary-foreground">
              <Save className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold">
                {isUpdate
                  ? bn ? "কোটেশন আপডেট" : "Update Quote"
                  : bn ? "কোটেশন সেভ করুন" : "Save Quote"}
              </h2>
              <p className="text-[10px] text-muted-foreground">
                {bn ? "পরে গ্রাহকের জন্য খুঁজে পাবেন" : "Find it later by customer"}
              </p>
            </div>
          </div>
          <button
            onClick={() => onOpenChange(false)}
            className="grid h-7 w-7 place-items-center rounded text-muted-foreground hover:text-foreground hover:bg-muted transition"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3">
          <Field label={bn ? "গ্রাহকের নাম" : "Customer name"}>
            <input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={bn ? "যেমন: রহিম এন্টারপ্রাইজ" : "e.g. Rahim Enterprise"}
              className={inputCls}
              onKeyDown={(e) => e.key === "Enter" && submit()}
            />
          </Field>
          <Field label={bn ? "ফোন" : "Phone"}>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="01XXXXXXXXX"
              inputMode="tel"
              className={cn(inputCls, "font-mono")}
              onKeyDown={(e) => e.key === "Enter" && submit()}
            />
          </Field>
          <Field label={bn ? "নোট (ঐচ্ছিক)" : "Notes (optional)"}>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              placeholder={bn ? "বিশেষ নির্দেশনা..." : "Special instructions..."}
              className={cn(inputCls, "resize-none")}
            />
          </Field>
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-border">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="rounded-md border border-border bg-background px-3 py-1.5 text-xs font-semibold hover:bg-muted"
          >
            {bn ? "বাতিল" : "Cancel"}
          </button>
          <button
            type="button"
            onClick={submit}
            className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
          >
            <Save className="h-3.5 w-3.5" />
            {isUpdate ? bn ? "আপডেট" : "Update" : bn ? "সেভ" : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
}

const inputCls =
  "w-full rounded-md border border-border bg-background px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">
        {label}
      </span>
      {children}
    </label>
  );
}
