// Edit / create a Press Tray product preset.

import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Preset } from "@/lib/combo/presets";
import NumField from "@/components/ui/NumField";

const COLOR_CHOICES = ["#7c3aed", "#f59e0b", "#06b6d4", "#ec4899", "#10b981", "#ef4444", "#3b82f6", "#8b5cf6"];

export function EditPresetDialog({
  open,
  onOpenChange,
  preset,
  onSave,
  onDelete,
  bn,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  preset: Preset | null; // null = create new
  onSave: (p: Preset) => void;
  onDelete?: (id: string) => void;
  bn: boolean;
}) {
  const [form, setForm] = useState<Preset>(() => preset ?? blankPreset());

  useEffect(() => {
    setForm(preset ?? blankPreset());
  }, [preset, open]);

  function save() {
    if (!form.nameBn && !form.nameEn) return;
    onSave({
      ...form,
      nameBn: form.nameBn || form.nameEn,
      nameEn: form.nameEn || form.nameBn,
      pieceW: Math.max(0.1, Number(form.pieceW) || 0.1),
      pieceH: Math.max(0.1, Number(form.pieceH) || 0.1),
      defaultQty: Math.max(1, Number(form.defaultQty) || 1),
    });
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={bn ? "font-bn" : ""}>
        <DialogHeader>
          <DialogTitle>
            {preset
              ? bn ? "পণ্য সম্পাদনা" : "Edit product"
              : bn ? "নতুন পণ্য" : "New product"}
          </DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2 grid grid-cols-2 gap-2">
            <div>
              <Label className="text-xs">{bn ? "নাম (বাংলা)" : "Name (Bn)"}</Label>
              <Input value={form.nameBn} onChange={(e) => setForm({ ...form, nameBn: e.target.value })} />
            </div>
            <div>
              <Label className="text-xs">{bn ? "নাম (English)" : "Name (En)"}</Label>
              <Input value={form.nameEn} onChange={(e) => setForm({ ...form, nameEn: e.target.value })} />
            </div>
          </div>
          <div>
            <Label className="text-xs">{bn ? "প্রস্থ (ইঞ্চি)" : "Width (in)"}</Label>
            <NumField  step="0.25" value={form.pieceW}
              onChange={(e) => setForm({ ...form, pieceW: Number(e.target.value) })} />
          </div>
          <div>
            <Label className="text-xs">{bn ? "উচ্চতা (ইঞ্চি)" : "Height (in)"}</Label>
            <NumField  step="0.25" value={form.pieceH}
              onChange={(e) => setForm({ ...form, pieceH: Number(e.target.value) })} />
          </div>
          <div>
            <Label className="text-xs">{bn ? "ডিফল্ট পরিমাণ" : "Default qty"}</Label>
            <NumField  value={form.defaultQty}
              onChange={(e) => setForm({ ...form, defaultQty: Number(e.target.value) })} />
          </div>
          <div>
            <Label className="text-xs">{bn ? "ইমোজি" : "Emoji"}</Label>
            <Input maxLength={4} value={form.emoji}
              onChange={(e) => setForm({ ...form, emoji: e.target.value })} />
          </div>
          <div className="col-span-2">
            <Label className="text-xs">{bn ? "রং" : "Color"}</Label>
            <div className="flex gap-2 mt-1">
              {COLOR_CHOICES.map((c) => (
                <button key={c} type="button" onClick={() => setForm({ ...form, color: c })}
                  className="h-7 w-7 rounded-full border-2"
                  style={{ background: c, borderColor: form.color === c ? "hsl(var(--foreground))" : "transparent" }} />
              ))}
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-2">
          {preset && onDelete && (
            <button
              onClick={() => { onDelete(preset.id); onOpenChange(false); }}
              className="text-sm text-destructive hover:underline mr-auto"
            >
              {bn ? "মুছুন" : "Delete"}
            </button>
          )}
          <button
            onClick={() => onOpenChange(false)}
            className="rounded border border-border px-3 py-1.5 text-sm"
          >
            {bn ? "বাতিল" : "Cancel"}
          </button>
          <button
            onClick={save}
            className="rounded bg-primary text-primary-foreground px-3 py-1.5 text-sm font-semibold"
          >
            {bn ? "সংরক্ষণ" : "Save"}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function blankPreset(): Preset {
  return {
    id: `custom-${Date.now()}`,
    nameBn: "",
    nameEn: "",
    emoji: "📦",
    pieceW: 4,
    pieceH: 6,
    defaultQty: 500,
    color: COLOR_CHOICES[0],
  };
}
