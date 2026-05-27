// Share utilities — single native Share API with safe fallbacks.

import { downloadFromUrl } from "@/utils/downloadFile";

export const joinShareText = (parts: (string | null | undefined)[]): string =>
  parts.map((p) => (p || "").trim()).filter(Boolean).join("\n\n");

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

const canShareData = (data: ShareData): boolean => {
  try {
    if (typeof navigator === "undefined" || !(navigator as any).share) return false;
    // @ts-ignore
    if ((navigator as any).canShare) return (navigator as any).canShare(data);
    return true;
  } catch { return false; }
};

export type ShareOpts = {
  text?: string;
  title?: string;
  /** Remote URLs to share as files (will be fetched). */
  fileUrls?: { url: string; filename?: string }[];
};

/**
 * One-tap share. Mobile → native sheet (WhatsApp / Messenger / Email / etc).
 * Desktop / unsupported → text auto-copied to clipboard, files auto-downloaded.
 * Returns true if something was handed off successfully.
 */
export const shareNative = async (opts: ShareOpts): Promise<boolean> => {
  const { text, title, fileUrls = [] } = opts;

  const validFileUrls = fileUrls.filter((f) => !!f && !!f.url);
  if (!validFileUrls.length && !(text && text.trim()) && !(title && title.trim())) {
    return false;
  }

  // Helper: native share text+links (no download fallback — opens share sheet)
  const shareTextWithLinks = async (): Promise<boolean> => {
    const lines = [text?.trim() || "", ...validFileUrls.map((u) => u.url)].filter(Boolean);
    const finalText = lines.join("\n\n");
    if (!finalText) return false;
    const data: ShareData = { text: finalText, title };
    if (canShareData(data)) {
      try { await (navigator as any).share(data); return true; }
      catch (e: any) { if (e?.name === "AbortError") return true; }
    }
    try { await navigator.clipboard.writeText(finalText); return true; }
    catch { return false; }
  };

  // Try native share with files
  if (validFileUrls.length) {
    const files = (await Promise.all(validFileUrls.map((u) => urlToFile(u.url, u.filename)))).filter(Boolean) as File[];
    if (files.length) {
      const data: ShareData = { files, text, title } as any;
      if (canShareData(data)) {
        try { await (navigator as any).share(data); return true; }
        catch (e: any) {
          if (e?.name === "AbortError") return true;
          // Native rejected the files (e.g. WhatsApp "file not supported") → share as link
          return shareTextWithLinks();
        }
      }
    }
    // Files couldn't be packaged OR browser can't share files → share text+URL via native sheet
    return shareTextWithLinks();
  }

  // Text-only share
  if (text || title) {
    const data: ShareData = { text, title };
    if (canShareData(data)) {
      try { await (navigator as any).share(data); return true; }
      catch (e: any) { if (e?.name === "AbortError") return true; }
    }
    try { await navigator.clipboard.writeText(text || title || ""); return true; }
    catch { return false; }
  }
  return false;
};
