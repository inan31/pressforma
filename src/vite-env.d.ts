/// <reference types="vite/client" />

// Extend Window interface for Netlify Prerender support
declare global {
  interface Window {
    prerenderReady?: boolean;
  }
}

export {};

declare module "*.png?inline" {
  const src: string;
  export default src;
}
