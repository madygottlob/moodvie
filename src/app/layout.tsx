import type { Metadata } from "next";
import { Anton, Space_Grotesk, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const anton = Anton({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-display",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: "MOODVIE VIDEO — One Tape. Exact Vibe.",
  description:
    "Step inside a 1999 Friday-night video store. Tell the clerk how you want to feel and check out strictly one tape off the shelf.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${anton.variable} ${spaceGrotesk.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-[#163C6B] text-[#0A1E52] antialiased selection:bg-[#FFD000] selection:text-[#0A1E52]">
        <div className="store-carpet-bg pointer-events-none fixed inset-0 -z-20" aria-hidden="true" />
        <div className="vhs-warmth-overlay pointer-events-none fixed inset-0 z-50" aria-hidden="true" />
        {children}
      </body>
    </html>
  );
}
