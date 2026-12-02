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
    ];
  },
};

export default nextConfig;
