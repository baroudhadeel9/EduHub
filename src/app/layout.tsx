import type { Metadata, Viewport } from "next";
import { Cairo, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { LanguageProvider } from "@/context/LanguageContext";
import InstallPwaPrompt from "@/components/pwa/InstallPwaPrompt";

const cairo = Cairo({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
  variable: "--font-cairo",
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#0c2340",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

const SITE_URL = "https://gazaeduhub.com";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "EduHub Gaza | إديو هب غزة — Free Coworking, Solar Study Hub & Workshops",
    template: "%s | EduHub Gaza — إديو هب غزة",
  },
  description:
    "EduHub Gaza (إديو هب غزة) is a 100% free non-profit educational sanctuary and coworking space in Gaza City for university students and freelancers—providing continuous solar power, 100 Mbps fiber internet, free desk reservations, and technical workshops.",
  applicationName: "EduHub Gaza | إديو هب غزة",
  category: "Education",
  classification: "Non-Profit Educational Sanctuary & Coworking Space",
  referrer: "origin-when-cross-origin",
  keywords: [
    "EduHub",
    "Edu Hub",
    "EduHub Gaza",
    "Gaza Educational Hub",
    "Gaza Coworking Space",
    "Free Coworking Gaza",
    "Gaza Study Sanctuary",
    "Free Study Space Gaza",
    "Solar Powered Workspace Gaza",
    "Gaza Student Hub",
    "EduHub Workshops Gaza",
    "EduHub Gaza Instagram",
    "EduHub Gaza LinkedIn",
    "إديو هب",
    "إديو هب غزة",
    "غزة إديو هب",
    "اديو هب",
    "ايديو هب",
    "مساحة عمل مجانية",
    "مساحة عمل مجانية غزة",
    "مساحة عمل مشتركة غزة",
    "مساحة تعليمية غزة",
    "ورش عمل إديو هب",
    "ورش عمل مجانية غزة",
    "حجز مقاعد طلاب غزة",
    "طاقة شمسية وإنترنت غزة",
    "العمل عن بعد غزة",
  ],
  authors: [{ name: "EduHub Gaza Team", url: SITE_URL }],
  creator: "EduHub Gaza",
  publisher: "EduHub Gaza",
  formatDetection: {
    telephone: true,
    email: true,
    address: true,
  },
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "EduHub",
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: "/favicon.ico",
    apple: [
      { url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    alternateLocale: ["ar_AR", "ar_PS"],
    url: SITE_URL,
    siteName: "EduHub Gaza | إديو هب غزة",
    title: "EduHub Gaza | إديو هب غزة — Free Coworking & Study Hub",
    description:
      "100% free non-profit educational hub and coworking space in Gaza City providing solar electricity, 100 Mbps fiber internet, free study seats, and workshops. مساحة عمل ودراسة مجانية للطلاب والمستقلين في غزة.",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "EduHub Gaza | إديو هب غزة — Free Coworking & Solar Study Sanctuary",
      },
      {
        url: "/images/hero-main.jpg",
        width: 1024,
        height: 768,
        alt: "EduHub Gaza main study hall with students working on laptops",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "EduHub Gaza | إديو هب غزة — Free Coworking & Study Hub",
    description:
      "100% free solar-powered study hub & coworking sanctuary with 100 Mbps internet for students and freelancers in Gaza.",
    images: ["/opengraph-image"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  verification: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
    ? { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION }
    : undefined,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" dir="ltr" className={`${plusJakartaSans.variable} ${cairo.variable}`} suppressHydrationWarning>
      <body className="min-h-screen bg-brand-bg text-slate-800 antialiased selection:bg-emerald-500 selection:text-white" suppressHydrationWarning>
        <LanguageProvider>
          {children}
          <InstallPwaPrompt />
        </LanguageProvider>
      </body>
    </html>
  );
}
