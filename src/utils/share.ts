// Share utilities — WhatsApp / Messenger / Email / Web Share API

const LS_PHONE = "share:lastPhone";
const LS_MESSENGER = "share:lastMessenger";

export const getLastPhone = () => {
  try { return localStorage.getItem(LS_PHONE) || ""; } catch { return ""; }
};
export const setLastPhone = (p: string) => {
  try { localStorage.setItem(LS_PHONE, p); } catch {}
};
export const getLastMessenger = () => {
  try { return localStorage.getItem(LS_MESSENGER) || ""; } catch { return ""; }
};
export const setLastMessenger = (u: string) => {
  try { localStorage.setItem(LS_MESSENGER, u); } catch {}
};

// Normalize Bangladesh phone — accept 01XXXX or +8801XXXX, return 8801XXXX (digits only)
export const normalizePhone = (raw: string): string => {
  const digits = (raw || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("880")) return digits;
  if (digits.startsWith("0")) return "880" + digits.slice(1);
  return digits;
};

export const openWhatsApp = (text: string, phone?: string) => {
  const p = phone ? normalizePhone(phone) : "";
  const base = p ? `https://wa.me/${p}` : `https://wa.me/`;
  const url = text ? `${base}?text=${encodeURIComponent(text)}` : base;
  window.open(url, "_blank", "noopener,noreferrer");
};

export const openMessenger = (text: string, username?: string) => {
  if (username) {
    const u = username.replace(/^@/, "").replace(/^https?:\/\/(m\.me|messenger\.com)\//i, "");
    window.open(`https://m.me/${u}`, "_blank", "noopener,noreferrer");
    return;
  }
  // Fallback — copy text and open messenger.com
  try { navigator.clipboard?.writeText(text); } catch {}
  window.open(`https://www.messenger.com/`, "_blank", "noopener,noreferrer");
};

export const openEmail = (text: string, subject?: string) => {
  const url = `mailto:?subject=${encodeURIComponent(subject || "Sun Printing")}&body=${encodeURIComponent(text)}`;
  window.location.href = url;
};

export const copyText = async (text: string): Promise<boolean> => {
  try { await navigator.clipboard.writeText(text); return true; }
  catch { return false; }
};

// Fetch a URL and return a File suitable for navigator.share
export const urlToFile = async (url: string, filename?: string): Promise<File | null> => {
  try {
    const res = await fetch(url, { mode: "cors" });
    if (!res.ok) return null;
    const blob = await res.blob();
    const name = filename || url.split("/").pop()?.split("?")[0] || "file";
    return new File([blob], name, { type: blob.type || "application/octet-stream" });
  } catch { return null; }
};

export const canShareFiles = (files: File[]): boolean => {
  try {
    // @ts-ignore
    return typeof navigator !== "undefined" && !!navigator.canShare && navigator.canShare({ files });
  } catch { return false; }
};

// Try native share with files (mobile). Returns true if shared, false if not supported / cancelled.
export const shareFilesNative = async (opts: { files: File[]; text?: string; title?: string }): Promise<boolean> => {
  if (!canShareFiles(opts.files)) return false;
  try {
    await (navigator as any).share({ files: opts.files, text: opts.text, title: opts.title });
    return true;
  } catch (e: any) {
    if (e?.name === "AbortError") return true; // user cancelled — don't fall back
    return false;
  }
};

// One-shot helper: share URLs to WhatsApp.
// Mobile (with Web Share): downloads file blobs and opens native share sheet (image attaches in WhatsApp).
// Desktop / unsupported: downloads files locally + opens wa.me with caption text.
export const shareMediaToWhatsApp = async (opts: {
  urls: { url: string; filename?: string }[];
  text?: string;
  phone?: string;
}) => {
  const { urls, text = "", phone } = opts;
  const files = (await Promise.all(urls.map((u) => urlToFile(u.url, u.filename)))).filter(Boolean) as File[];
  if (files.length && (await shareFilesNative({ files, text }))) return;

  // Fallback — download each file, then open WhatsApp with the text.
  for (const u of urls) {
    try {
      const f = files.find((x) => x.name === (u.filename || u.url.split("/").pop()?.split("?")[0]));
      if (f) {
        const obj = URL.createObjectURL(f);
        const a = document.createElement("a");
        a.href = obj;
        a.download = f.name;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(obj), 2000);
      } else {
        window.open(u.url, "_blank");
      }
    } catch { window.open(u.url, "_blank"); }
  }
  openWhatsApp(text, phone);
};
