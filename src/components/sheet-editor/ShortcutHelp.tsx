// Phase 4 — Keyboard shortcut help modal.

import * as React from "react";
import { X, Keyboard } from "lucide-react";

interface Props {
  open: boolean;
  onClose: () => void;
  bn: boolean;
}

const ROWS_BN: Array<[string, string]> = [
  ["Ctrl + Z", "আনডু"],
  ["Ctrl + Shift + Z / Ctrl + Y", "রিডু"],
  ["Delete / Backspace", "নির্বাচিত পিস মুছুন"],
  ["R", "ঘোরান (90°)"],
  ["D", "অনুলিপি"],
  ["L", "লক / আনলক"],
  ["Arrow keys", "১/৮ ইঞ্চি সরান"],
  ["Shift + Arrow", "১/২ ইঞ্চি সরান"],
  ["Ctrl + A", "সব নির্বাচন"],
  ["Esc", "নির্বাচন বাতিল"],
  ["Shift + Click", "একাধিক নির্বাচন"],
  ["Drag empty area", "র‍্যাবার-ব্যান্ড নির্বাচন"],
  ["?", "এই সাহায্য খুলুন"],
];

const ROWS_EN: Array<[string, string]> = [
  ["Ctrl + Z", "Undo"],
  ["Ctrl + Shift + Z / Ctrl + Y", "Redo"],
  ["Delete / Backspace", "Delete selected"],
  ["R", "Rotate 90°"],
  ["D", "Duplicate"],
  ["L", "Lock / unlock"],
  ["Arrow keys", "Nudge 1/8 inch"],
  ["Shift + Arrow", "Nudge 1/2 inch"],
  ["Ctrl + A", "Select all"],
  ["Esc", "Deselect"],
  ["Shift + Click", "Add to selection"],
  ["Drag empty area", "Rubber-band select"],
  ["?", "Open this help"],
];

export default function ShortcutHelp({ open, onClose, bn }: Props) {
  if (!open) return null;
  const rows = bn ? ROWS_BN : ROWS_EN;
  return (
    <div className="fixed inset-0 z-50 bg-black/50 grid place-items-center p-4" onClick={onClose}>
      <div
        className="bg-background border border-border rounded-lg shadow-2xl max-w-md w-full"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          <div className="flex items-center gap-2">
            <Keyboard className="h-4 w-4 text-primary" />
            <h3 className="font-semibold text-sm">
              {bn ? "কিবোর্ড শর্টকাট" : "Keyboard shortcuts"}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="grid h-7 w-7 place-items-center rounded text-muted-foreground hover:bg-muted"
          ><X className="h-4 w-4" /></button>
        </div>
        <div className="p-4">
          <table className="w-full text-xs">
            <tbody>
              {rows.map(([k, v]) => (
                <tr key={k} className="border-b border-border/50 last:border-0">
                  <td className="py-1.5 pr-3">
                    <kbd className="inline-block px-1.5 py-0.5 rounded border border-border bg-muted font-mono text-[10px]">{k}</kbd>
                  </td>
                  <td className="py-1.5 text-muted-foreground">{v}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
