// AI Assist — read line items from screenshots / pasted text.
import { useEffect, useRef, useState } from "react";
import { AlertCircle, Sparkles, X, Loader2, ImagePlus } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  compressImage,
  extractLinesWithSource,
  type ExtractedLine,
} from "@/lib/quotation/aiExtract";
import type { InferenceSourceKind } from "@/lib/ai/estimator/schema";
import SourceBadge from "@/components/ai/SourceBadge";

export default function AiLinesDialog({
  open,
  onClose,
  onApply,
  bn,
}: {
  open: boolean;
  onClose: () => void;
  onApply: (lines: ExtractedLine[], mode: "add" | "replace") => void;
  bn: boolean;
}) {
  const [images, setImages] = useState<string[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ExtractedLine[] | null>(null);
  const [source, setSource] = useState<InferenceSourceKind | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [picked, setPicked] = useState<boolean[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) {
      setImages([]);
      setText("");
      setResult(null);
      setSource(null);
      setErrorMsg(null);
      setPicked([]);
      setBusy(false);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onPaste = async (e: ClipboardEvent) => {
      const files = Array.from(e.clipboardData?.files ?? []).filter((f) =>
        f.type.startsWith("image/"),
      );
      if (files.length) {
        e.preventDefault();
        await addFiles(files);
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const addFiles = async (files: File[]) => {
    const next: string[] = [];
    for (const f of files.slice(0, 4)) {
      try {
        next.push(await compressImage(f));
      } catch {
        /* ignore bad file */
      }
    }
    if (next.length) setImages((p) => [...p, ...next].slice(0, 4));
  };

  const run = async () => {
    if (!images.length && !text.trim()) {
      toast.error(bn ? "স্ক্রিনশট বা টেক্সট দাও" : "Add a screenshot or some text");
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    try {
      const { lines, source: src } = await extractLinesWithSource({ images, text: text.trim() });
      setResult(lines);
      setSource(src);
      setPicked(lines.map(() => true));
      if (!lines.length) {
        toast.error(bn ? "কোনো আইটেম পাওয়া যায়নি" : "No items could be extracted");
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Firebase AI could not read this right now. You can fill manually.";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setBusy(false);
    }
  };

  const apply = (mode: "add" | "replace") => {
    if (!result) return;
    const chosen = result.filter((_, i) => picked[i]);
    if (!chosen.length) {
      toast.error(bn ? "কোনো আইটেম সিলেক্ট করা হয়নি" : "No item selected");
      return;
    }
    onApply(chosen, mode);
    toast.success(
      bn ? `${chosen.length} টি আইটেম যোগ হয়েছে` : `${chosen.length} item(s) applied`,
    );
    onClose();
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4">
      <div className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl border border-border bg-background shadow-xl">
        <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary/10 text-primary">
              <Sparkles className="h-4 w-4" />
            </span>
            <div>
              <p className="text-sm font-semibold leading-tight">
                {bn ? "এআই অ্যাসিস্ট — আইটেম" : "AI Assist — Items"}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {bn
                  ? "স্ক্রিনশট বা মেসেজ থেকে লাইন আইটেম"
                  : "Read line items from a screenshot or message"}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="grid h-8 w-8 place-items-center rounded-md text-muted-foreground hover:bg-muted"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3 px-4 py-4">
          <div>
            <button
              onClick={() => fileRef.current?.click()}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-surface/60 px-3 py-4 text-xs text-muted-foreground hover:border-primary/50 hover:text-foreground transition"
            >
              <ImagePlus className="h-4 w-4" />
              {bn
                ? "স্ক্রিনশট আপলোড করো (বা Ctrl+V)"
                : "Upload screenshot (or paste with Ctrl+V)"}
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              multiple
              hidden
              onChange={(e) => {
                addFiles(Array.from(e.target.files ?? []));
                e.target.value = "";
              }}
            />
            {images.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-2">
                {images.map((src, i) => (
                  <div key={i} className="relative">
                    <img
                      src={src}
                      alt={`screenshot ${i + 1}`}
                      className="h-16 w-16 rounded-md border border-border object-cover"
                    />
                    <button
                      onClick={() => setImages((p) => p.filter((_, j) => j !== i))}
                      className="absolute -right-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-destructive text-destructive-foreground"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={3}
            placeholder={
              bn
                ? "অথবা অর্ডারের মেসেজ এখানে পেস্ট করো…"
                : "Or paste the order message here…"
            }
            className="w-full rounded-md border border-border bg-surface px-2.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
          />

          <button
            onClick={run}
            disabled={busy}
            className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {busy ? (bn ? "পড়ছি…" : "Reading…") : bn ? "আইটেম বের করো" : "Extract"}
          </button>

          {errorMsg && (
            <div className="rounded-lg border border-destructive/35 bg-destructive/5 p-3 text-xs">
              <div className="flex items-start gap-2 text-destructive">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <p className="leading-relaxed">{errorMsg}</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="mt-2.5 rounded-md border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-muted transition"
              >
                Fill manually
              </button>
            </div>
          )}

          {result && result.length > 0 && (
            <div className="rounded-lg border border-border bg-surface/60 p-3">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {bn ? "যেগুলো বসবে" : "Items to apply"}
                </p>
                {source && <SourceBadge source={source} />}
              </div>
              <div className="space-y-1.5">
                {result.map((l, i) => (
                  <label
                    key={i}
                    className={cn(
                      "flex items-start gap-2 rounded-md px-1.5 py-1 text-sm",
                      !picked[i] && "opacity-50",
                    )}
                  >
                    <input
                      type="checkbox"
                      className="mt-1 h-3.5 w-3.5 accent-[hsl(var(--primary))]"
                      checked={!!picked[i]}
                      onChange={(e) =>
                        setPicked((p) => p.map((v, j) => (j === i ? e.target.checked : v)))
                      }
                    />
                    <span className="flex-1 break-words">{l.description}</span>
                    <span className="shrink-0 whitespace-nowrap text-[11px] text-muted-foreground">
                      {l.qty} × {l.unitPrice} ={" "}
                      <span className="font-semibold text-foreground">
                        {Math.round(l.qty * l.unitPrice * 100) / 100}
                      </span>
                    </span>

                  </label>
                ))}
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  onClick={() => apply("add")}
                  className="rounded-md border border-primary/40 bg-primary/10 px-3 py-2 text-sm font-semibold text-primary hover:bg-primary/20 transition"
                >
                  {bn ? "যোগ করো" : "Add"}
                </button>
                <button
                  onClick={() => apply("replace")}
                  className="rounded-md border border-border px-3 py-2 text-sm font-semibold hover:bg-muted transition"
                >
                  {bn ? "সব বদলাও" : "Replace all"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
