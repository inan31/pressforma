import { mediaDimensions, PHOTO_TARGET_BYTES, smallerBlob, VIDEO_INPUT_MAX_BYTES, VIDEO_OUTPUT_MAX_BYTES } from './mediaRules';
import coreURL from '@ffmpeg/core?url';
import wasmURL from '@ffmpeg/core/wasm?url';
import Worker from '@ffmpeg/ffmpeg/worker?worker';

export type PreparedMedia = { blob: Blob; originalBytes: number; name: string; kind: 'image' | 'video' };
export async function preparePhoto(file: File): Promise<PreparedMedia> {
  if (!['image/jpeg', 'image/png', 'image/webp', 'image/avif'].includes(file.type)) throw new Error('JPG, PNG, WebP বা AVIF ছবি দিন।');
  const bitmap = await createImageBitmap(file);
  try {
    const { width, height } = mediaDimensions(bitmap.width, bitmap.height);
    const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
    const ctx = canvas.getContext('2d'); if (!ctx) throw new Error('ছবি ছোট করা যায়নি।');
    ctx.drawImage(bitmap, 0, 0, width, height);
    let blob: Blob = file;
    for (const quality of [0.88, 0.82, 0.76]) {
      const next = await new Promise<Blob>((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(new Error('ছবি তৈরি হয়নি।')), 'image/webp', quality));
      blob = smallerBlob(file, next);
      if (blob.size <= PHOTO_TARGET_BYTES) break;
    }
    return { blob, originalBytes: file.size, name: file.name, kind: 'image' };
  } finally { bitmap.close(); }
}

/** Single-thread worker, loaded only on explicit video preparation; never uploads originals on failure. */
export async function prepareVideo(file: File, onProgress: (p: number) => void, signal: AbortSignal): Promise<PreparedMedia> {
  if (!file.type.startsWith('video/')) throw new Error('একটি ভিডিও ফাইল দিন।');
  if (file.size > VIDEO_INPUT_MAX_BYTES) throw new Error('এই ডিভাইসে সর্বোচ্চ 100 MB ভিডিও ছোট করা যাবে।');
  const [{ FFmpeg }, { fetchFile }] = await Promise.all([import('@ffmpeg/ffmpeg'), import('@ffmpeg/util')]);
  const ffmpeg = new FFmpeg();
  const abort = () => ffmpeg.terminate(); signal.addEventListener('abort', abort);
  const timeout = window.setTimeout(abort, 180_000);
  try {
    if (signal.aborted) throw new Error('বাতিল হয়েছে।');
    ffmpeg.on('progress', ({ progress }) => onProgress(Math.max(0, Math.min(99, Math.round(progress * 100)))));
    const workerCode = new Blob([`import ${JSON.stringify(new URL('@ffmpeg/ffmpeg/worker', import.meta.url).href)}`], { type: 'text/javascript' });
    await ffmpeg.load({ coreURL, wasmURL, classWorkerURL: workerURL });
    await ffmpeg.writeFile('input', await fetchFile(file));
    const exit = await ffmpeg.exec(['-i', 'input', '-map', '0:v:0', '-map', '0:a?', '-vf', "scale=w='min(1280,iw)':h='min(720,ih)':force_original_aspect_ratio=decrease:force_divisible_by=2", '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '28', '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', 'output.mp4']);
    if (exit !== 0) throw new Error('ভিডিও ছোট করা যায়নি।');
    const data = await ffmpeg.readFile('output.mp4');
    if (typeof data === 'string' || !data.length) throw new Error('ভিডিও তৈরি হয়নি।');
    const compressed = new Blob([new Uint8Array(data)], { type: 'video/mp4' });
    // Retain an already smaller MP4, with transparent size feedback. Other formats must become playable MP4.
    const blob = file.type === 'video/mp4' ? smallerBlob(file, compressed) : compressed;
    if (blob.size > VIDEO_OUTPUT_MAX_BYTES) throw new Error('ছোট করার পরও 50 MB-এর বেশি। ছোট অংশ করে দিন।');
    onProgress(100);
    return { blob, originalBytes: file.size, name: file.name, kind: 'video' };
  } finally { window.clearTimeout(timeout); signal.removeEventListener('abort', abort); ffmpeg.terminate(); }
}

export function mediaExtension(blob: Blob) {
  return blob.type === 'video/mp4' ? 'mp4' : blob.type === 'image/webp' ? 'webp' : blob.type === 'image/png' ? 'png' : blob.type === 'image/avif' ? 'avif' : 'jpg';
}