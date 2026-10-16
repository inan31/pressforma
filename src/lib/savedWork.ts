export type WorkType = "single" | "many" | "auto" | "magazine" | "diary" | "calendar" | "box" | "digital" | "laser" | "blank";
export const WORK_TYPES: WorkType[] = ["single", "many", "auto", "magazine", "diary", "calendar", "digital", "laser", "blank"];
export function workLabel(t: WorkType, bn: boolean) {
  const labels: Record<WorkType, [string, string]> = { single: ["একক জব", "Single job"], many: ["এক শিটে অনেক কাজ", "Many on one sheet"], auto: ["অনেক কাজ — অটো লেআউট", "Auto layout"], magazine: ["ম্যাগাজিন / বই", "Magazine / book"], diary: ["ডাইরি / নোটবুক", "Diary / notebook"], calendar: ["ক্যালেন্ডার", "Calendar"], box: ["বক্স", "Box"], digital: ["ডিজিটাল ব্যানার / স্টিকার", "Digital banner / sticker"], laser: ["কালার লেজার / ফটোকপি", "Colour laser / photocopy"], blank: ["ব্ল্যাংক হিসাব", "Blank calculation"] };
  return labels[t][bn ? 0 : 1];
}
export function jobType(segs: { kind?: string; diary?: unknown }[]): WorkType {
  if (segs.some(s => s.kind === "gang")) return "many";
  if (segs.some(s => s.kind === "box")) return "box";
  const diary = segs.find(s => s.kind === "diary");
  return diary ? (diary.diary as { calendar?: unknown } | undefined)?.calendar ? "calendar" : "diary" : "single";
}
export type SaveStage = "draft" | "final";
export const savedStage = (data: unknown): SaveStage => (data as { status?: unknown } | null)?.status === "final" ? "final" : "draft";