import { useLayoutEffect } from "react";
import { useLocation } from "react-router-dom";

export default function ScrollToTop() {
  const { pathname, search } = useLocation();
  const mode = new URLSearchParams(search).get("mode");

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
      // Late layout shifts (lazy parts, autofocus) can push the page down — pin to top again.
    const t = window.setTimeout(() => window.scrollTo({ top: 0, left: 0, behavior: "auto" }), 120);
    return () => window.clearTimeout(t);
  }, [pathname, mode]);

  return null;
}