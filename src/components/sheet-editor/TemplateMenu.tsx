// Phase 3 — saved layout menu (save / load / delete).

import * as React from "react";
import { Bookmark, Save, Trash2, Download, ChevronDown, AlertTriangle } from "lucide-react";
import { listTemplates, saveTemplate, deleteTemplate } from "@/lib/sheet-editor/templates";
import type { SheetState, SheetTemplate } from "@/lib/sheet-editor/types";

interface Props {
  state: SheetState;
  sheetW: number;
  sheetH: number;
  gripper: number;
  onLoad: (tpl: SheetTemplate) => void;
  bn: boolean;
}

export default function TemplateMenu({ state, sheetW, sheetH, gripper, onLoad, bn }: Props) {
  const [open, setOpen] = React.useState(false);
  const [templates, setTemplates] = React.useState<SheetTemplate[]>([]);
  const [saveMode, setSaveMode] = React.useState(false);
  const [name, setName] = React.useState("");
  const ref = React.useRef<HTMLDivElement | null>(null);

  const refresh = () => setTemplates(listTemplates());
  React.useEffect(() => {
    if (open) refresh();
  }, [open]);

  React.useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("mousedown", onDown);
    return () => window.removeEventListener("mousedown", onDown);
  }, [open]);

  const handleSave = () => {
    saveTemplate(name, sheetW, sheetH, gripper, state);
    setName("");
    setSaveMode(false);
    refresh();
  };

  const handleLoad = (t: SheetTemplate) => {
    if (state.placements.length > 0) {
      if (!window.confirm(bn ? "বর্তমান লেআউট প্রতিস্থাপন করব?" : "Replace current layout?")) return;
    }
    onLoad(t);
    setOpen(false);
  };

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1 h-7 px-2 rounded text-muted-foreground hover:text-foreground hover:bg-muted text-[11px] font-medium transition"
        title={bn ? "টেমপ্লেট" : "Templates"}
      >
        <Bookmark className="h-3.5 w-3.5" />
        <ChevronDown className="h-3 w-3" />
      </button>
      {open && (
        <div className="absolute z-30 right-0 mt-1 w-64 rounded-md border border-border bg-popover shadow-lg p-2 space-y-2">
          {!saveMode ? (
            <button
              type="button"
              onClick={() => { setSaveMode(true); setName(""); }}
              disabled={state.placements.length === 0}
              className="w-full flex items-center gap-1.5 rounded bg-primary text-primary-foreground px-2 py-1 text-[11px] font-semibold disabled:opacity-40"
            >
              <Save className="h-3 w-3" />
              {bn ? "বর্তমান সেভ করুন" : "Save current"}
            </button>
          ) : (
            <div className="space-y-1.5">
              <input
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") handleSave(); if (e.key === "Escape") setSaveMode(false); }}
                placeholder={bn ? "নাম দিন" : "Template name"}
                className="w-full rounded border border-border bg-background px-2 py-1 text-[11px]"
              />
              <div className="flex gap-1">
                <button onClick={handleSave} className="flex-1 rounded bg-primary text-primary-foreground px-2 py-1 text-[11px] font-semibold">
                  {bn ? "সেভ" : "Save"}
                </button>
                <button onClick={() => setSaveMode(false)} className="rounded border border-border px-2 py-1 text-[11px]">
                  {bn ? "বাতিল" : "Cancel"}
                </button>
              </div>
            </div>
          )}

          <div className="border-t border-border pt-1.5 max-h-64 overflow-y-auto">
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground px-1 mb-1">
              {bn ? "সেভড টেমপ্লেট" : "Saved"} ({templates.length})
            </div>
            {templates.length === 0 ? (
              <div className="text-[10px] text-muted-foreground px-1 py-2">
                {bn ? "কিছু নেই" : "None yet"}
              </div>
            ) : (
              <ul className="space-y-0.5">
                {templates.map((t) => {
                  const mismatch = t.sheetW !== sheetW || t.sheetH !== sheetH;
                  return (
                    <li key={t.id} className="group flex items-center gap-1 rounded hover:bg-muted px-1 py-1">
                      <button
                        type="button"
                        onClick={() => handleLoad(t)}
                        className="flex-1 min-w-0 text-left flex items-center gap-1.5"
                      >
                        <Download className="h-3 w-3 text-muted-foreground shrink-0" />
                        <div className="min-w-0">
                          <div className="text-[11px] font-semibold truncate">{t.name}</div>
                          <div className="text-[9px] text-muted-foreground font-mono flex items-center gap-1">
                            {t.sheetW}×{t.sheetH}″ · {t.placements.length} pcs
                            {mismatch && (
                              <span className="text-amber-600 inline-flex items-center gap-0.5">
                                <AlertTriangle className="h-2.5 w-2.5" />
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => { if (window.confirm(bn ? "মুছে ফেলব?" : "Delete?")) { deleteTemplate(t.id); refresh(); } }}
                        className="grid h-5 w-5 place-items-center rounded text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
