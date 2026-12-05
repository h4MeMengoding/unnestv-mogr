import type { NextConfig } from "next";

// COOP/COEP enable crossOriginIsolated, which ffmpeg.wasm multi-thread needs (SharedArrayBuffer).
const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          { key: "Cross-Origin-Embedder-Policy", value: "require-corp" },
        ],
      },
      // ffmpeg core (31 MB) and caption fonts: reuse from cache for 30 days without asking the server again.
      // Their file names carry no version, so after upgrading @ffmpeg/core a returning browser can keep the old copy that long.
      ...["/ffmpeg/:path*", "/fonts/:path*"].map((source) => ({
        source,
        headers: [{ key: "Cache-Control", value: "public, max-age=2592000" }],
      })),
    ];
  },
};

export default nextConfig;
