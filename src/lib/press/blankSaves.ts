// Cloud saves for the blank cost pad — stored in the digital work table, marked data.engine = "blank".
import { sheetTotals, type BlankSheet } from "@/lib/press/blank";

export type BlankStage = "draft" | "final";
export type BlankRecord = { engine: "blank"; status: BlankStage; sheets: BlankSheet[] };

export const isBlank = (d: unknown) => (d as { engine?: string } | null)?.engine === "blank";

export function blankRecord(stage: BlankStage, sheets: BlankSheet[]): BlankRecord {
  return { engine: "blank", status: stage, sheets };
}

export function blankStatus(d: unknown): BlankStage {
  return (d as { status?: string } | null)?.status === "final" ? "final" : "draft";
}

export function blankSheets(d: unknown): BlankSheet[] {
  const s = (d as { sheets?: unknown } | null)?.sheets;
  return Array.isArray(s) ? (s as BlankSheet[]) : [];
}

export const blankGrandTotal = (sheets: BlankSheet[]) =>
  sheets.reduce((a, s) => a + sheetTotals(s).total, 0);
