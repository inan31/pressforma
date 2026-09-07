// Stage 5 — local-first persistence for custom quotations.
import type { QuotationData } from "./index";
import { quotationTotals } from "./index";

const KEY = "pf.quotations.v1";

export type QuoteStage = "draft" | "final";

export type SavedQuotation = {
  id: string;
  data: QuotationData;
  grandTotal: number;
  /** Draft = still being worked on, Final = confirmed quotation. */
  status: QuoteStage;
  createdAt: string;
  updatedAt: string;
};

function readAll(): SavedQuotation[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeAll(items: SavedQuotation[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(KEY, JSON.stringify(items));
  } catch {
    /* ignore quota */
  }
}

function makeId(): string {
  return `qn_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function listQuotations(
  query?: string,
  status?: QuoteStage | "all",
): SavedQuotation[] {
  const all = readAll()
    .map((it) => ({ ...it, status: it.status ?? "draft" }))
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .filter((it) => !status || status === "all" || it.status === status);
  const q = (query ?? "").trim().toLowerCase();
  if (!q) return all;
  return all.filter((it) => {
    const d = it.data;
    return (
      (d.number || "").toLowerCase().includes(q) ||
      (d.client.name || "").toLowerCase().includes(q) ||
      (d.client.company || "").toLowerCase().includes(q) ||
      (d.client.phone || "").toLowerCase().includes(q)
    );
  });
}

export function loadQuotation(id: string): SavedQuotation | null {
  return readAll().find((it) => it.id === id) ?? null;
}

export function saveQuotation(
  data: QuotationData,
  existingId?: string,
  status: QuoteStage = "draft",
): SavedQuotation {
  const now = new Date().toISOString();
  const all = readAll();
  const grandTotal = quotationTotals(data).grand;
  if (existingId) {
    const idx = all.findIndex((it) => it.id === existingId);
    if (idx !== -1) {
      const next: SavedQuotation = {
        ...all[idx],
        data,
        grandTotal,
        status,
        updatedAt: now,
      };
      all[idx] = next;
      writeAll(all);
      return next;
    }
  }
  // also dedupe by quotation number if present
  const byNumber = data.number
    ? all.findIndex((it) => it.data.number === data.number)
    : -1;
  if (byNumber !== -1) {
    const next: SavedQuotation = {
      ...all[byNumber],
      data,
      grandTotal,
      status,
      updatedAt: now,
    };
    all[byNumber] = next;
    writeAll(all);
    return next;
  }
  const created: SavedQuotation = {
    id: makeId(),
    data,
    grandTotal,
    status,
    createdAt: now,
    updatedAt: now,
  };
  all.push(created);
  writeAll(all);
  return created;
}

export function deleteQuotation(id: string): boolean {
  const all = readAll();
  const next = all.filter((it) => it.id !== id);
  if (next.length === all.length) return false;
  writeAll(next);
  return true;
}
