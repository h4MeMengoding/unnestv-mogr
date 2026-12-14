// Root layout (from UI-ref).
import type { Metadata, Viewport } from "next";
import "@fontsource/space-grotesk/400.css";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import { BrandFavicon } from "../components/mograph/brand-favicon";
import { analyticsOn } from "../lib/analytics";
import { APP_NAME } from "../lib/ui";
import "./globals.css";

// Set NEXT_PUBLIC_SOURCE_URL to the public repository before deploying (GPL: users must be able to get the source).
const SOURCE_URL = process.env.NEXT_PUBLIC_SOURCE_URL ?? "https://www.gnu.org/licenses/gpl-3.0.html";

export const metadata: Metadata = {
  title: APP_NAME,
  description: "Pick a lower-third template, edit it, and render a transparent ProRes 4444 clip right in your browser.",
  icons: { icon: "/icon.svg", apple: "/icon.svg" },
};

export const viewport: Viewport = {
  themeColor: "#003c33",
  colorScheme: "light",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#f5f7f8] font-[Inter,Arial,sans-serif] text-[#17171c] antialiased">
        <BrandFavicon />
        {children}
        <footer className="flex flex-wrap justify-center gap-x-4 gap-y-1 px-5 pb-28 pt-4 text-[12px] text-[#69737c] sm:pb-6">
          <a className="underline underline-offset-4 hover:text-[#17171c]" href={SOURCE_URL}>
            Source code (GPL-3.0)
          </a>
          <a className="underline underline-offset-4 hover:text-[#17171c]" href="https://github.com/ffmpegwasm/ffmpeg.wasm">
            Built with ffmpeg.wasm
          </a>
          {analyticsOn && <span>Collects anonymous usage statistics, never your text or videos</span>}
        </footer>
      </body>
    </html>
  );
}
