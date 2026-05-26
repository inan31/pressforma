import { useEffect } from "react";

// Extend Window interface for prerenderReady
declare global {
  interface Window {
    prerenderReady?: boolean;
  }
}

/**
 * Hook to signal Netlify Prerender when page content is ready
 * Sets window.prerenderReady = true when all data loading is complete
 * 
 * @param isLoading - Combined loading state from all data fetching hooks
 */
export const usePrerenderReady = (isLoading: boolean) => {
  // Initialize prerenderReady as false on mount
  useEffect(() => {
    if (typeof window !== 'undefined' && window.prerenderReady === undefined) {
      window.prerenderReady = false;
    }
  }, []);

  // Set to true when loading completes - delay to ensure Helmet has updated DOM
  useEffect(() => {
    if (typeof window !== 'undefined' && !isLoading) {
      // Use requestAnimationFrame + setTimeout to ensure Helmet meta tags are in DOM
      requestAnimationFrame(() => {
        setTimeout(() => {
          window.prerenderReady = true;
        }, 50);
      });
    }
  }, [isLoading]);
};

/**
 * Hook for static pages that don't fetch data
 * Sets prerenderReady = true immediately on mount
 */
export const useStaticPrerenderReady = () => {
  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.prerenderReady = true;
    }
  }, []);
};
