// Root layout (from UI-ref).
import type { Metadata, Viewport } from "next";
import "@fontsource/space-grotesk/400.css";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "utv-mograph",
  description: "Buat caption berita dan name tag transparan ProRes 4444 langsung di browser.",
  icons: { icon: "/icon.svg", apple: "/icon.svg" },
};

export const viewport: Viewport = {
  themeColor: "#003c33",
  colorScheme: "light",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body className="min-h-screen bg-[#f5f7f8] font-[Inter,Arial,sans-serif] text-[#17171c] antialiased">
        {children}
      </body>
    </html>
  );
}
