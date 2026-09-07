// Saved job cost sheets ("save quotation" from the Job calculator).
// Stored locally, listed together with custom quotations on /quotes.

import type { SegmentState } from "./segment";

const KEY = "pf.job.saves.v1";

export type SavedJob = {
  id: string;
  jobName: string;
  customer: string;
  copies: string;
  segments: SegmentState[];
  grandTotal: number;
  createdAt: string;
  updatedAt: string;
};

function readAll(): SavedJob[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedJob[]) : [];
  } catch {
    return [];
  }
}

function writeAll(items: SavedJob[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(KEY, JSON.stringify(items));
  } catch {
    /* quota */
  }
}

const makeId = () => `jb_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

export function listJobSaves(query?: string): SavedJob[] {
  const all = readAll().sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  );
  const q = (query ?? "").trim().toLowerCase();
  if (!q) return all;
  return all.filter(
    (it) =>
      (it.jobName || "").toLowerCase().includes(q) ||
      (it.customer || "").toLowerCase().includes(q),
  );
}

export function loadJobSave(id: string): SavedJob | null {
  return readAll().find((it) => it.id === id) ?? null;
}

export type JobSaveInput = {
  id?: string;
  jobName: string;
  customer: string;
  copies: string;
  segments: SegmentState[];
  grandTotal: number;
};

export function saveJob(input: JobSaveInput): SavedJob {
  const now = new Date().toISOString();
  const all = readAll();
  if (input.id) {
    const idx = all.findIndex((it) => it.id === input.id);
    if (idx !== -1) {
      const next: SavedJob = { ...all[idx], ...input, id: input.id, updatedAt: now };
      all[idx] = next;
      writeAll(all);
      return next;
    }
  }
  const created: SavedJob = {
    ...input,
    id: makeId(),
    createdAt: now,
    updatedAt: now,
  };
  all.push(created);
  writeAll(all);
  return created;
}

export function deleteJobSave(id: string): boolean {
  const all = readAll();
  const next = all.filter((it) => it.id !== id);
  if (next.length === all.length) return false;
  writeAll(next);
  return true;
}
