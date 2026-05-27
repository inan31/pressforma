// Client-side image compression for upload size reduction.
// Targets ~150KB WebP (or PNG if transparent) with max 1600px on longest side.
// Skips small files, GIFs, SVGs. Falls back to original on any failure.

export interface CompressOptions {
  maxDimension?: number; // px on longest side
  targetBytes?: number; // soft target file size
  minQuality?: number; // 0-1 lower bound
  startQuality?: number; // 0-1 initial
  skipBelowBytes?: number; // skip if file already small
}

const DEFAULTS: Required<CompressOptions> = {
  maxDimension: 1600,
  targetBytes: 200 * 1024,
  minQuality: 0.5,
  startQuality: 0.82,
  skipBelowBytes: 200 * 1024,
};

const isTransparentLikely = (file: File) => file.type === "image/png";
const isSkipType = (file: File) =>
  file.type === "image/gif" ||
  file.type === "image/svg+xml" ||
  file.type === "" /* unknown */;

const loadBitmap = async (file: File): Promise<ImageBitmap | HTMLImageElement> => {
  if ("createImageBitmap" in window) {
    try {
      return await createImageBitmap(file);
    } catch {
      // fallthrough
    }
  }
  const url = URL.createObjectURL(file);
  try {
    return await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = url;
    });
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
};

const canvasToBlob = (canvas: HTMLCanvasElement, type: string, quality: number) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));

export async function compressImage(
  file: File,
  opts: CompressOptions = {}
): Promise<File> {
  const cfg = { ...DEFAULTS, ...opts };

  if (!file.type.startsWith("image/")) return file;
  if (isSkipType(file)) return file;
  if (file.size <= cfg.skipBelowBytes) return file;

  try {
    const bitmap = await loadBitmap(file);
    const srcW = (bitmap as any).width;
    const srcH = (bitmap as any).height;
    if (!srcW || !srcH) return file;

    const scale = Math.min(1, cfg.maxDimension / Math.max(srcW, srcH));
    const w = Math.round(srcW * scale);
    const h = Math.round(srcH * scale);

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap as any, 0, 0, w, h);

    const outType = isTransparentLikely(file) ? "image/png" : "image/webp";
    const outExt = outType === "image/png" ? "png" : "webp";

    let quality = cfg.startQuality;
    let blob = await canvasToBlob(canvas, outType, quality);

    // Iterate quality down until target met (skip for PNG — quality ignored)
    if (outType === "image/webp") {
      while (blob && blob.size > cfg.targetBytes && quality > cfg.minQuality) {
        quality = Math.max(cfg.minQuality, quality - 0.1);
        blob = await canvasToBlob(canvas, outType, quality);
      }
    }

    if (!blob) return file;
    // If somehow larger than original, keep original
    if (blob.size >= file.size) return file;

    const baseName = file.name.replace(/\.[^.]+$/, "");
    return new File([blob], `${baseName}.${outExt}`, {
      type: outType,
      lastModified: Date.now(),
    });
  } catch (err) {
    console.warn("[imageCompression] failed, using original:", err);
    return file;
  }
}

export const formatBytes = (b: number) =>
  b < 1024 ? `${b}B` : b < 1024 * 1024 ? `${(b / 1024).toFixed(0)}KB` : `${(b / 1024 / 1024).toFixed(1)}MB`;
