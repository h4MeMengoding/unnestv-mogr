import type { NextConfig } from "next";

// COOP/COEP enable crossOriginIsolated. The renderer does not need it: it runs several single-thread ffmpeg
// cores, so it is just as fast over plain http on the local network.
const nextConfig: NextConfig = {
  // Usage statistics go through this domain to PostHog's EU region (lib/analytics.ts). For a US project, change "eu" to "us" here and there.
  async rewrites() {
    return [
      { source: "/u/static/:path*", destination: "https://eu-assets.i.posthog.com/static/:path*" },
      { source: "/u/array/:path*", destination: "https://eu-assets.i.posthog.com/array/:path*" },
      { source: "/u/:path*", destination: "https://eu.i.posthog.com/:path*" },
    ];
  },
  skipTrailingSlashRedirect: true, // PostHog's paths end with a slash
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
