// Full-screen PDF preview so the sheet can be read (and screenshotted) without downloading.
// Pages are rasterised to canvases so it works reliably on mobile browsers too.
import { useEffect, useRef, useState } from "react";
import { Download, X, Loader2 } from "lucide-react";

interface Props {
  data: ArrayBuffer;
  fileName: string;
  bn: boolean;
  onClose: () => void;
  onDownload: () => void;
}

export default function PdfPreview({ data, fileName, bn, onClose, onDownload }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const pdfjs = await import("pdfjs-dist");
        const workerUrl = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url")).default;
        pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;


        const doc = await pdfjs.getDocument({ data: data.slice(0) }).promise;
        if (cancelled || !host.current) return;
        host.current.innerHTML = "";
        const scale = Math.min(2, Math.max(1.2, (window.innerWidth - 24) / 600));
        for (let i = 1; i <= doc.numPages; i++) {
          const page = await doc.getPage(i);
          const viewport = page.getViewport({ scale });
          const canvas = document.createElement("canvas");
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          canvas.className = "mx-auto mb-3 w-full max-w-[900px] rounded-md border border-border shadow-sm";
          const ctx = canvas.getContext("2d")!;
          await page.render({ canvasContext: ctx, viewport }).promise;
          if (cancelled) return;
          host.current?.appendChild(canvas);
        }
        if (!cancelled) setLoading(false);
      } catch (e) {
        console.error("pdf preview failed", JSON.stringify({ m: (e as Error)?.message, n: (e as Error)?.name }));
        if (!cancelled) { setFailed(true); setLoading(false); }

      }
    })();
    return () => { cancelled = true; };
  }, [data]);

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-background">
      <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-2">
        <div className="min-w-0">
          <p className="text-sm font-semibold leading-tight">
            {bn ? "PDF প্রিভিউ" : "PDF preview"}
          </p>
          <p className="truncate text-[11px] text-muted-foreground">{fileName}</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            onClick={onDownload}
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
          >
            <Download className="h-3.5 w-3.5" />
            {bn ? "ডাউনলোড" : "Download"}
          </button>
          <button
            onClick={onClose}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-semibold hover:bg-muted"
          >
            <X className="h-3.5 w-3.5" />
            {bn ? "বন্ধ করুন" : "Close"}
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-auto bg-muted/40 p-3">
        {loading && (
          <div className="grid place-items-center py-20 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" />
          </div>
        )}
        {failed && (
          <p className="py-20 text-center text-sm text-muted-foreground">
            {bn ? "প্রিভিউ দেখানো গেল না — ডাউনলোড করে দেখুন।" : "Preview unavailable — please download instead."}
          </p>
        )}
        <div ref={host} />
      </div>
    </div>
  );
}
