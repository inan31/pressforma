/** Tutorial videos per app place, admin-edited in site_pages slug 'tutorials'. */
export type TutorialVideo = { url: string; title: string };
export type TutorialPlace = { hidden?: boolean; videos: TutorialVideo[] };
export type Tutorials = Record<string, TutorialPlace>;

export const TUTORIAL_PLACES: [string, string][] = [
  ["cutting", "Paper Cutting"], ["job-single", "Single Job"], ["job-many", "Many on One Sheet"], ["job-auto", "Auto Gang"],
  ["job-blank", "Blank Calculation"], ["job-magazine", "Magazine / Book"], ["job-diary", "Diary / Notebook"], ["job-calendar", "Calendar"],
  ["job-box", "Box"], ["job-spine", "Spine"], ["quotation", "Cash Memo / Quotation"], ["books", "Accounts Ledger"],
  ["orders", "Orders"], ["parties", "Staff / Parties"], ["notes", "Notes"], ["quick-tasks", "Quick Tasks"],
  ["today", "Today's Tasks"], ["quotes", "Saved Work"], ["settings", "Settings"], ["market-rates", "Market Rates"],
  ["account", "My Account"], ["register", "Register / Sign In"],
];

/** Which tutorial place a page address belongs to (null = no button). */
export function placeFor(path: string, search: string): string | null {
  const first = (path.split("/").filter(Boolean)[0] || "").toLowerCase();
  if (first === "job") return "job-" + (new URLSearchParams(search).get("mode") || "single");
  if (first === "gang") return "job-auto";
  if (first === "signin") return "register";
  const known = TUTORIAL_PLACES.some(([k]) => k === first);
  return known ? first : null;
}

export function youtubeId(url: string): string | null {
  const s = url.trim();
  const m = s.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : null;
}

export function normalizeTutorials(raw: unknown): Tutorials {
  const out: Tutorials = {};
  if (!raw || typeof raw !== "object") return out;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const p = (v && typeof v === "object" ? v : {}) as { hidden?: unknown; videos?: unknown };
    const videos = Array.isArray(p.videos) ? p.videos.filter((x): x is TutorialVideo => !!x && typeof (x as TutorialVideo).url === "string" && !!youtubeId((x as TutorialVideo).url)).map(x => ({ url: x.url, title: typeof x.title === "string" ? x.title : "" })) : [];
    out[k] = { hidden: p.hidden === true, videos };
  }
  return out;
}
