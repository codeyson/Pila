import type { Metadata, Viewport } from "next";
import { Geist_Mono } from "next/font/google";
import { BRAND } from "@/lib/brand";
import "./globals.css";

// Hallmark's Coral type: General Sans throughout (from Fontshare, which next/font can't
// self-host), Geist Mono for figures people copy (links, PINs, phone numbers, dates).
const mono = Geist_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-geist-mono", display: "swap" });

export const metadata: Metadata = {
  title: { default: BRAND, template: `%s · ${BRAND}` },
  description: "Get your number and skip the line. We'll tell you when it's almost your turn.",
  openGraph: { siteName: BRAND, type: "website" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#F7F5F3",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={mono.variable}>
      <head>
        <link rel="preconnect" href="https://api.fontshare.com" crossOrigin="" />
        <link rel="preconnect" href="https://cdn.fontshare.com" crossOrigin="" />
        <link rel="stylesheet" href="https://api.fontshare.com/v2/css?f[]=general-sans@400,500,600&display=swap" />
      </head>
      <body>
        <main className="shell">{children}</main>
      </body>
    </html>
  );
}
