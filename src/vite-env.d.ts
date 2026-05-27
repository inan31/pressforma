/// <reference types="vite/client" />

declare module "opus-media-recorder";

// Extend Window interface for Netlify Prerender support
declare global {
  interface Window {
    prerenderReady?: boolean;
    webkitAudioContext?: typeof AudioContext;
  }
}

export {};
