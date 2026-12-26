import type { Metadata, Viewport } from "next";
import { Space_Grotesk, Inter, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  weight: ["400", "500"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500"],
});

const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: "Yojana Setu — Autonomous Public Benefit Agent",
  description:
    "An autonomous AI agent that reads a citizen profile, checks published welfare scheme rules, gathers documents, and drafts a cited application plan.",
  openGraph: {
    title: "Yojana Setu — Autonomous Public Benefit Agent",
    description: "From citizen profile to verified application plan, autonomously.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#17171c",
  colorScheme: "light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${inter.variable} ${plexMono.variable}`}
    >
      <body className="min-h-screen bg-canvas text-ink">{children}</body>
    </html>
  );
}
