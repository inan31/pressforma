// Full-screen PDF preview so the sheet can be read (and screenshotted) without downloading.
import { Download, X } from "lucide-react";

interface Props {
  url: string;
  fileName: string;
  bn: boolean;
  onClose: () => void;
  onDownload: () => void;
}

export default function PdfPreview({ url, fileName, bn, onClose, onDownload }: Props) {
  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-background/95 backdrop-blur-sm">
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
      <iframe src={url} title={fileName} className="flex-1 w-full bg-muted" />
    </div>
  );
}
