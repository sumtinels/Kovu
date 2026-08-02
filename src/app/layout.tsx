import { SerwistProvider } from "@serwist/turbopack/react";
import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Press_Start_2P } from "next/font/google";
import { FirebaseAuthBootstrap } from "@/components/FirebaseAuthBootstrap";
import { AppHeader } from "@/components/AppHeader";
import { BottomNav } from "@/components/BottomNav";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const pressStart2p = Press_Start_2P({
  variable: "--font-press-start-2p",
  weight: "400",
  subsets: ["latin"],
});

// Firebase Hosting's CDN serves statically-prerendered pages directly from
// the edge, never reaching the Cloud Run function proxy.ts runs in — and it
// strips the Cookie header on those edge-served requests for cache-key
// normalization. That silently defeats the passcode gate (proxy.ts never
// sees the session cookie). Forcing every route dynamic routes all traffic
// through the function every time, where cookies are actually forwarded.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Kovu",
  description: "Gamified daily habits across health, learning, work, and life.",
  manifest: "/manifest.json",
};

export const viewport: Viewport = {
  themeColor: "#4f46e5",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${pressStart2p.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <FirebaseAuthBootstrap />
        <AppHeader />
        <SerwistProvider swUrl="/serwist/sw.js">{children}</SerwistProvider>
        <BottomNav />
      </body>
    </html>
  );
}
