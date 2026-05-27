import { useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useProductBySlug } from "@/hooks/useProducts";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Loader2, Download, ChevronRight, Edit, Package, ArrowLeft, FileText, ExternalLink, ImageIcon, Play, StickyNote, Paperclip, Link as LinkIcon, Youtube, Copy, Tag, DollarSign, Image as ImageIc, Users, FolderOpen, ListChecks, Share2, Mic } from "lucide-react";
import LinkedText from "@/components/admin/managers/LinkedText";
import { toast } from "sonner";
import { ensureTaka, parsePrices } from "@/utils/priceUtils";
import ImageLightbox from "@/components/ui/image-lightbox";
import { shareNative, joinShareText } from "@/utils/share";
import { ensureOpusVoiceFileFromUrl, getVoiceShareFilename } from "@/utils/voiceAudio";

const signedUrl = async (bucket: string, path: string, expires = 3600) => {
  const { data } = await supabase.storage.from(bucket).createSignedUrl(path, expires);
  return data?.signedUrl || "";
};

const downloadFiles = async (urls: string[]) => {
  for (const url of urls) {
    try {
      const res = await fetch(url);
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = url.split("/").pop()?.split("?")[0] || "file";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(blobUrl);
      await new Promise((r) => setTimeout(r, 250));
    } catch (err) { console.error(err); }
  }
};

import { ytId, ytThumb, isFacebookVideo, fbEmbed } from "@/utils/videoUtils";

const VoicePlayer = ({ path }: { path: string }) => {
  const { data: url } = useSigned("product-voices", path);
  if (!url) return <div className="h-10 bg-muted rounded animate-pulse" />;
  return <audio src={url} controls preload="metadata" className="w-full h-10" />;
};

const useSigned = (bucket: string, path: string | undefined) =>
  useQuery({
    queryKey: ["signed", bucket, path],
    enabled: !!path,
    queryFn: async () => (await supabase.storage.from(bucket).createSignedUrl(path!, 3600)).data?.signedUrl || "",
    staleTime: 1000 * 60 * 50,
  });

const VendorImg = ({ path, onClick }: { path: string; onClick?: () => void }) => {
  const { data: url } = useSigned("vendor-screenshots", path);
  return url ? <img src={url} className="w-full h-full object-cover cursor-pointer" onClick={onClick} alt="" /> : <div className="w-full h-full bg-muted animate-pulse" />;
};

const VendorVideoCard = ({ v }: { v: any }) => {
  const isUpload = v.video_type === "mp4";
  const { data: signed } = useSigned("vendor-screenshots", isUpload ? v.url : undefined);
  const shareLink = async () => {
    if (isUpload) {
      if (!signed) return toast.error("ভিডিও প্রস্তুত হচ্ছে...");
      await shareNative({ text: v.caption || v.url.split("/").pop() || "Video", fileUrls: [{ url: signed, filename: v.url.split("/").pop() }] });
    } else {
      if (!v.url) return toast.error("লিংক নেই");
      await shareNative({ text: v.url });
    }
  };
  return (
    <div className="rounded-lg overflow-hidden border bg-black relative group">
      {v.video_type === "youtube" ? (
        ytId(v.url) ? <iframe className="w-full aspect-video" src={`https://www.youtube.com/embed/${ytId(v.url)}`} allowFullScreen /> : <div className="p-2 text-xs text-white">{v.url}</div>
      ) : v.video_type === "facebook" || (v.video_type !== "mp4" && isFacebookVideo(v.url)) ? (
        <iframe className="w-full aspect-video" src={fbEmbed(v.url)} allowFullScreen allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share" />
      ) : v.video_type === "link" ? (
        <a href={v.url} target="_blank" rel="noreferrer" className="flex items-center gap-2 p-3 text-white text-xs break-all bg-slate-900 hover:bg-slate-800 aspect-video">
          <ExternalLink className="h-4 w-4 shrink-0" /><span className="line-clamp-3">{v.url}</span>
        </a>
      ) : signed ? (
        <video controls src={signed} className="w-full aspect-video bg-black" />
      ) : (
        <div className="w-full aspect-video bg-muted animate-pulse" />
      )}
      <div className="absolute top-1.5 right-1.5 flex gap-1 sm:opacity-0 sm:group-hover:opacity-100 transition">
        <Button size="icon" variant="secondary" className="h-7 w-7 shadow" onClick={shareLink} title="Share"><Share2 className="h-3.5 w-3.5" /></Button>
        {isUpload && signed && (
          <Button size="icon" variant="secondary" className="h-7 w-7 shadow" onClick={() => downloadFiles([signed])} title="Download"><Download className="h-3.5 w-3.5" /></Button>
        )}
      </div>
    </div>
  );
};

const SourceFileRow = ({ f, selected, onToggle, onShare }: { f: any; selected: boolean; onToggle: () => void; onShare: (f: any) => void }) => {
  const { data: signed } = useSigned("product-source-files", f.storage_type === "upload" ? f.url : undefined);
  const href = f.storage_type === "drive" ? f.url : signed;
  const share = (e: React.MouseEvent) => {
    e.preventDefault(); e.stopPropagation();
    onShare(f);
  };
  const dl = async (e: React.MouseEvent) => {
    e.preventDefault(); e.stopPropagation();
    if (!href) return;
    if (f.storage_type === "upload") await downloadFiles([href]); else window.open(href, "_blank");
  };
  return (
    <div className="flex items-center gap-2 p-3 border rounded-lg hover:bg-muted/30 transition-colors">
      <Checkbox checked={selected} onCheckedChange={onToggle} />
      <a href={href} target="_blank" rel="noreferrer" className="flex items-center gap-3 flex-1 min-w-0">
        <FileText className="h-5 w-5 text-muted-foreground" />
        <span className="px-2 py-0.5 text-[10px] bg-primary/10 text-primary font-mono rounded">{f.file_type}</span>
        <div className="flex-1 min-w-0">
          <div className="text-sm font-medium truncate">{f.label || f.url}</div>
          <div className="text-[10px] text-muted-foreground uppercase">{f.storage_type}</div>
        </div>
      </a>
      <Button size="icon" variant="ghost" className="h-8 w-8 text-primary" onClick={share} title="Share"><Share2 className="h-4 w-4" /></Button>
      <Button size="icon" variant="ghost" className="h-8 w-8" onClick={dl} title="Download">
        {f.storage_type === "drive" ? <ExternalLink className="h-4 w-4" /> : <Download className="h-4 w-4" />}
      </Button>
    </div>
  );
};

// Admin-only: caption + attachments displayed under each image/video.
function MediaInfo({ mediaType, mediaId, caption }: { mediaType: "image" | "video"; mediaId: string; caption?: string | null }) {
  const { data: attachments = [] } = useQuery({
    queryKey: ["pd-media-attachments", mediaType, mediaId],
    queryFn: async () => (await supabase.from("product_media_attachments").select("*").eq("media_type", mediaType).eq("media_id", mediaId).order("sort_order").order("created_at")).data || [],
  });
  if (!caption && attachments.length === 0) return null;
  const openAttachment = async (a: any) => {
    if (a.attachment_type === "upload") {
      const { data } = await supabase.storage.from("product-source-files").createSignedUrl(a.url, 300, { download: a.label || undefined });
      if (data?.signedUrl) window.open(data.signedUrl, "_blank");
    } else {
      const href = a.url.startsWith("http") ? a.url : `https://${a.url}`;
      window.open(href, "_blank");
    }
  };
  const iconFor = (t: string) => t === "drive" ? <LinkIcon className="h-3 w-3" /> : t === "youtube" ? <Youtube className="h-3 w-3" /> : <Paperclip className="h-3 w-3" />;
  return (
    <div className="mt-1.5 px-1 space-y-1">
      {caption && <p className="text-[11px] text-muted-foreground italic whitespace-pre-wrap leading-snug">{caption}</p>}
      {attachments.map((a: any) => (
        <button
          key={a.id}
          onClick={(e) => { e.stopPropagation(); openAttachment(a); }}
          className="flex items-center gap-1.5 text-[11px] text-primary hover:underline w-full text-left"
        >
          <span className="text-muted-foreground">{iconFor(a.attachment_type)}</span>
          <span className="truncate flex-1">
            {a.attachment_type === "upload" ? "একটি ফাইল আছে" : "Link"}
            {a.label ? ` — ${a.label}` : ""}
          </span>
        </button>
      ))}
    </div>
  );
}

// Video modal for product gallery
function VideoModal({ video, onClose }: { video: any; onClose: () => void }) {
  const isUpload = video.video_type === "mp4";
  const { data: signed } = useSigned("product-videos", isUpload ? video.url : undefined);
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-4xl p-2 bg-black border-0">
        {video.video_type === "youtube" ? (
          ytId(video.url) ? <iframe className="w-full aspect-video rounded" src={`https://www.youtube.com/embed/${ytId(video.url)}?autoplay=1`} allowFullScreen /> : <a href={video.url} className="text-white text-sm break-all p-4 block">{video.url}</a>
        ) : video.video_type === "facebook" || (video.video_type !== "mp4" && isFacebookVideo(video.url)) ? (
          <iframe className="w-full aspect-video rounded" src={fbEmbed(video.url)} allowFullScreen allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share" />
        ) : signed ? (
          <video controls autoPlay src={signed} className="w-full max-h-[80vh] bg-black rounded" />
        ) : (
          <div className="w-full aspect-video bg-muted animate-pulse rounded" />
        )}
        {isUpload && signed && (
          <div className="flex justify-end pt-2">
            <Button size="sm" variant="secondary" onClick={() => downloadFiles([signed])}>
              <Download className="h-4 w-4 mr-1" /> ডাউনলোড
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

// Helper for product video tile thumbnail
function ProductVideoTile({ v, onClick, selected, onToggleSelect }: { v: any; onClick: () => void; selected: boolean; onToggleSelect: () => void }) {
  const { data: signed } = useSigned("product-videos", v.video_type === "mp4" ? v.url : undefined);
  const thumb = v.video_type === "youtube" ? ytThumb(v.url) : null;
  const isFb = v.video_type === "facebook" || (v.video_type !== "mp4" && v.video_type !== "youtube" && isFacebookVideo(v.url));
  const isLink = !isFb && v.video_type !== "mp4" && v.video_type !== "youtube";
  const handleClick = () => {
    if (isLink) { window.open(v.url, "_blank", "noopener,noreferrer"); return; }
    onClick();
  };
  return (
    <div className={`relative group border-2 rounded-lg overflow-hidden bg-black ${selected ? "border-primary" : "border-transparent"}`}>
      <div className="w-full aspect-square cursor-pointer flex items-center justify-center" onClick={handleClick}>
        {thumb ? (
          <img src={thumb} className="w-full h-full object-cover" alt="" />
        ) : isFb ? (
          <div className="w-full h-full bg-gradient-to-br from-[#1877F2] to-[#0a4fa8] flex items-center justify-center text-white text-xs font-bold">FACEBOOK</div>
        ) : isLink ? (
          <div className="w-full h-full bg-gradient-to-br from-slate-700 to-slate-900 flex flex-col items-center justify-center text-white p-2">
            <ExternalLink className="h-6 w-6 mb-1" />
            <span className="text-[10px] break-all line-clamp-2 text-center">{v.url}</span>
          </div>
        ) : signed ? (
          <video src={signed + "#t=0.5"} className="w-full h-full object-cover" muted preload="metadata" />
        ) : (
          <div className="w-full h-full bg-muted animate-pulse" />
        )}
        {!isLink && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/30 group-hover:bg-black/50 transition">
            <div className="w-12 h-12 rounded-full bg-white/95 flex items-center justify-center shadow-lg">
              <Play className="h-6 w-6 text-black fill-black ml-0.5" />
            </div>
          </div>
        )}
      </div>
      {v.video_type === "mp4" && (
        <div className="absolute top-2 left-2"><Checkbox checked={selected} onCheckedChange={onToggleSelect} className="bg-white/90" /></div>
      )}
      <span className="absolute bottom-2 left-2 bg-black/70 text-white text-[10px] px-1.5 py-0.5 rounded uppercase font-mono">{v.video_type}</span>
      <div className="absolute bottom-2 right-2 flex gap-1 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
        <button onClick={async (e) => {
          e.stopPropagation();
          if (v.video_type === "mp4") {
            if (!signed) return toast.error("ভিডিও প্রস্তুত হচ্ছে...");
            await shareNative({ text: v.caption || v.url.split("/").pop() || "Video", fileUrls: [{ url: signed, filename: v.url.split("/").pop() }] });
          } else {
            if (!v.url) return toast.error("লিংক নেই");
            await shareNative({ text: v.url });
          }
        }} className="bg-background/90 hover:bg-background p-1.5 rounded-md shadow-sm text-primary" title="Share">
          <Share2 className="h-3.5 w-3.5" />
        </button>
        {v.video_type === "mp4" && signed && (
          <button onClick={(e) => { e.stopPropagation(); downloadFiles([signed]); }} className="bg-background/90 hover:bg-background p-1.5 rounded-md shadow-sm" title="Download">
            <Download className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}


function VendorMediaPanel({ vendor, images, videos, resolvedImageUrls, onOpenLightbox }: {
  vendor: any; images: any[]; videos: any[]; resolvedImageUrls: string[]; onOpenLightbox: (idx: number) => void;
}) {
  const [selImg, setSelImg] = useState<Set<string>>(new Set());
  const [selVid, setSelVid] = useState<Set<string>>(new Set());
  const totalSel = selImg.size + selVid.size;
  const mp4s = videos.filter((v) => v.video_type === "mp4");
  const totalSelectable = images.length + mp4s.length;
  const toggleAll = () => {
    if (totalSel === totalSelectable) { setSelImg(new Set()); setSelVid(new Set()); }
    else { setSelImg(new Set(images.map((i) => i.id))); setSelVid(new Set(mp4s.map((v) => v.id))); }
  };
  const resolveSelected = async () => {
    const urls: { url: string; filename?: string }[] = [];
    images.forEach((img, idx) => { if (selImg.has(img.id) && resolvedImageUrls[idx]) urls.push({ url: resolvedImageUrls[idx] }); });
    for (const v of mp4s) {
      if (!selVid.has(v.id)) continue;
      const u = await signedUrl("vendor-screenshots", v.url);
      if (u) urls.push({ url: u, filename: v.url.split("/").pop() });
    }
    return urls;
  };
  const resolveAll = async () => {
    const urls: { url: string; filename?: string }[] = resolvedImageUrls.map((u) => ({ url: u }));
    for (const v of mp4s) {
      const u = await signedUrl("vendor-screenshots", v.url);
      if (u) urls.push({ url: u, filename: v.url.split("/").pop() });
    }
    const links = videos.filter((v) => v.video_type !== "mp4").map((v) => v.url);
    return { urls, links };
  };
  const shareAll = async () => {
    const { urls, links } = await resolveAll();
    toast.info("প্রস্তুত হচ্ছে...");
    await shareNative({ text: joinShareText(links), fileUrls: urls });
  };
  const downloadAll = async () => {
    const { urls } = await resolveAll();
    if (!urls.length) return toast.error("কিছু নেই");
    await downloadFiles(urls.map((u) => u.url));
  };
  const shareSel = async () => {
    if (!totalSel) return toast.error("সিলেক্ট করুন");
    const urls = await resolveSelected();
    if (!urls.length) return toast.error("কিছু প্রস্তুত হয়নি");
    await shareNative({ text: vendor?.vendor_name || "Vendor", fileUrls: urls });
  };
  const downloadSel = async () => {
    if (!totalSel) return toast.error("সিলেক্ট করুন");
    const urls = await resolveSelected();
    await downloadFiles(urls.map((u) => u.url));
  };
  return (
    <div className="border-2 border-slate-300 dark:border-slate-700 rounded-xl overflow-hidden">
      <div className="bg-sky-500/15 border-b-2 border-slate-300 dark:border-slate-700 px-3 sm:px-4 py-2.5 flex items-center gap-2 flex-wrap">
        <span className="inline-block w-1.5 h-5 bg-sky-500 rounded-full" />
        <ImageIc className="h-4 w-4 text-sky-600" />
        <h4 className="font-bold text-sm">মিডিয়া</h4>
        <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-background border border-slate-300 dark:border-slate-700">{images.length + videos.length}</span>
        <div className="ml-auto flex items-center gap-1.5 flex-wrap w-full sm:w-auto">
          {totalSelectable > 0 && (
            <label className="flex items-center gap-1 text-[11px] cursor-pointer">
              <Checkbox checked={totalSel === totalSelectable && totalSelectable > 0} onCheckedChange={toggleAll} /> ({totalSel}/{totalSelectable})
            </label>
          )}
          <Button size="sm" variant="outline" className="h-7 text-xs" onClick={downloadAll}><Download className="h-3 w-3 mr-1" /> All Download</Button>
          {totalSel > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap basis-full sm:basis-auto mt-1.5 sm:mt-0">
              <Button size="sm" variant="default" className="h-7 text-xs" onClick={shareSel}><Share2 className="h-3 w-3 mr-1" /> Selected Share</Button>
              <Button size="sm" variant="default" className="h-7 text-xs" onClick={downloadSel}><Download className="h-3 w-3 mr-1" /> Selected Download</Button>
              <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => { setSelImg(new Set()); setSelVid(new Set()); }}>Cancel</Button>
            </div>
          )}
        </div>
      </div>
      <div className="p-3 sm:p-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4">
        {images.map((img: any, idx: number) => {
          const sel = selImg.has(img.id);
          return (
            <div key={img.id} className={`relative group aspect-square rounded-xl overflow-hidden border-2 bg-muted/30 shadow-sm ${sel ? "border-primary" : "border-slate-200 dark:border-slate-800"}`}>
              <VendorImg path={img.screenshot_url} onClick={() => resolvedImageUrls.length && onOpenLightbox(idx)} />
              <div className="absolute top-2 left-2"><Checkbox checked={sel} onCheckedChange={() => setSelImg((p) => { const n = new Set(p); n.has(img.id) ? n.delete(img.id) : n.add(img.id); return n; })} className="bg-white/90" /></div>
              {resolvedImageUrls[idx] && (
                <div className="absolute top-2 right-2 flex gap-1 sm:opacity-0 sm:group-hover:opacity-100 transition">
                  <Button size="icon" variant="secondary" className="h-8 w-8 shadow text-primary" onClick={() => shareNative({ text: vendor?.vendor_name || "Image", fileUrls: [{ url: resolvedImageUrls[idx] }] })} title="Share"><Share2 className="h-3.5 w-3.5" /></Button>
                  <Button size="icon" variant="secondary" className="h-8 w-8 shadow" onClick={() => downloadFiles([resolvedImageUrls[idx]])} title="Download"><Download className="h-3.5 w-3.5" /></Button>
                </div>
              )}
            </div>
          );
        })}
        {videos.map((v: any) => (
          <div key={v.id} className="relative">
            {v.video_type === "mp4" && (
              <div className="absolute top-2 left-2 z-10"><Checkbox checked={selVid.has(v.id)} onCheckedChange={() => setSelVid((p) => { const n = new Set(p); n.has(v.id) ? n.delete(v.id) : n.add(v.id); return n; })} className="bg-white/90" /></div>
            )}
            <VendorVideoCard v={v} />
          </div>
        ))}
      </div>
    </div>
  );
}

function VendorView({ vendor, onClose }: { vendor: any; onClose: () => void }) {
  const [lightbox, setLightbox] = useState<{ urls: string[]; idx: number } | null>(null);
  const { data: images = [] } = useQuery({
    queryKey: ["pd-vendor-images", vendor.id],
    queryFn: async () => (await supabase.from("vendor_quote_images").select("*").eq("vendor_entry_id", vendor.id).order("sort_order")).data || [],
  });
  const { data: videos = [] } = useQuery({
    queryKey: ["pd-vendor-videos", vendor.id],
    queryFn: async () => (await supabase.from("vendor_quote_videos").select("*").eq("vendor_entry_id", vendor.id).order("sort_order")).data || [],
  });
  const { data: notes = [] } = useQuery({
    queryKey: ["pd-vendor-notes", vendor.id],
    queryFn: async () => (await supabase.from("vendor_notes").select("*").eq("vendor_entry_id", vendor.id).order("created_at", { ascending: true })).data || [],
  });

  // Resolve all vendor image signed URLs for lightbox
  const { data: resolvedImageUrls = [] } = useQuery({
    queryKey: ["pd-vendor-image-urls", vendor.id, images.map((i: any) => i.id).join(",")],
    enabled: images.length > 0,
    queryFn: async () => {
      const out: string[] = [];
      for (const img of images) {
        const { data } = await supabase.storage.from("vendor-screenshots").createSignedUrl(img.screenshot_url, 3600);
        if (data?.signedUrl) out.push(data.signedUrl);
      }
      return out;
    },
  });

  return (
    <>
      <Dialog open onOpenChange={(o) => !o && onClose()}>
        <DialogContent className="max-w-5xl w-[calc(100vw-1rem)] sm:w-auto max-h-[92vh] overflow-y-auto overflow-x-hidden overscroll-contain p-0 border-2 border-slate-300 dark:border-slate-700">
          <DialogHeader className="px-4 sm:px-6 pt-5 pb-4 border-b-2 border-slate-300 dark:border-slate-700 bg-card">
            <DialogTitle className="text-lg sm:text-xl font-bold flex items-center gap-2 min-w-0">
              <span className="inline-block w-1.5 h-6 bg-primary rounded-full shrink-0" />
              <span className="truncate">{vendor.vendor_name || "Vendor"}</span>
            </DialogTitle>
            {vendor.description && (
              <p className="text-sm text-muted-foreground whitespace-pre-wrap mt-2 leading-relaxed">{vendor.description}</p>
            )}
          </DialogHeader>
          <div className="px-4 sm:px-6 py-4 sm:py-5 space-y-4 sm:space-y-5">
            {notes.length > 0 && (
              <div className="border-2 border-amber-400/60 rounded-xl overflow-hidden">
                <div className="bg-amber-500/15 border-b-2 border-amber-400/60 px-3 sm:px-4 py-2.5 flex items-center gap-2 flex-wrap">
                  <span className="inline-block w-1.5 h-5 bg-amber-500 rounded-full" />
                  <StickyNote className="h-4 w-4 text-amber-600" />
                  <h4 className="font-bold text-sm">নোট</h4>
                  <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-background border border-amber-400">{notes.length}</span>
                </div>
                <div className="p-3 sm:p-4 space-y-3 bg-amber-50/30 dark:bg-amber-950/10">
                  {notes.map((n: any) => (
                    <div key={n.id} className="relative p-3 pr-24 bg-background border-2 border-amber-400/50 rounded-xl">
                      <div className="absolute top-2 right-2 flex gap-1">
                        <Button size="icon" variant="ghost" className="h-8 w-8 text-primary" onClick={async () => { if (!n.content) return; await shareNative({ text: n.content }); }} title="Share"><Share2 className="h-4 w-4" /></Button>
                        <Button size="icon" variant="ghost" className="h-8 w-8" onClick={async () => { if (!n.content) return; try { await navigator.clipboard.writeText(n.content); toast.success("কপি হয়েছে"); } catch { toast.error("কপি ব্যর্থ"); } }} title="কপি"><Copy className="h-4 w-4" /></Button>
                      </div>
                      <div className="text-sm leading-relaxed">{n.content ? <LinkedText text={n.content} /> : <span className="italic text-muted-foreground">খালি</span>}</div>
                      <p className="text-[10px] text-muted-foreground mt-2">{new Date(n.updated_at).toLocaleString("bn-BD")}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {(images.length > 0 || videos.length > 0) && (
              <VendorMediaPanel vendor={vendor} images={images} videos={videos} resolvedImageUrls={resolvedImageUrls} onOpenLightbox={(idx) => setLightbox({ urls: resolvedImageUrls, idx })} />
            )}
            {notes.length === 0 && images.length === 0 && videos.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-6">কোনো তথ্য নেই।</p>
            )}
          </div>
        </DialogContent>
      </Dialog>
      {lightbox && <ImageLightbox images={lightbox.urls} currentIndex={lightbox.idx} isOpen onClose={() => setLightbox(null)} />}
    </>
  );
}

// Reusable section wrapper — bordered box with colored top strip
function SectionShell({ icon: Icon, title, count, accent = "primary", right, children }: {
  icon: any; title: string; count?: number;
  accent?: "primary" | "amber" | "emerald" | "sky" | "violet" | "slate";
  right?: React.ReactNode; children: React.ReactNode;
}) {
  const stripMap: Record<string, string> = {
    primary: "bg-primary/10",
    amber: "bg-amber-500/15",
    emerald: "bg-emerald-500/15",
    sky: "bg-sky-500/15",
    violet: "bg-violet-500/15",
    slate: "bg-slate-500/10",
  };
  const barMap: Record<string, string> = {
    primary: "bg-primary",
    amber: "bg-amber-500",
    emerald: "bg-emerald-500",
    sky: "bg-sky-500",
    violet: "bg-violet-500",
    slate: "bg-slate-500",
  };
  const iconColor: Record<string, string> = {
    primary: "text-primary",
    amber: "text-amber-600",
    emerald: "text-emerald-600",
    sky: "text-sky-600",
    violet: "text-violet-600",
    slate: "text-slate-600",
  };
  return (
    <section className="bg-card border-2 border-slate-300 dark:border-slate-700 rounded-xl shadow-sm overflow-hidden">
      <div className={`${stripMap[accent]} border-b-2 border-slate-300 dark:border-slate-700 px-4 sm:px-5 py-2.5 flex items-center justify-between gap-3 flex-wrap`}>
        <h2 className="font-bold text-base sm:text-lg flex items-center gap-2.5 min-w-0">
          <span className={`inline-block w-1.5 h-5 ${barMap[accent]} rounded-full shrink-0`} />
          <Icon className={`h-4 w-4 ${iconColor[accent]} shrink-0`} />
          <span className="truncate">{title}</span>
          {typeof count === "number" && (
            <span className="ml-1 text-xs font-bold px-2 py-0.5 rounded-full bg-background border border-slate-300 dark:border-slate-700 text-foreground shrink-0">
              {count}
            </span>
          )}
        </h2>
        {right && <div className="shrink-0 w-full sm:w-auto">{right}</div>}
      </div>
      <div className="p-4 sm:p-5">
        {children}
      </div>
    </section>
  );
}


const ProductDetailPage = () => {
  const { productSlug } = useParams();
  const { isAdmin } = useAuth();
  const navigate = useNavigate();
  const { data: product, isLoading } = useProductBySlug(productSlug);
  const [selectedImages, setSelectedImages] = useState<Set<string>>(new Set());
  const [selectedVideos, setSelectedVideos] = useState<Set<string>>(new Set());
  const [selectedVoices, setSelectedVoices] = useState<Set<string>>(new Set());
  const [selectedNotes, setSelectedNotes] = useState<Set<string>>(new Set());
  const [selectedFiles, setSelectedFiles] = useState<Set<string>>(new Set());
  const [openVendor, setOpenVendor] = useState<any | null>(null);
  const [lightbox, setLightbox] = useState<{ idx: number } | null>(null);
  const [openVideo, setOpenVideo] = useState<any | null>(null);

  const pid = product?.id;

  const { data: videos = [] } = useQuery({
    queryKey: ["pd-videos", pid], enabled: !!pid, staleTime: 0, refetchOnMount: "always",
    queryFn: async () => (await supabase.from("product_videos").select("*").eq("product_id", pid!).order("sort_order")).data || [],
  });
  const { data: files = [] } = useQuery({
    queryKey: ["pd-files", pid], enabled: !!pid, staleTime: 0, refetchOnMount: "always",
    queryFn: async () => (await supabase.from("product_source_files").select("*").eq("product_id", pid!).order("sort_order")).data || [],
  });
  const { data: vendors = [] } = useQuery({
    queryKey: ["pd-vendors", pid], enabled: !!pid, staleTime: 0, refetchOnMount: "always",
    queryFn: async () => {
      const { data } = await supabase.from("vendor_entries").select("*").eq("product_id", pid!).order("created_at", { ascending: false });
      if (!data) return [];
      const ids = data.map((v: any) => v.id);
      if (!ids.length) return data.map((v: any) => ({ ...v, _imgCount: 0, _vidCount: 0, _noteCount: 0, _thumb: null }));
      const [imgs, vids, ntes] = await Promise.all([
        supabase.from("vendor_quote_images").select("vendor_entry_id, screenshot_url, sort_order").in("vendor_entry_id", ids).order("sort_order"),
        supabase.from("vendor_quote_videos").select("vendor_entry_id").in("vendor_entry_id", ids),
        supabase.from("vendor_notes").select("vendor_entry_id").in("vendor_entry_id", ids),
      ]);
      const byImg: Record<string, any[]> = {};
      (imgs.data || []).forEach((i: any) => { (byImg[i.vendor_entry_id] ||= []).push(i); });
      const byVid: Record<string, number> = {};
      (vids.data || []).forEach((i: any) => { byVid[i.vendor_entry_id] = (byVid[i.vendor_entry_id] || 0) + 1; });
      const byNote: Record<string, number> = {};
      (ntes.data || []).forEach((i: any) => { byNote[i.vendor_entry_id] = (byNote[i.vendor_entry_id] || 0) + 1; });
      return data.map((v: any) => ({ ...v, _imgCount: byImg[v.id]?.length || 0, _vidCount: byVid[v.id] || 0, _noteCount: byNote[v.id] || 0, _thumb: byImg[v.id]?.[0]?.screenshot_url || null }));
    },
  });
  const { data: notes = [] } = useQuery({
    queryKey: ["pd-notes", pid], enabled: !!pid, staleTime: 0, refetchOnMount: "always",
    queryFn: async () => (await supabase.from("product_internal_notes").select("*").eq("product_id", pid!).order("created_at", { ascending: true })).data || [],
  });
  const { data: voices = [] } = useQuery({
    queryKey: ["pd-voices", pid], enabled: !!pid, staleTime: 0, refetchOnMount: "always",
    queryFn: async () => (await supabase.from("product_voices").select("*").eq("product_id", pid!).order("sort_order")).data || [],
  });

  if (isLoading) return <div className="flex items-center justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  if (!product) return <div className="max-w-[1400px] mx-auto px-4 py-10 text-center text-muted-foreground">প্রোডাক্ট পাওয়া যায়নি</div>;

  const images = product.product_images || [];
  const imageUrls = images.map((i) => i.image_url);

  const totalSelected = selectedImages.size + selectedVideos.size;
  const totalSelectable = images.length + videos.filter((v: any) => v.video_type === "mp4").length;
  const toggleImg = (url: string) => setSelectedImages((p) => { const n = new Set(p); n.has(url) ? n.delete(url) : n.add(url); return n; });
  const toggleVid = (id: string) => setSelectedVideos((p) => { const n = new Set(p); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const toggleAll = () => {
    if (totalSelected === totalSelectable) { setSelectedImages(new Set()); setSelectedVideos(new Set()); }
    else { setSelectedImages(new Set(imageUrls)); setSelectedVideos(new Set(videos.filter((v: any) => v.video_type === "mp4").map((v: any) => v.id))); }
  };
  const resolveMediaUrls = async (imgSet: Set<string>, vidSet: Set<string>) => {
    const urls: { url: string; filename?: string }[] = Array.from(imgSet).map((u) => ({ url: u }));
    for (const vid of vidSet) {
      const v = videos.find((x: any) => x.id === vid);
      if (v && v.video_type === "mp4") {
        const u = await signedUrl("product-videos", v.url);
        if (u) urls.push({ url: u, filename: v.url.split("/").pop() });
      }
    }
    return urls;
  };
  const handleDownload = async () => {
    if (totalSelected === 0) return toast.error("কোনো মিডিয়া সিলেক্ট নেই");
    toast.info(`${totalSelected} টি ডাউনলোড হচ্ছে...`);
    const urls = await resolveMediaUrls(selectedImages, selectedVideos);
    await downloadFiles(urls.map((u) => u.url));
  };
  const handleShareSelected = async () => {
    if (totalSelected === 0) return toast.error("কোনো মিডিয়া সিলেক্ট নেই");
    toast.info(`${totalSelected} টি Share হচ্ছে...`);
    const urls = await resolveMediaUrls(selectedImages, selectedVideos);
    await shareNative({ fileUrls: urls });
  };
  const handleShareAll = async () => {
    const allImgs = new Set(imageUrls);
    const allVids = new Set(videos.filter((v: any) => v.video_type === "mp4").map((v: any) => v.id));
    const linkVids = videos.filter((v: any) => v.video_type !== "mp4").map((v: any) => v.url);
    toast.info("সব Share হচ্ছে...");
    const urls = await resolveMediaUrls(allImgs, allVids);
    await shareNative({ text: joinShareText(linkVids), fileUrls: urls });
  };
  const handleDownloadAll = async () => {
    const allImgs = new Set(imageUrls);
    const allVids = new Set(videos.filter((v: any) => v.video_type === "mp4").map((v: any) => v.id));
    const urls = await resolveMediaUrls(allImgs, allVids);
    if (!urls.length) return toast.error("কিছু নেই");
    await downloadFiles(urls.map((u) => u.url));
  };

  const totalMedia = images.length + videos.length + voices.length;

  const shareVoice = async (v: any) => {
    toast.message("Voice প্রস্তুত হচ্ছে...");
    const { data } = await supabase.storage.from("product-voices").createSignedUrl(v.url, 3600);
    const url = data?.signedUrl;
    if (!url) return toast.error("Voice তৈরি হয়নি");
    const fallbackName = v.url.split("/").pop() || "voice.ogg";
    let voiceFile: File | null = null;
    try {
      voiceFile = await ensureOpusVoiceFileFromUrl(url, getVoiceShareFilename(fallbackName));
    } catch {
      try {
        const res = await fetch(url);
        const blob = await res.blob();
        voiceFile = new File([blob], fallbackName, { type: blob.type || "audio/ogg" });
        toast.message("ভয়েস প্রস্তুত করা যায়নি, original ফাইল share হচ্ছে");
      } catch {
        return toast.error("Voice তৈরি হয়নি");
      }
    }
    const ok = await shareNative({
      files: [voiceFile],
      text: v.caption || product.name_bn || "Voice",
      title: product.name_bn || "Voice Share",
      fileFailureBehavior: "download",
      textFailureBehavior: "none",
    });
    if (!ok) toast.error("Voice share করা যায়নি");
  };

  const downloadVoice = async (v: any) => {
    const { data } = await supabase.storage.from("product-voices").createSignedUrl(v.url, 3600, { download: v.url.split("/").pop() });
    if (data?.signedUrl) window.open(data.signedUrl, "_blank");
  };


  return (
    <div className="max-w-[1400px] mx-auto px-3 sm:px-4 py-4 sm:py-6 space-y-5 sm:space-y-7">
      <nav className="text-xs text-muted-foreground flex items-center gap-1 flex-wrap">
        <Link to="/" className="hover:text-foreground">হোম</Link>
        <ChevronRight className="h-3 w-3" />
        {product.category?.parent && (<><Link to={`/category/${product.category.parent.slug}`} className="hover:text-foreground">{product.category.parent.name_bn}</Link><ChevronRight className="h-3 w-3" /></>)}
        {product.category && (<><Link to={`/category/${product.category.slug}`} className="hover:text-foreground">{product.category.name_bn}</Link><ChevronRight className="h-3 w-3" /></>)}
        <span className="text-foreground truncate">{product.name_bn}</span>
      </nav>

      {/* 1. Title */}
      <div className="flex items-start justify-between gap-3 pb-1">
        <div className="min-w-0 flex-1">
          <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="mb-2 -ml-2 touch-manipulation"><ArrowLeft className="h-4 w-4 mr-1" /> ফিরে যান</Button>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-foreground tracking-tight leading-tight">{product.name_bn}</h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">{product.name}</p>
          {product.sku && <p className="text-[11px] text-muted-foreground mt-0.5 font-mono">SKU: {product.sku}</p>}
        </div>
        {isAdmin && (
          <Button onClick={() => navigate(`/admin/products/${product.id}/edit`)} size="sm" className="touch-manipulation shrink-0">
            <Edit className="h-4 w-4 sm:mr-2" /> <span className="hidden sm:inline">এডিট</span>
          </Button>
        )}
      </div>

      {/* 2. Price */}
      {(() => {
        const priceList = parsePrices(product.price_text);
        if (priceList.length === 0) return null;
        return (
          <SectionShell icon={Tag} title="মূল্য" count={priceList.length}>
            <div className="divide-y divide-dashed divide-primary/20">
              {priceList.map((p, i) => (
                <div key={i} className="flex items-baseline flex-wrap gap-x-2 gap-y-0.5 py-1.5 first:pt-0 last:pb-0">
                  {p.price && <span className="text-base sm:text-lg font-bold text-primary tracking-tight">{ensureTaka(p.price)}</span>}
                  {p.details && <span className="text-xs text-muted-foreground">{p.details}</span>}
                </div>
              ))}
            </div>
          </SectionShell>
        );
      })()}

      {/* 3. Specifications */}
      {product.product_specifications && product.product_specifications.length > 0 && (
        <SectionShell icon={ListChecks} title="স্পেসিফিকেশন" count={product.product_specifications.length} accent="violet">
          <div className="divide-y-2 divide-dashed divide-slate-200 dark:divide-slate-800">
            {product.product_specifications.map((s) => {
              const label = s.spec_name_bn || s.spec_name;
              const raw = s.spec_value_bn || s.spec_value || "";
              const values = raw.split("|").map((v) => v.trim()).filter(Boolean);
              const copyText = `${label}? ${values.map((v, i) => `${i + 1}. ${v}`).join("  ")}`;
              return (
                <div key={s.id} className="space-y-2 py-3 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">{label}</div>
                    {values.length > 0 && (
                      <button
                        type="button"
                        onClick={() => { navigator.clipboard.writeText(copyText); toast.success("কপি হয়েছে"); }}
                        className="inline-flex items-center gap-1 px-2 py-1 text-xs rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                        aria-label="কপি"
                      >
                        <Copy className="h-3.5 w-3.5" /> কপি
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {values.map((v, i) => (
                      <span key={i} className="px-3 py-1.5 border-2 border-slate-300 dark:border-slate-700 rounded-lg bg-background text-sm text-foreground font-medium">
                        <span className="text-muted-foreground mr-1">{i + 1}.</span>{v}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </SectionShell>
      )}

      {/* 4. Media */}
      <SectionShell
        icon={ImageIc}
        title="মিডিয়া"
        count={totalMedia}
        accent="sky"
        right={totalMedia > 0 ? (
          <div className="flex items-center gap-1.5 flex-wrap w-full sm:w-auto">
            {totalSelectable > 0 && (
              <label className="flex items-center gap-1.5 text-xs cursor-pointer touch-manipulation">
                <Checkbox checked={totalSelected === totalSelectable && totalSelectable > 0} onCheckedChange={toggleAll} />
                ({totalSelected}/{totalSelectable})
              </label>
            )}
            <Button size="sm" variant="outline" className="h-8 text-xs touch-manipulation" onClick={handleDownloadAll}><Download className="h-3.5 w-3.5 mr-1" /> All Download</Button>
            {totalSelected > 0 && (
              <div className="flex items-center gap-1.5 flex-wrap basis-full sm:basis-auto mt-1.5 sm:mt-0">
                <Button size="sm" className="h-8 text-xs touch-manipulation" onClick={handleShareSelected}><Share2 className="h-3.5 w-3.5 mr-1" /> Selected Share</Button>
                <Button size="sm" className="h-8 text-xs touch-manipulation" onClick={handleDownload}><Download className="h-3.5 w-3.5 mr-1" /> Selected Download</Button>
                <Button size="sm" variant="ghost" className="h-8 text-xs touch-manipulation" onClick={() => { setSelectedImages(new Set()); setSelectedVideos(new Set()); }}>Cancel</Button>
              </div>
            )}
          </div>
        ) : undefined}
      >
        {totalMedia === 0 ? (
          <div className="py-10 text-center text-muted-foreground text-sm"><Package className="h-10 w-10 mx-auto mb-2 opacity-50" />কোনো মিডিয়া নেই</div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
            {images.map((img, idx) => {
              const sel = selectedImages.has(img.image_url);
              return (
                <div key={img.id} className="space-y-1">
                  <div className={`relative group border-2 rounded-xl overflow-hidden bg-muted/30 shadow-sm ${sel ? "border-primary" : "border-slate-200 dark:border-slate-800"}`}>
                    <img src={img.image_url} alt={img.alt_text || ""} className="w-full aspect-square object-contain cursor-zoom-in" loading="lazy" onClick={() => setLightbox({ idx })} />
                    <div className="absolute top-2 left-2"><Checkbox checked={sel} onCheckedChange={() => toggleImg(img.image_url)} className="bg-white/90" /></div>
                    <div className="absolute bottom-2 right-2 flex gap-1 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                      <button onClick={(e) => { e.stopPropagation(); shareNative({ text: img.alt_text || product.name_bn || "Image", fileUrls: [{ url: img.image_url }] }); }} className="bg-background/90 hover:bg-background p-2 rounded-md shadow-sm text-primary touch-manipulation" title="Share">
                        <Share2 className="h-3.5 w-3.5" />
                      </button>
                      <button onClick={(e) => { e.stopPropagation(); downloadFiles([img.image_url]); }} className="bg-background/90 hover:bg-background p-2 rounded-md shadow-sm touch-manipulation" title="Download">
                        <Download className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  {isAdmin && <MediaInfo mediaType="image" mediaId={img.id} caption={(img as any).caption} />}
                </div>
              );
            })}
            {videos.map((v: any) => (
              <div key={v.id} className="space-y-1">
                <ProductVideoTile
                  v={v}
                  onClick={() => setOpenVideo(v)}
                  selected={selectedVideos.has(v.id)}
                  onToggleSelect={() => toggleVid(v.id)}
                />
                {isAdmin && <MediaInfo mediaType="video" mediaId={v.id} caption={v.caption} />}
              </div>
            ))}
            {voices.map((v: any) => (
              <div key={v.id} className="space-y-1 border-2 border-violet-300 dark:border-violet-800 rounded-xl p-2 bg-violet-50/40 dark:bg-violet-950/15">
                <div className="flex items-center gap-2 text-xs font-semibold text-violet-700 dark:text-violet-300">
                  <Mic className="h-3.5 w-3.5" /> Voice
                </div>
                <VoicePlayer path={v.url} />
                {v.caption && <p className="text-[11px] text-foreground line-clamp-2 px-1">{v.caption}</p>}
                <div className="flex gap-1.5">
                  <Button size="sm" variant="outline" className="h-7 text-[11px] flex-1" onClick={() => shareVoice(v)}>
                    <Share2 className="h-3 w-3 mr-1" /> Share
                  </Button>
                  <Button size="sm" variant="ghost" className="h-7 px-2 text-[11px]" onClick={() => downloadVoice(v)}>
                    <Download className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </SectionShell>

      {/* 5. Notes */}
      {isAdmin && notes.length > 0 && (() => {
        const toggleNote = (id: string) => setSelectedNotes((p) => { const n = new Set(p); n.has(id) ? n.delete(id) : n.add(id); return n; });
        const shareSelNotes = async () => { const arr = notes.filter((n: any) => selectedNotes.has(n.id)).map((n: any) => n.content); const t = joinShareText(arr); if (!t) return toast.error("সিলেক্ট করুন"); await shareNative({ text: t }); };
        return (
          <SectionShell icon={StickyNote} title="অভ্যন্তরীণ নোট" count={notes.length} accent="amber" right={
            selectedNotes.size > 0 ? (
              <div className="flex items-center gap-1.5 flex-wrap w-full sm:w-auto">
                <Button size="sm" className="h-8 text-xs" onClick={shareSelNotes}><Share2 className="h-3.5 w-3.5 mr-1" /> Selected Share ({selectedNotes.size})</Button>
                <Button size="sm" variant="ghost" className="h-8 text-xs" onClick={() => setSelectedNotes(new Set())}>Cancel</Button>
              </div>
            ) : undefined
          }>
            <div className="space-y-3">
              {notes.map((n: any) => (
                <div key={n.id} className="relative bg-amber-50/50 dark:bg-amber-950/15 border-2 border-amber-400/60 rounded-xl p-3.5 pr-28 pl-10">
                  <div className="absolute top-3 left-2.5"><Checkbox checked={selectedNotes.has(n.id)} onCheckedChange={() => toggleNote(n.id)} /></div>
                  <div className="absolute top-2 right-2 flex gap-1">
                    <Button size="icon" variant="ghost" className="h-9 w-9 sm:h-8 sm:w-8 text-primary touch-manipulation" onClick={async () => { if (!n.content) return; await shareNative({ text: n.content }); }} title="Share"><Share2 className="h-4 w-4" /></Button>
                    <Button size="icon" variant="ghost" className="h-9 w-9 sm:h-8 sm:w-8 touch-manipulation hover:bg-amber-100 dark:hover:bg-amber-900/30"
                      onClick={async () => { if (!n.content) return; try { await navigator.clipboard.writeText(n.content); toast.success("কপি হয়েছে"); } catch { toast.error("কপি ব্যর্থ"); } }}
                      title="কপি"><Copy className="h-4 w-4" /></Button>
                  </div>
                  <div className="text-sm text-foreground leading-relaxed">{n.content ? <LinkedText text={n.content} /> : <span className="text-muted-foreground italic">খালি</span>}</div>
                  <p className="text-[10px] text-muted-foreground mt-2">{new Date(n.updated_at).toLocaleString("bn-BD")}</p>
                </div>
              ))}
            </div>
          </SectionShell>
        );
      })()}

      {/* 6. Vendors */}
      {isAdmin && vendors.length > 0 && (
        <SectionShell icon={Users} title="Vendor Pricing Log" count={vendors.length} accent="emerald">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
            {vendors.map((v: any) => (
              <button key={v.id} onClick={() => setOpenVendor(v)} className="w-full text-left border-2 border-slate-300 dark:border-slate-700 rounded-xl overflow-hidden bg-card hover:border-primary hover:shadow-lg active:scale-[0.98] transition-all duration-150 touch-manipulation">
                <div className="aspect-square bg-gradient-to-br from-muted/30 to-muted/60 relative">
                  {v._thumb ? <VendorImg path={v._thumb} /> : (
                    <div className="w-full h-full flex items-center justify-center text-muted-foreground/40"><ImageIcon className="h-12 w-12" /></div>
                  )}
                </div>
                <div className="p-2.5 sm:p-3 border-t-2 border-slate-200 dark:border-slate-800">
                  <div className="text-sm font-semibold truncate group-hover:text-primary transition-colors">{v.vendor_name || "(নাম নেই)"}</div>
                  {v.description && <div className="text-[11px] text-muted-foreground line-clamp-2 mt-0.5 leading-snug">{v.description}</div>}
                </div>
              </button>
            ))}
          </div>
        </SectionShell>
      )}

      {/* 7. Source Files */}
      {files.length > 0 && (() => {
        const toggleFile = (id: string) => setSelectedFiles((p) => { const n = new Set(p); n.has(id) ? n.delete(id) : n.add(id); return n; });
        const resolveFiles = async (list: any[]) => {
          const out: { f: any; href: string }[] = [];
          for (const f of list) {
            const href = f.storage_type === "drive" ? f.url : await signedUrl("product-source-files", f.url);
            if (href) out.push({ f, href });
          }
          return out;
        };
        const shareList = async (list: any[]) => {
          if (!list.length) return toast.error("খালি");
          toast.message("Files প্রস্তুত হচ্ছে...");
          const resolved = await resolveFiles(list);
          if (!resolved.length) return toast.error("কিছু প্রস্তুত হয়নি");
          const uploadFiles = resolved
            .filter((r) => r.f.storage_type === "upload")
            .map((r) => ({ url: r.href, filename: r.f.label || `${r.f.file_type}-file` }));
          const linkText = joinShareText(
            resolved
              .filter((r) => r.f.storage_type !== "upload")
              .map((r) => `${r.f.label || r.f.file_type}\n${r.href}`)
          );
          const ok = await shareNative({
            title: product.name_bn || "Source Files",
            text: linkText || undefined,
            fileUrls: uploadFiles,
            fileFailureBehavior: "download",
            textFailureBehavior: "none",
          });
          if (!ok && linkText) {
            try {
              await navigator.clipboard.writeText(linkText);
              toast.success("লিংক কপি হয়েছে");
            } catch {
              toast.error("Share করা যায়নি");
            }
          } else if (!ok) {
            toast.error("Share করা যায়নি");
          }
        };
        const shareOne = async (f: any) => {
          const href = f.storage_type === "drive" ? f.url : await signedUrl("product-source-files", f.url);
          if (!href) return toast.error("লিংক প্রস্তুত হচ্ছে...");
          if (f.storage_type === "upload") {
            const ok = await shareNative({
              title: f.label || product.name_bn || "Source File",
              text: f.label || f.file_type,
              fileUrls: [{ url: href, filename: f.label || `${f.file_type}-file` }],
              fileFailureBehavior: "download",
              textFailureBehavior: "none",
            });
            if (!ok) toast.error("Share করা যায়নি");
            return;
          }

          const ok = await shareNative({
            title: f.label || product.name_bn || "Source File",
            text: href,
            textFailureBehavior: "none",
          });
          if (!ok) {
            window.open(href, "_blank", "noopener,noreferrer");
          }
        };
        const downloadList = async (list: any[]) => {
          if (!list.length) return toast.error("খালি");
          const resolved = await resolveFiles(list);
          for (const r of resolved) {
            if (r.f.storage_type === "upload") await downloadFiles([r.href]);
            else window.open(r.href, "_blank");
          }
        };
        const selList = files.filter((f: any) => selectedFiles.has(f.id));
        return (
          <SectionShell icon={FolderOpen} title="Source Files" count={files.length} accent="slate" right={
            <div className="flex items-center gap-1.5 flex-wrap w-full sm:w-auto">
              <Button size="sm" variant="outline" className="h-8 text-xs text-primary" onClick={() => shareList(files)}><Share2 className="h-3.5 w-3.5 mr-1" /> Share All</Button>
              <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => downloadList(files)}><Download className="h-3.5 w-3.5 mr-1" /> All Download</Button>
              {selList.length > 0 && (
                <div className="flex items-center gap-1.5 flex-wrap basis-full sm:basis-auto mt-1.5 sm:mt-0">
                  <Button size="sm" className="h-8 text-xs" onClick={() => shareList(selList)}><Share2 className="h-3.5 w-3.5 mr-1" /> Selected Share ({selList.length})</Button>
                  <Button size="sm" className="h-8 text-xs" onClick={() => downloadList(selList)}><Download className="h-3.5 w-3.5 mr-1" /> Selected Download</Button>
                  <Button size="sm" variant="ghost" className="h-8 text-xs" onClick={() => setSelectedFiles(new Set())}>Cancel</Button>
                </div>
              )}
            </div>
          }>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">{files.map((f: any) => <SourceFileRow key={f.id} f={f} selected={selectedFiles.has(f.id)} onToggle={() => toggleFile(f.id)} onShare={shareOne} />)}</div>
          </SectionShell>
        );
      })()}


      {openVendor && <VendorView vendor={openVendor} onClose={() => setOpenVendor(null)} />}
      {openVideo && <VideoModal video={openVideo} onClose={() => setOpenVideo(null)} />}
      {lightbox && imageUrls.length > 0 && (
        <ImageLightbox images={imageUrls} currentIndex={lightbox.idx} isOpen onClose={() => setLightbox(null)} />
      )}
    </div>
  );
};

export default ProductDetailPage;
