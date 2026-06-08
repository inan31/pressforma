// Phase 3 — saved layout templates in localStorage.

import type { SheetState, SheetTemplate } from "./types";

const KEY = "sheetEditor.templates";

export function listTemplates(): SheetTemplate[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

export function saveTemplate(
  name: string,
  sheetW: number,
  sheetH: number,
  gripper: number,
  state: SheetState,
): SheetTemplate {
  const tpl: SheetTemplate = {
    id: `tpl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: name.trim() || `Untitled ${new Date().toLocaleString()}`,
    sheetW, sheetH, gripper,
    products: state.products,
    placements: state.placements,
    createdAt: Date.now(),
  };
  const all = listTemplates();
  all.unshift(tpl);
  try { localStorage.setItem(KEY, JSON.stringify(all.slice(0, 50))); } catch {}
  return tpl;
}

export function deleteTemplate(id: string): void {
  const all = listTemplates().filter((t) => t.id !== id);
  try { localStorage.setItem(KEY, JSON.stringify(all)); } catch {}
}

export function loadTemplate(id: string): SheetTemplate | null {
  return listTemplates().find((t) => t.id === id) ?? null;
}
