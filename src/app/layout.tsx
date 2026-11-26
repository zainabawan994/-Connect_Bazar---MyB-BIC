import type { Metadata } from "next";
import { Suspense } from "react";
import SideNav from "@/components/SideNav";
import "./globals.css";

export const metadata: Metadata = {
  title: "BazaarLink | Discover local. Shop local.",
  description: "Haripur shops send each other customers. BazaarLink keeps the record.",
};

// Fonts load in the browser (not at build time) so the build never fails on a slow or blocked network.
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fraunces:wght@600;800&family=IBM+Plex+Sans:wght@400;500;700&display=swap" />
      </head>
      <body className="antialiased min-h-screen">
        <Suspense><SideNav>{children}</SideNav></Suspense>
      </body>
    </html>
  );
}
