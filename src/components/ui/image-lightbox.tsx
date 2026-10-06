import { useState, useEffect, useCallback, useRef } from "react";
import { X, ChevronLeft, ChevronRight, ZoomIn, ZoomOut, RotateCcw, Share2, Download } from "lucide-react";
import { Dialog, DialogContent } from "./dialog";

interface ImageLightboxProps {
  images: string[];
  currentIndex: number;
  isOpen: boolean;
  onClose: () => void;
  onIndexChange?: (index: number) => void;
  showFileActions?: boolean;
}

const ImageLightbox = ({ images, currentIndex, isOpen, onClose, onIndexChange, showFileActions = false }: ImageLightboxProps) => {
  const [index, setIndex] = useState(currentIndex);
  const historyPushedRef = useRef(false);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const [scale, setScale] = useState(1);
  const [translate, setTranslate] = useState({ x: 0, y: 0 });
  const lastPinchDistRef = useRef<number | null>(null);
  const imgContainerRef = useRef<HTMLDivElement>(null);
  const isDraggingRef = useRef(false);
  const dragStartRef = useRef<{ x: number; y: number; tx: number; ty: number } | null>(null);

  const clampTranslate = useCallback((tx: number, ty: number, s: number) => {
    if (s <= 1) return { x: 0, y: 0 };
    const container = imgContainerRef.current;
    if (!container) return { x: tx, y: ty };
    const img = container.querySelector('img');
    if (!img) return { x: tx, y: ty };
    const cw = container.clientWidth;
    const ch = container.clientHeight;
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    if (!iw || !ih) return { x: tx, y: ty };
    const displayScale = Math.min((cw - 32) / iw, (ch - 32) / ih); // account for p-4
    const displayW = iw * displayScale;
    const displayH = ih * displayScale;
    const maxTx = Math.max(0, (displayW * s - cw) / 2);
    const maxTy = Math.max(0, (displayH * s - ch) / 2);
    return {
      x: Math.max(-maxTx, Math.min(maxTx, tx)),
      y: Math.max(-maxTy, Math.min(maxTy, ty)),
    };
  }, []);

  // Store onClose in a ref so handlePopState never depends on it
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    setIndex(currentIndex);
  }, [currentIndex]);

  // Reset zoom when image changes
  useEffect(() => {
    setScale(1);
    setTranslate({ x: 0, y: 0 });
  }, [index]);

  // handlePopState has NO dependencies — uses ref for onClose
  useEffect(() => {
    if (!isOpen) return;

    const handlePopState = (e: PopStateEvent) => {
      if (e.state?.modal === true || !e.state?.lightbox) {
        historyPushedRef.current = false;
        onCloseRef.current();
      }
    };

    window.history.pushState({ lightbox: true, modal: true }, "");
    historyPushedRef.current = true;
    window.addEventListener("popstate", handlePopState);

    return () => {
      window.removeEventListener("popstate", handlePopState);
      if (historyPushedRef.current) {
        historyPushedRef.current = false;
        window.history.back();
      }
    };
  }, [isOpen]); // Only depends on isOpen — no more cycling!

  const handlePrev = () => {
    if (scale > 1) return; // Don't navigate while zoomed
    const newIndex = index > 0 ? index - 1 : images.length - 1;
    setIndex(newIndex);
    onIndexChange?.(newIndex);
  };

  const handleNext = () => {
    if (scale > 1) return;
    const newIndex = index < images.length - 1 ? index + 1 : 0;
    setIndex(newIndex);
    onIndexChange?.(newIndex);
  };

  // Swipe detection
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 1 && scale <= 1) {
      touchStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    } else if (e.touches.length === 2) {
      // Pinch start
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      lastPinchDistRef.current = dist;
      touchStartRef.current = null; // Cancel swipe
    }
    
    // Pan while zoomed (single finger)
    if (e.touches.length === 1 && scale > 1) {
      isDraggingRef.current = true;
      dragStartRef.current = {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY,
        tx: translate.x,
        ty: translate.y
      };
      touchStartRef.current = null;
    }
  }, [scale, translate]);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      // Pinch zoom
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      if (lastPinchDistRef.current !== null) {
        const delta = dist / lastPinchDistRef.current;
        setScale(prev => {
          const next = Math.min(Math.max(prev * delta, 1), 5);
          if (next <= 1) {
            setTranslate({ x: 0, y: 0 });
          } else {
            setTranslate(t => clampTranslate(t.x * (next / prev), t.y * (next / prev), next));
          }
          return next;
        });
        lastPinchDistRef.current = dist;
      }
      e.preventDefault();
    }
    
    // Pan while zoomed
    if (e.touches.length === 1 && isDraggingRef.current && dragStartRef.current && scale > 1) {
      const dx = e.touches[0].clientX - dragStartRef.current.x;
      const dy = e.touches[0].clientY - dragStartRef.current.y;
      const raw = { x: dragStartRef.current.tx + dx, y: dragStartRef.current.ty + dy };
      setTranslate(clampTranslate(raw.x, raw.y, scale));
      e.preventDefault();
    }
  }, [scale]);

  const handleTouchEnd = useCallback((e: React.TouchEvent) => {
    // Pinch end
    if (lastPinchDistRef.current !== null && e.touches.length < 2) {
      lastPinchDistRef.current = null;
    }
    
    // Pan end
    if (isDraggingRef.current) {
      isDraggingRef.current = false;
      dragStartRef.current = null;
      // Clamp final position
      setTranslate(t => clampTranslate(t.x, t.y, scale));
    }
    
    // Swipe detection (only when not zoomed)
    if (touchStartRef.current && scale <= 1) {
      const dx = e.changedTouches[0].clientX - touchStartRef.current.x;
      const dy = e.changedTouches[0].clientY - touchStartRef.current.y;
      const absDx = Math.abs(dx);
      const absDy = Math.abs(dy);
      
      if (absDx > 50 && absDx > absDy * 1.5) {
        if (dx < 0) handleNext();
        else handlePrev();
      }
      touchStartRef.current = null;
    }
  }, [scale, handleNext, handlePrev]);

  // Desktop scroll wheel zoom
  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    setScale(prev => {
      const next = prev * delta;
      if (next <= 1) {
        setTranslate({ x: 0, y: 0 });
        return 1;
      }
      const clamped = Math.min(next, 5);
      setTranslate(t => clampTranslate(t.x * (clamped / prev), t.y * (clamped / prev), clamped));
      return clamped;
    });
  }, [clampTranslate]);

  const resetZoom = () => {
    setScale(1);
    setTranslate({ x: 0, y: 0 });
  };

  const zoomIn = () => setScale(prev => Math.min(prev * 1.5, 5));
  const zoomOut = () => {
    setScale(prev => {
      const next = prev / 1.5;
      if (next <= 1) {
        setTranslate({ x: 0, y: 0 });
        return 1;
      }
      setTranslate(t => clampTranslate(t.x * (next / prev), t.y * (next / prev), next));
      return next;
    });
  };

  const imageFile = async () => {
    const response = await fetch(images[index]);
    const blob = await response.blob();
    return new File([blob], `note-photo-${index + 1}.${blob.type.includes("png") ? "png" : "jpg"}`, { type: blob.type || "image/jpeg" });
  };
  const downloadImage = async () => {
    const file = await imageFile();
    const href = URL.createObjectURL(file); const anchor = document.createElement("a"); anchor.href = href; anchor.download = file.name; anchor.click(); URL.revokeObjectURL(href);
  };
  const shareImage = async () => {
    const file = await imageFile();
    if (navigator.share && navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: file.name });
    else await downloadImage();
  };

  if (images.length === 0) return null;

  return (
    <Dialog open={isOpen} onOpenChange={() => { /* Only close via X button or back button */ }}>
      <DialogContent
        className="w-full h-[100dvh] max-w-full max-h-full m-0 p-0 bg-black/95 border-0 rounded-none overflow-hidden flex items-center justify-center"
        onInteractOutside={(e) => e.preventDefault()}
        onPointerDownOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => { e.preventDefault(); onClose(); }}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-50 w-10 h-10 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center hover:bg-white/30 transition-colors"
        >
          <X className="w-6 h-6 text-white" />
        </button>

        {/* Zoom Controls */}
        <div className="absolute top-4 left-4 z-50 flex gap-2">
          <button
            onClick={zoomIn}
            className="w-10 h-10 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center hover:bg-white/30 transition-colors"
          >
            <ZoomIn className="w-5 h-5 text-white" />
          </button>
          <button
            onClick={zoomOut}
            className="w-10 h-10 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center hover:bg-white/30 transition-colors"
          >
            <ZoomOut className="w-5 h-5 text-white" />
          </button>
          {scale > 1 && (
            <button
              onClick={resetZoom}
              className="w-10 h-10 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center hover:bg-white/30 transition-colors"
            >
              <RotateCcw className="w-5 h-5 text-white" />
            </button>
          )}
        </div>

        {showFileActions && (
          <div className="absolute bottom-5 right-4 z-50 flex gap-2">
            <button onClick={() => void shareImage()} aria-label="Share image" className="w-11 h-11 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center hover:bg-white/30 transition-colors"><Share2 className="w-5 h-5 text-white" /></button>
            <button onClick={() => void downloadImage()} aria-label="Download image" className="w-11 h-11 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center hover:bg-white/30 transition-colors"><Download className="w-5 h-5 text-white" /></button>
          </div>
        )}

        {/* Image with touch/zoom support */}
        <div
          ref={imgContainerRef}
          className="w-full h-full flex items-center justify-center p-4 select-none"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onWheel={handleWheel}
          style={{ touchAction: scale > 1 ? "none" : "pan-y" }}
        >
          <img
            src={images[index]}
            alt={`Image ${index + 1}`}
            className="max-w-full max-h-full object-contain transition-transform duration-100"
            style={{
              transform: `scale(${scale}) translate(${translate.x / scale}px, ${translate.y / scale}px)`,
            }}
            draggable={false}
          />
        </div>

        {/* Navigation Arrows */}
        {images.length > 1 && scale <= 1 && (
          <>
            <button
              onClick={handlePrev}
              className="absolute left-4 top-1/2 -translate-y-1/2 w-12 h-12 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center hover:bg-white/30 transition-colors"
            >
              <ChevronLeft className="w-7 h-7 text-white" />
            </button>
            <button
              onClick={handleNext}
              className="absolute right-4 top-1/2 -translate-y-1/2 w-12 h-12 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center hover:bg-white/30 transition-colors"
            >
              <ChevronRight className="w-7 h-7 text-white" />
            </button>
          </>
        )}

        {/* Image Counter + Zoom indicator */}
        {images.length > 1 && (
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 px-4 py-2 bg-white/20 backdrop-blur-sm rounded-full text-white text-sm font-medium">
            {index + 1} / {images.length}{scale > 1 ? ` · ${Math.round(scale * 100)}%` : ""}
          </div>
        )}
        {images.length <= 1 && scale > 1 && (
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 px-4 py-2 bg-white/20 backdrop-blur-sm rounded-full text-white text-sm font-medium">
            {Math.round(scale * 100)}%
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default ImageLightbox;
