// Multiple notes stored in one existing text column, so old single notes, search, backup .txt and PDFs keep working.
export const NOTE_SEP = "\n\n⸻\n\n";

export function splitNotes(text: string | null | undefined): string[] {
  return (text ?? "").split(/\n*^⸻$\n*/m).map((s) => s.trim()).filter(Boolean);
}

export function joinNotes(list: string[]): string {
  return list.map((s) => s.trim()).filter(Boolean).join(NOTE_SEP);
}
