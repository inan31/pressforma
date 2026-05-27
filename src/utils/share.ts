// Share utilities — single native Share API with safe fallbacks.

export const joinShareText = (parts: (string | null | undefined)[]): string =>
  parts.map((p) => (p || "").trim()).filter(Boolean).join("\n\n");

export const urlToFile = async (url: string, filename?: string): Promise<File | null> => {
  try {
    const res = await fetch(url, { mode: "cors" });
    if (!res.ok) return null;
    const blob = await res.blob();
    const name = filename || url.split("/").pop()?.split("?")[0] || "file";
    return new File([blob], name, { type: blob.type || "application/octet-stream" });
  } catch {
    return null;
  }
};

export const downloadFileObject = (file: File) => {
  const objectUrl = URL.createObjectURL(file);
  const a = document.createElement("a");
  a.href = objectUrl;
  a.download = file.name || "download";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
};

export const canShareFiles = (files: File[]): boolean => {
  try {
    return typeof navigator !== "undefined" && !!navigator.canShare && navigator.canShare({ files });
  } catch {
    return false;
  }
};

const canShareData = (data: ShareData): boolean => {
  try {
    if (typeof navigator === "undefined" || !(navigator as any).share) return false;
    if ((navigator as any).canShare) return (navigator as any).canShare(data);
    return true;
  } catch {
    return false;
  }
};

type TextFailureBehavior = "clipboard" | "none";
type FileFailureBehavior = "share-links" | "download" | "none";

export type ShareOpts = {
  text?: string;
  title?: string;
  /** Remote URLs to share as files (will be fetched). */
  fileUrls?: { url: string; filename?: string }[];
  /** Prebuilt files ready for native share. */
  files?: File[];
  textFailureBehavior?: TextFailureBehavior;
  fileFailureBehavior?: FileFailureBehavior;
};

/**
 * One-tap share. Mobile → native sheet (WhatsApp / Messenger / Email / etc).
 * Desktop / unsupported → configurable fallback behavior.
 * Returns true if something was handed off successfully.
 */
export const shareNative = async (opts: ShareOpts): Promise<boolean> => {
  const {
    text,
    title,
    fileUrls = [],
    files = [],
    textFailureBehavior = "clipboard",
    fileFailureBehavior = "share-links",
  } = opts;

  const validFileUrls = fileUrls.filter((f) => !!f && !!f.url);
  const preparedFiles = files.filter(Boolean);
  if (!validFileUrls.length && !preparedFiles.length && !(text && text.trim()) && !(title && title.trim())) {
    return false;
  }

  const fallbackText = async (finalText: string): Promise<boolean> => {
    if (!finalText) return false;
    if (textFailureBehavior === "clipboard") {
      try {
        await navigator.clipboard.writeText(finalText);
        return true;
      } catch {
        return false;
      }
    }
    return false;
  };

  const shareTextWithLinks = async (): Promise<boolean> => {
    const lines = [text?.trim() || "", ...validFileUrls.map((u) => u.url)].filter(Boolean);
    const finalText = lines.join("\n\n");
    if (!finalText) return false;
    const data: ShareData = { text: finalText, title };
    if (canShareData(data)) {
      try {
        await (navigator as any).share(data);
        return true;
      } catch (e: any) {
        if (e?.name === "AbortError") return true;
      }
    }
    return fallbackText(finalText);
  };

  if (validFileUrls.length || preparedFiles.length) {
    const remoteFiles = (await Promise.all(validFileUrls.map((u) => urlToFile(u.url, u.filename)))).filter(Boolean) as File[];
    const allFiles = [...preparedFiles, ...remoteFiles];

    if (allFiles.length) {
      const data: ShareData = { files: allFiles, text, title } as ShareData;
      if (canShareData(data)) {
        try {
          await (navigator as any).share(data);
          return true;
        } catch (e: any) {
          if (e?.name === "AbortError") return true;
        }
      }

      if (fileFailureBehavior === "download") {
        allFiles.forEach(downloadFileObject);
        return true;
      }

      if (fileFailureBehavior === "share-links") {
        return shareTextWithLinks();
      }
    } else if (fileFailureBehavior === "share-links") {
      return shareTextWithLinks();
    }

    return false;
  }

  if (text || title) {
    const finalText = text || title || "";
    const data: ShareData = { text, title };
    if (canShareData(data)) {
      try {
        await (navigator as any).share(data);
        return true;
      } catch (e: any) {
        if (e?.name === "AbortError") return true;
      }
    }
    return fallbackText(finalText);
  }

  return false;
};
