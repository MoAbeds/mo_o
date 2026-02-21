import type { Metadata, Viewport } from "next";
import { Syne, DM_Sans, DM_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import { OfflineSyncManager } from "@/components/shell/OfflineSyncManager";

const syne = Syne({
  subsets: ["latin"],
  variable: "--font-syne",
  display: "swap",
  weight: ["400", "500", "600", "700", "800"],
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  display: "swap",
  weight: ["300", "400", "500", "600"],
});

const dmMono = DM_Mono({
  subsets: ["latin"],
  variable: "--font-dm-mono",
  display: "swap",
  weight: ["300", "400", "500"],
});

export const metadata: Metadata = {
  title: {
    default: "APEX OS",
    template: "%s — APEX OS",
  },
  description:
    "Your personal life & business command center. One app. Everything connected.",
  keywords: [
    "productivity",
    "business",
    "crm",
    "finance",
    "tasks",
    "goals",
    "habits",
  ],
  authors: [{ name: "APEX OS" }],
  creator: "AI Scale Ops",
  openGraph: {
    type: "website",
    locale: "en_US",
    title: "APEX OS",
    description: "Your personal life & business command center",
    siteName: "APEX OS",
  },
};

export const viewport: Viewport = {
  themeColor: "#050810",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="icon" href="/favicon.ico" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta
          name="apple-mobile-web-app-status-bar-style"
          content="black-translucent"
        />
      </head>
      <body
        className={`${syne.variable} ${dmSans.variable} ${dmMono.variable}`}
        style={{
          fontFamily: "var(--font-dm-sans, 'DM Sans', system-ui, sans-serif)",
        }}
      >
        <OfflineSyncManager />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
