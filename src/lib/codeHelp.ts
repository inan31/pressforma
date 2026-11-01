/** Small note under the mobile code box (foreign numbers), admin-editable via site_pages slug 'code-help'; defaults apply when empty. */
export type CodeHelp = { enabled: boolean; bn: string; en: string };

export const CODE_HELP_DEFAULT: CodeHelp = {
  enabled: true,
  bn: "কিছু দেশে SMS দেরিতে আসে বা আটকে যায়। ২ মিনিটের মধ্যে কোড না এলে ফোন কল বা WhatsApp বেছে নিন।",
  en: "Some carriers delay or block SMS. If your code doesn't arrive within 2 minutes, please choose Phone call or WhatsApp instead.",
};

export function normalizeCodeHelp(raw: unknown): CodeHelp {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const s = (v: unknown, d: string) => (typeof v === "string" && v.trim() ? v : d);
  return { enabled: r.enabled !== false, bn: s(r.bn, CODE_HELP_DEFAULT.bn), en: s(r.en, CODE_HELP_DEFAULT.en) };
}
