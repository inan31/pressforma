// Stage 9 — local-first quote persistence.
// localStorage-backed (no auth infrastructure in the app yet). Schema mirrors
// the planned Supabase shape so swapping to cloud later is straightforward.

import type { SingleJob } from "@/components/job/SingleJobForm";
import type { CJob } from "@/components/combo/JobInputList";
import type { PaperKey } from "@/lib/brain/rates";
import type { FinishingRate } from "@/lib/job/finishing";
import type { JobMode } from "@/components/job/ModeToggle";
import { nextQuoteNumber } from "@/lib/job/pdfQuote";

export type QuoteStatus = "draft" | "sent" | "won" | "lost";

export interface SavedQuote {
  id: string;
  quoteNumber?: string;
  customerName: string;
  customerPhone: string;
  notes?: string;
  mode: JobMode;
  single?: SingleJob;
  multi?: CJob[];
  paperKey: PaperKey;
  sheetId: string;
  variantId: string;
  markupPct: number;
  finishingRatesSnapshot: FinishingRate[];
  subtotal: number;
  grandTotal: number;
  status: QuoteStatus;
  createdAt: string;
  updatedAt: string;
}

const KEY = "pf.job.quotes";

function readAll(): SavedQuote[] {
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

function writeAll(quotes: SavedQuote[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(KEY, JSON.stringify(quotes));
  } catch {}
}

function makeId(): string {
  return `q_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function listQuotes(filters?: {
  query?: string;
  status?: QuoteStatus | "all";
}): SavedQuote[] {
  const all = readAll().sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  );
  const q = (filters?.query ?? "").trim().toLowerCase();
  const status = filters?.status ?? "all";
  return all.filter((qt) => {
    if (status !== "all" && qt.status !== status) return false;
    if (!q) return true;
    return (
      qt.customerName.toLowerCase().includes(q) ||
      qt.customerPhone.toLowerCase().includes(q)
    );
  });
}

export function loadQuote(id: string): SavedQuote | null {
  return readAll().find((q) => q.id === id) ?? null;
}

export type SaveQuoteInput = Omit<SavedQuote, "id" | "createdAt" | "updatedAt" | "status"> & {
  status?: QuoteStatus;
};

export function saveQuote(input: SaveQuoteInput): SavedQuote {
  const now = new Date().toISOString();
  const quote: SavedQuote = {
    ...input,
    id: makeId(),
    quoteNumber: input.quoteNumber ?? nextQuoteNumber(),
    status: input.status ?? "draft",
    createdAt: now,
    updatedAt: now,
  };
  const all = readAll();
  all.push(quote);
  writeAll(all);
  return quote;
}

export function updateQuote(id: string, patch: Partial<SavedQuote>): SavedQuote | null {
  const all = readAll();
  const idx = all.findIndex((q) => q.id === id);
  if (idx === -1) return null;
  const next: SavedQuote = {
    ...all[idx],
    ...patch,
    id,
    createdAt: all[idx].createdAt,
    updatedAt: new Date().toISOString(),
  };
  all[idx] = next;
  writeAll(all);
  return next;
}

export function deleteQuote(id: string): boolean {
  const all = readAll();
  const next = all.filter((q) => q.id !== id);
  if (next.length === all.length) return false;
  writeAll(next);
  return true;
}

export function setQuoteStatus(id: string, status: QuoteStatus): SavedQuote | null {
  return updateQuote(id, { status });
}
