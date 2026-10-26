import { useEffect, useState } from "react";
import { Download, X } from "lucide-react";

type BIP = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
const HIDE_KEY = "pf-install-hidden-until";
let deferred: BIP | null = null;
if (typeof window !== "undefined") window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferred = e as BIP; window.dispatchEvent(new Event("pf-install-ready")); });

export const isInstalled = () => typeof window !== "undefined" && (window.matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true);
const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent);
const isMobile = () => /android|iphone|ipad|ipod|mobile/i.test(navigator.userAgent);

/** Opens the phone's install prompt, or shows iPhone steps. Home-screen only — no offline cache. */
export async function installApp(): Promise<"ok" | "ios" | "none"> {
  if (deferred) { await deferred.prompt(); await deferred.userChoice.catch(() => null); deferred = null; return "ok"; }
  return isIos() ? "ios" : "none";
}

export function InstallHelp({ kind, onClose }: { kind: "ios" | "none"; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-foreground/40 p-3" onClick={onClose}>
      <div className="w-full max-w-md rounded-xl border-2 border-border bg-card p-4 text-card-foreground" onClick={(e) => e.stopPropagation()}>
        <p className="mb-2 text-lg font-bold">মোবাইলে অ্যাপ নামানোর নিয়ম</p>
        {kind === "ios"
          ? <p className="text-base">Safari-র নিচে <b>Share</b> (চারকোনা বক্স থেকে উপরে তীর) চাপুন → <b>Add to Home Screen</b> → <b>Add</b>।</p>
          : <p className="text-base">ব্রাউজারের উপরের ⋮ মেনু চাপুন → <b>Install app</b> বা <b>Add to Home screen</b> চাপুন।</p>}
        <button type="button" data-ro-ok className="mt-3 w-full rounded-md bg-primary py-2 font-bold text-primary-foreground" onClick={onClose}>ঠিক আছে</button>
      </div>
    </div>
  );
}

/** Slim bottom bar on phones; ✕ hides it for 7 days; never shown when already installed. */
export default function InstallAppBar() {
  const [show, setShow] = useState(false);
  const [help, setHelp] = useState<"ios" | "none" | null>(null);
  useEffect(() => {
    const check = () => {
      const until = Number(localStorage.getItem(HIDE_KEY) || 0);
      setShow(isMobile() && !isInstalled() && Date.now() > until && (!!deferred || isIos()));
    };
    check();
    window.addEventListener("pf-install-ready", check);
    window.addEventListener("appinstalled", () => setShow(false));
    return () => window.removeEventListener("pf-install-ready", check);
  }, []);
  if (help) return <InstallHelp kind={help} onClose={() => setHelp(null)} />;
  if (!show) return null;
  return (
    <div className="fixed inset-x-2 bottom-[4.5rem] z-[60] flex items-center gap-2 rounded-lg border-2 border-primary bg-card px-3 py-2 text-card-foreground shadow-lg lg:hidden">
      <button type="button" data-ro-ok className="flex flex-1 items-center gap-2 text-left text-sm font-bold" onClick={async () => { const r = await installApp(); if (r === "ok") setShow(false); else setHelp(r); }}>
        <Download className="h-5 w-5 shrink-0 text-primary" /> মোবাইলে অ্যাপ নামিয়ে নিন
      </button>
      <button type="button" data-ro-ok aria-label="বন্ধ করুন" className="rounded p-1 text-muted-foreground" onClick={() => { localStorage.setItem(HIDE_KEY, String(Date.now() + 7 * 864e5)); setShow(false); }}><X className="h-4 w-4" /></button>
    </div>
  );
}
