import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "INVOICELY — Free Professional Invoice Generator",
  description:
    "Create beautiful, professional invoices in seconds. Manage customers, track payments and download PDF invoices. Completely free, forever — no signup, no watermarks.",
  keywords: [
    "invoice generator",
    "free invoice maker",
    "GST invoice",
    "PDF invoice",
    "quotation generator",
    "India invoice",
  ],
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#2563eb",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500;600&family=Instrument+Serif:ital@0;1&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-chrome text-ink antialiased">{children}</body>
    </html>
  );
}
