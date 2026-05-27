import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Share2, Download, Copy, X, Loader2, FileText, Image as ImageIcon, Film, Mic, Link as LinkIcon, MessageCircle, Send, Mail } from "lucide-react";
import { toast } from "sonner";
import { shareNative } from "@/utils/share";
import { downloadFromUrl } from "@/utils/downloadFile";

export type ShareItem = {
  id: string;
  kind: "image" | "video" | "voice" | "file" | "link";
  /** Direct URL (signed/public). For "link" kind this is the external URL. */
  url?: string;
  /** Display filename for downloads/native share */
  filename?: string;
  /** Item caption / label — joined into initial text */
  caption?: string;
  /** For "link" kind that has no file — included as link in text */
  linkUrl?: string;
};

interface Props {
  open: boolean;
  onClose: () => void;
  items: ShareItem[];
  /** Optional default text override; otherwise joined captions/filenames */
  defaultText?: string;
  title?: string;
}

const iconFor = (k: ShareItem["kind"]) => {
  switch (k) {
    case "image": return <ImageIcon className="h-3.5 w-3.5" />;
    case "video": return <Film className="h-3.5 w-3.5" />;
    case "voice": return <Mic className="h-3.5 w-3.5" />;
    case "link": return <LinkIcon className="h-3.5 w-3.5" />;
    default: return <FileText className="h-3.5 w-3.5" />;
  }
};

const buildInitialText = (items: ShareItem[]) => {
  const parts: string[] = [];
  for (const it of items) {
    if (it.caption && it.caption.trim()) {
      parts.push(it.caption.trim());
    } else if (it.kind === "link" && it.linkUrl) {
      parts.push(it.linkUrl);
    }
  }
  return parts.join("\n\n");
};

export default function ShareComposer({ open, onClose, items, defaultText, title = "Share" }: Props) {
  const [text, setText] = useState("");
  const [attachments, setAttachments] = useState<ShareItem[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setText(defaultText !== undefined ? defaultText : buildInitialText(items));
      setAttachments(items);
    }
  }, [open, items, defaultText]);

  const removeAttachment = (id: string) =>
    setAttachments((prev) => prev.filter((a) => a.id !== id));

  const fileAttachments = attachments.filter((a) => a.kind !== "link" && a.url);
  const linkAttachments = attachments.filter((a) => a.kind === "link" && a.linkUrl);

  const canShare = (text && text.trim().length > 0) || fileAttachments.length > 0 || linkAttachments.length > 0;

  const handleShare = async () => {
    if (!canShare) return;
    setBusy(true);
    try {
      // Build text: user text + any leftover link attachments (so they go too)
      const linkLines = linkAttachments.map((l) => l.linkUrl!).filter(Boolean);
      const finalText = [text.trim(), ...linkLines].filter(Boolean).join("\n\n");
      const ok = await shareNative({
        text: finalText || undefined,
        fileUrls: fileAttachments.map((a) => ({ url: a.url!, filename: a.filename })),
      });
      if (ok) {
        onClose();
      } else {
        toast.error("Share করা যায়নি");
      }
    } finally {
      setBusy(false);
    }
  };

  const handleCopy = async () => {
    const linkLines = linkAttachments.map((l) => l.linkUrl!).filter(Boolean);
    const finalText = [text.trim(), ...linkLines].filter(Boolean).join("\n\n");
    if (!finalText) return toast.error("কপি করার মতো কিছু নেই");
    try {
      await navigator.clipboard.writeText(finalText);
      toast.success("কপি হয়েছে");
    } catch {
      toast.error("কপি ব্যর্থ");
    }
  };

  const handleDownloadAll = async () => {
    if (!fileAttachments.length) return toast.error("ডাউনলোড করার ফাইল নেই");
    for (let i = 0; i < fileAttachments.length; i++) {
      const a = fileAttachments[i];
      setTimeout(() => downloadFromUrl(a.url!, a.filename), i * 300);
    }
    toast.success(`${fileAttachments.length} টি ডাউনলোড শুরু`);
  };

  const buildFinalText = () => {
    const linkLines = linkAttachments.map((l) => l.linkUrl!).filter(Boolean);
    return [text.trim(), ...linkLines].filter(Boolean).join("\n\n");
  };

  const downloadAllSilently = () => {
    for (let i = 0; i < fileAttachments.length; i++) {
      const a = fileAttachments[i];
      setTimeout(() => downloadFromUrl(a.url!, a.filename), i * 300);
    }
  };

  const isMobile = typeof navigator !== "undefined" && /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);

  const openExternal = (url: string) => {
    const w = window.open(url, "_blank", "noopener,noreferrer");
    if (!w) window.location.href = url;
  };

  const handleWhatsApp = async () => {
    const finalText = buildFinalText();
    if (fileAttachments.length) {
      downloadAllSilently();
      try { await navigator.clipboard.writeText(finalText); } catch {}
      toast.success("ফাইল download হচ্ছে — WhatsApp এ drag/attach করুন। Text copy হয়ে গেছে।");
    }
    openExternal(`https://wa.me/?text=${encodeURIComponent(finalText)}`);
  };

  const handleMessenger = async () => {
    const finalText = buildFinalText();
    if (fileAttachments.length) {
      downloadAllSilently();
      try { await navigator.clipboard.writeText(finalText); } catch {}
      toast.success("ফাইল download হচ্ছে — Messenger এ attach করুন। Text copy হয়ে গেছে।");
    } else {
      try { await navigator.clipboard.writeText(finalText); } catch {}
    }
    // Messenger has no text-only deep link on web; use m.me share dialog fallback
    const appUrl = `fb-messenger://share?link=${encodeURIComponent(finalText.slice(0, 200))}`;
    const webUrl = `https://www.messenger.com/`;
    openExternal(isMobile ? appUrl : webUrl);
  };

  const handleEmail = () => {
    const finalText = buildFinalText();
    if (fileAttachments.length) {
      downloadAllSilently();
      toast.success("ফাইল download হচ্ছে — Email এ attach করুন।");
    }
    const subject = (text.split("\n")[0] || "Share").slice(0, 100);
    openExternal(`mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(finalText)}`);
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg w-[calc(100vw-1rem)] sm:w-auto p-0 overflow-hidden">
        <DialogHeader className="px-4 pt-4 pb-2 border-b">
          <DialogTitle className="text-base flex items-center gap-2">
            <Share2 className="h-4 w-4 text-primary" />
            {title}
            <span className="text-xs font-normal text-muted-foreground">
              ({attachments.length} attached)
            </span>
          </DialogTitle>
        </DialogHeader>

        <div className="px-4 py-3 space-y-3 max-h-[70vh] overflow-y-auto">
          <div>
            <label className="text-[11px] font-semibold text-muted-foreground">Message (edit করুন)</label>
            <Textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={4}
              placeholder="যেমন: Metal Card Holder"
              className="mt-1 text-sm"
              autoFocus
            />
          </div>

          {attachments.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-muted-foreground">Attachments</div>
              <div className="space-y-1">
                {attachments.map((a) => (
                  <div key={a.id} className="flex items-center gap-2 px-2 py-1.5 bg-muted/40 border rounded-md text-xs">
                    <span className="text-primary shrink-0">{iconFor(a.kind)}</span>
                    <span className="flex-1 truncate">
                      {a.filename || a.caption || a.linkUrl || a.url || "(item)"}
                    </span>
                    <span className="text-[9px] uppercase font-mono text-muted-foreground px-1 rounded bg-background border">
                      {a.kind}
                    </span>
                    <button
                      onClick={() => removeAttachment(a.id)}
                      className="p-0.5 rounded hover:bg-destructive/10 text-destructive shrink-0"
                      title="বাদ দিন"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="px-4 py-3 border-t bg-muted/20 space-y-2">
          <div className="grid grid-cols-3 gap-2">
            <Button size="sm" onClick={handleWhatsApp} disabled={!canShare} className="bg-[#25D366] hover:bg-[#1ebd5b] text-white">
              <MessageCircle className="h-4 w-4 mr-1" /> WhatsApp
            </Button>
            <Button size="sm" onClick={handleMessenger} disabled={!canShare} className="bg-[#0084FF] hover:bg-[#006fd6] text-white">
              <Send className="h-4 w-4 mr-1" /> Messenger
            </Button>
            <Button size="sm" onClick={handleEmail} disabled={!canShare} variant="outline">
              <Mail className="h-4 w-4 mr-1" /> Email
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" onClick={handleShare} disabled={!canShare || busy} className="flex-1 min-w-[110px]">
              {busy ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Share2 className="h-4 w-4 mr-1" />}
              More / Native
            </Button>
            <Button size="sm" variant="outline" onClick={handleCopy}>
              <Copy className="h-4 w-4 mr-1" /> Copy
            </Button>
            {fileAttachments.length > 0 && (
              <Button size="sm" variant="outline" onClick={handleDownloadAll}>
                <Download className="h-4 w-4 mr-1" /> Download
              </Button>
            )}
            <Button size="sm" variant="ghost" onClick={onClose}>Cancel</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
