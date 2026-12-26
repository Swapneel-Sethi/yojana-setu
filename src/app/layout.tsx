import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Yojana Setu — Autonomous Public Benefit Agent",
  description:
    "An autonomous AI agent that reads your profile, checks Indian welfare scheme rules, gathers documents, and drafts a verified application plan.",
  openGraph: {
    title: "Yojana Setu — Autonomous Public Benefit Agent",
    description: "From profile to verified application plan, autonomously.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#010102",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body className="min-h-screen bg-canvas text-ink antialiased">{children}</body>
    </html>
  );
}
