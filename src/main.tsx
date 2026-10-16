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

createRoot(document.getElementById("root")!).render(<App />);
