export function detectCapabilities() {
  const isolated = typeof crossOriginIsolated !== "undefined" && crossOriginIsolated;
  const offscreen = typeof OffscreenCanvas !== "undefined";
  const worker = typeof Worker !== "undefined";
  return { isolated, offscreen, worker, ok: isolated && offscreen && worker };
}

/** Chrome, Edge and other Chromium browsers render fastest and are the tested target. */
export function isChromium() {
  const brands = (navigator as Navigator & { userAgentData?: { brands: { brand: string }[] } }).userAgentData?.brands;
  return !!brands?.some((b) => b.brand === "Chromium");
}
