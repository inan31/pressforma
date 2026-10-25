import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { recoverOwnSettings } from "./lib/defaults";
recoverOwnSettings(window.location.pathname + window.location.search);

// Clean up any old service workers + caches from previous deployments
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.getRegistrations().then((regs) => regs.forEach((r) => r.unregister()));
  if ("caches" in window) {
    caches.keys().then((keys) => keys.forEach((k) => caches.delete(k)));
  }
}

// After a new version is published, an open old tab may ask for page files
// that no longer exist and show a blank screen. Reload once to get the new version.
const isStaleChunk = (msg: string) =>
  /dynamically imported module|Importing a module script failed|Failed to fetch dynamically|error loading dynamically/i.test(msg);
const reloadOnce = () => {
  const key = "pf_chunk_reload";
  const last = Number(sessionStorage.getItem(key) || 0);
  if (Date.now() - last < 30000) return;
  sessionStorage.setItem(key, String(Date.now()));
  window.location.reload();
};
window.addEventListener("vite:preloadError", (e) => { e.preventDefault(); reloadOnce(); });
window.addEventListener("unhandledrejection", (e) => {
  if (isStaleChunk(String((e as PromiseRejectionEvent).reason?.message || e.reason))) reloadOnce();
});
window.addEventListener("error", (e) => { if (isStaleChunk(String(e.message))) reloadOnce(); });

createRoot(document.getElementById("root")!).render(<App />);
