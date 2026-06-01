// Stage 11 — desktop-only keyboard shortcut hint pill.
// Auto-hides after 8s; user can dismiss manually (persists via sessionStorage).
import { useEffect, useState } from "react";
import { X } from "lucide-react";

const KEY = "pf.kbdHint.dismissed";

interface Props { bn?: boolean }

export default function KeyboardHintBar({ bn }: Props) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (sessionStorage.getItem(KEY) === "1") return;
    const show = setTimeout(() => setVisible(true), 1200);
    const hide = setTimeout(() => setVisible(false), 1200 + 8000);
    return () => { clearTimeout(show); clearTimeout(hide); };
  }, []);

  const dismiss = () => {
    setVisible(false);
    try { sessionStorage.setItem(KEY, "1"); } catch {}
  };

  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="hidden md:flex fixed bottom-4 right-4 z-30 items-center gap-2 rounded-full border border-border bg-background/95 backdrop-blur px-3 py-1.5 shadow-lg text-[11px] animate-in fade-in slide-in-from-bottom-2 duration-300"
    >
      <Kbd>⌘</Kbd><Kbd>S</Kbd>
      <span className="text-muted-foreground">{bn ? "সেভ" : "Save"}</span>
      <span className="text-border">·</span>
      <Kbd>⌘</Kbd><Kbd>P</Kbd>
      <span className="text-muted-foreground">PDF</span>
      <span className="text-border">·</span>
      <Kbd>←</Kbd><Kbd>→</Kbd>
      <span className="text-muted-foreground">{bn ? "লেআউট" : "Layouts"}</span>
      <button
        onClick={dismiss}
        aria-label={bn ? "বন্ধ করুন" : "Dismiss"}
        className="ml-1 grid h-5 w-5 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground transition"
      >
        <X className="h-3 w-3" />
      </button>
    </div>
  );
}

function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="rounded border border-border bg-muted/60 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-foreground leading-none">
      {children}
    </kbd>
  );
}
