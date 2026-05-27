/// <reference types="vite/client" />

// Extend Window interface for Netlify Prerender support
declare global {
  interface Window {
    prerenderReady?: boolean;
  }
}

export {};
