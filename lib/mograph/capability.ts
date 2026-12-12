export function detectCapabilities() {
  const offscreen = typeof OffscreenCanvas !== "undefined";
  const worker = typeof Worker !== "undefined";
  return { offscreen, worker, ok: offscreen && worker };
}

/** Chrome, Edge and other Chromium browsers render fastest and are the tested target. */
export function isChromium() {
  const brands = (navigator as Navigator & { userAgentData?: { brands: { brand: string }[] } }).userAgentData?.brands;
  return !!brands?.some((b) => b.brand === "Chromium");
}

/**
 * How many frames to render at once: one lane per CPU thread, minus two for the page and the browser.
 * shortcut: capped at 16 lanes for memory (the tab peaks near 3 GB); raise it if bigger CPUs sit idle.
 * deviceMemory is missing on plain http and some browsers round it down to 8, so only a clearly small value counts.
 */
export function laneCount({ hardwareConcurrency = 4, deviceMemory = 8 }: { hardwareConcurrency?: number; deviceMemory?: number }) {
  return Math.max(1, Math.min(deviceMemory <= 4 ? 4 : 16, hardwareConcurrency - 2));
}
