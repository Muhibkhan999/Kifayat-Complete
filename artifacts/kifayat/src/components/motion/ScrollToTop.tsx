import { useEffect } from "react";
import { useLocation } from "wouter";

/**
 * Scrolls to the top of the page on every route change.
 * Works with Lenis by falling back to native scrollTo if Lenis isn't available.
 */
export function ScrollToTop() {
  const [location] = useLocation();

  useEffect(() => {
    // Use Lenis scrollTo if available, otherwise native
    const lenis = (window as any).__lenis;
    if (lenis && typeof lenis.scrollTo === "function") {
      lenis.scrollTo(0, { immediate: true });
    } else {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    }
  }, [location]);

  return null;
}
