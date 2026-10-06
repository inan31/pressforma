import { useState } from "react";

export const todayTag = () => {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getDate())}-${p(d.getMonth() + 1)}-${d.getFullYear()}`;
};

/** Clean a user/auto file name and ensure .pdf */
export function safePdfName(s: string, fallback = "document") {
  const base = (s || "").replace(/\.pdf$/i, "").replace(/[\\/:*?"<>|\n\r\t]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 120) || fallback;
  return `${base}.pdf`;
}

export const joinName = (...parts: (string | number | undefined | null)[]) =>
  parts.map((p) => String(p ?? "").trim()).filter(Boolean).join("-");

/** Editable PDF file name: follows the auto name until the user types. */
export function usePdfName(auto: string, bn = true) {
  const [custom, setCustom] = useState<string | null>(null);
  const value = custom ?? auto;
  const field = (
    <label className="flex min-w-0 flex-1 basis-56 items-center gap-2 text-sm">
      <span className="shrink-0 font-semibold">{bn ? "PDF-এর নাম" : "PDF name"}</span>
      <input
        value={value}
        onChange={(e) => setCustom(e.target.value)}
        onBlur={() => { if (custom !== null && !custom.trim()) setCustom(null); }}
        className="h-9 min-w-0 flex-1 rounded-md border-2 border-input bg-background px-2 text-sm"
      />
    </label>
  );
  return { fileName: safePdfName(value), title: value.trim() || auto, field };
}
