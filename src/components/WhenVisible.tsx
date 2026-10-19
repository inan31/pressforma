import { useEffect, useRef, useState, type ReactNode } from "react";

// Speed only: a heavy picture is drawn when it comes near the screen (and stays drawn after).
// Printing draws everything first so nothing prints blank.
let printing = false;
const wakers = new Set<() => void>();
if (typeof window !== "undefined") {
  window.addEventListener("beforeprint", () => { printing = true; wakers.forEach((w) => w()); });
}

export default function WhenVisible({ children, minHeight = 160 }: { children: ReactNode; minHeight?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [show, setShow] = useState(() => printing || typeof IntersectionObserver === "undefined");
  useEffect(() => {
    if (show) return;
    const wake = () => setShow(true);
    wakers.add(wake);
    const el = ref.current;
    const ob = el ? new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) wake(); }, { rootMargin: "600px 0px" }) : null;
    if (el && ob) ob.observe(el);
    return () => { wakers.delete(wake); ob?.disconnect(); };
  }, [show]);
  if (show) return <>{children}</>;
  return <div ref={ref} style={{ minHeight }} className="rounded-lg bg-muted/40" aria-hidden="true" />;
}
