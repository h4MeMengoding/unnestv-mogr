"use client";

import { useEffect } from "react";
import { FAVICONS, FAVICON_STILL, FRAME_MS } from "../../lib/brand-frames";

/** Animates the tab icon by swapping its URL: Chromium shows only a still of an SVG that animates itself. */
export function BrandFavicon() {
  useEffect(() => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const tick = () => {
      // Background tabs get about one tick per second, too few to animate.
      const href =
        document.hidden || reduced.matches
          ? FAVICON_STILL
          : FAVICONS[Math.floor(performance.now() / FRAME_MS) % FAVICONS.length];
      // Looked up every tick: Next.js can replace the element on navigation.
      const link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
      if (link && link.getAttribute("href") !== href) link.setAttribute("href", href);
    };
    const timer = setInterval(tick, FRAME_MS);
    return () => clearInterval(timer);
  }, []);
  return null;
}
