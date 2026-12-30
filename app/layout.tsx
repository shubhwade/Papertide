import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import { RespectReducedMotion } from "@/components/motion/reduced-motion";
import { AuthProvider } from "@/lib/auth-context";
import { PHProvider } from "./providers/PostHogProvider";
import PostHogPageView from "./providers/PostHogPageView";
import { siteUrl } from "@/lib/site";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist", display: "swap" });

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#1b1e9e",
  colorScheme: "light",
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Papertide: learn the market on paper first",
    template: "%s | Papertide",
  },
  description:
    "A practice account for the Indian stock market. Trade with ₹1,00,000 of virtual money, see where your risk comes from, and learn with 30 lessons and eight working models.",
  keywords: [
    "stock trading simulator",
    "learn investing",
    "virtual trading",
    "SIP calculator",
    "finance education",
    "stock market learning",
    "paper trading India",
    "financial literacy",
  ],
  authors: [{ name: "Papertide" }],
  creator: "Papertide",
  publisher: "Papertide",
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: siteUrl,
    siteName: "Papertide",
    title: "Papertide: learn the market on paper first",
    description: "Trade with ₹1,00,000 of virtual money, see what every move does, and learn the reason behind it.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Papertide: learn the market on paper first",
    description: "Trade with ₹1,00,000 of virtual money, see what every move does, and learn the reason behind it.",
  },
  manifest: "/manifest.json",
  category: "education",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning className={geist.variable}>
      <body className="min-h-screen bg-ground font-sans text-ink antialiased">
        <PHProvider>
          {process.env.NEXT_PUBLIC_POSTHOG_KEY && <PostHogPageView />}
          <AuthProvider>
            <RespectReducedMotion>{children}</RespectReducedMotion>
          </AuthProvider>
        </PHProvider>
      </body>
    </html>
  );
}
