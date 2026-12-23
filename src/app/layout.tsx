import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_Arabic, Public_Sans } from "next/font/google";
import { dir } from "@/lib/i18n";
import { getLocale } from "@/lib/locale.server";
import { site } from "@/lib/site";
import "./globals.css";

const publicSans = Public_Sans({
  subsets: ["latin"],
  variable: "--font-public-sans",
  display: "swap",
});

const plexArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plex-arabic",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: "Dalil · Bilingual support assistant that cites its sources",
    template: "%s · Dalil",
  },
  description: site.description,
  applicationName: site.name,
  keywords: [
    "AI customer support",
    "Arabic chatbot",
    "RAG",
    "Gemini",
    "Next.js",
    "Vercel AI SDK",
    "knowledge base assistant",
  ],
  openGraph: {
    type: "website",
    title: "Dalil · Bilingual support assistant that cites its sources",
    description: site.description,
    siteName: site.name,
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f6f3" },
    { media: "(prefers-color-scheme: dark)", color: "#101211" },
  ],
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();

  return (
    <html lang={locale} dir={dir(locale)} className={`${publicSans.variable} ${plexArabic.variable}`}>
      <body>{children}</body>
    </html>
  );
}
