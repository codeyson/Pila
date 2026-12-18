import type { Metadata, Viewport } from "next";
import { Red_Hat_Display, Red_Hat_Mono, Red_Hat_Text } from "next/font/google";
import "./globals.css";

// Hallmark's Furrow type: Red Hat Display for heads and Numbers, Red Hat Text for reading, Red Hat Mono for links and times.
const display = Red_Hat_Display({ subsets: ["latin"], weight: ["600"], variable: "--font-rh-display", display: "swap" });
const text = Red_Hat_Text({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-rh-text", display: "swap" });
const mono = Red_Hat_Mono({ subsets: ["latin"], weight: ["500"], variable: "--font-rh-mono", display: "swap" });

export const metadata: Metadata = {
  title: "Pila",
  description: "Get your number and skip the line. We'll tell you when it's almost your turn.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#F6F2EA",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${text.variable} ${mono.variable}`}>
      <body>
        <main className="shell">{children}</main>
      </body>
    </html>
  );
}
