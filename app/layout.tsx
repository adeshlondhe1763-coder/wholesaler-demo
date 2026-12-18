import type { Metadata } from "next";
import { Suspense } from "react";
import {
  Geist,
  Geist_Mono,
  Fraunces,
  Noto_Sans_Devanagari,
  Noto_Serif_Devanagari,
} from "next/font/google";
import { CartProvider } from "../components/CartProvider";
import HeaderServer from "../components/HeaderServer";
import FooterServer from "../components/FooterServer";
import WhatsAppFloatServer from "../components/WhatsAppFloatServer";
import IntroSplash from "../components/IntroSplash";
import NavProgress from "../components/NavProgress";
import HideOnAdmin from "../components/HideOnAdmin";
import { shop } from "../lib/shop";
import { getSiteUrl } from "../lib/siteUrl";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});
const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin"] });
// Downloaded only when Marathi text is on screen
const notoSansDeva = Noto_Sans_Devanagari({
  variable: "--font-noto-sans-deva",
  subsets: ["devanagari", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  preload: false,
});
const notoSerifDeva = Noto_Serif_Devanagari({
  variable: "--font-noto-serif-deva",
  subsets: ["devanagari", "latin"],
  weight: ["500", "600", "700"],
  display: "swap",
  preload: false,
});

const siteUrl = getSiteUrl();
const localBusinessJsonLd = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "Pharmacy",
  "@id": `${siteUrl.origin}/#pharmacy`,
  name: shop.name,
  description: shop.tagline,
  url: siteUrl.origin,
  telephone: shop.phoneTel,
  image: new URL("/brand/og-image.png", siteUrl).toString(),
  logo: new URL(shop.logo, siteUrl).toString(),
  address: {
    "@type": "PostalAddress",
    addressLocality: "Venegaon, Solapur",
    addressRegion: "Maharashtra",
    addressCountry: "IN",
  },
  openingHoursSpecification: [
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: [
        "https://schema.org/Monday",
        "https://schema.org/Tuesday",
        "https://schema.org/Wednesday",
        "https://schema.org/Thursday",
        "https://schema.org/Friday",
        "https://schema.org/Saturday",
        "https://schema.org/Sunday",
      ],
      opens: "09:00",
      closes: "21:00",
    },
  ],
  hasMap: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(shop.mapQuery)}`,
}).replace(/</g, "\\u003c");

export const metadata: Metadata = {
  metadataBase: siteUrl,
  alternates: { canonical: "/" },
  title: {
    default: `${shop.name} | Homoeopathic medicines`,
    template: `%s | ${shop.name}`,
  },
  description:
    "Browse homoeopathic medicines from SBL, Bakson, Adven, Dr. Reckeweg, New Life and Wheezal. Retail and wholesale orders from Suman Homoeo Pharmacy in Venegaon, Solapur.",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/brand/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/brand/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/brand/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/brand/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
  openGraph: {
    title: `${shop.name} | Homoeopathic medicines`,
    description:
      "Browse homoeopathic medicines from SBL, Bakson, Adven, Dr. Reckeweg, New Life and Wheezal. Retail and wholesale orders from Suman Homoeo Pharmacy in Venegaon, Solapur.",
    siteName: shop.name,
    type: "website",
    url: siteUrl.origin,
    images: [
      {
        url: "/brand/og-image.png",
        width: 1200,
        height: 630,
        alt: shop.name,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${shop.name} | Homoeopathic medicines`,
    description:
      "Homoeopathic medicines for doctors, medical retailers and families. Browse our range and order on WhatsApp.",
    images: ["/brand/og-image.png"],
  },
};

// Runs before the page paints: remembers the intro, and sets the language
// (saved choice, otherwise Marathi only when the phone itself is set to Marathi)
const initScript =
  "try{if(sessionStorage.getItem('intro-seen'))document.documentElement.setAttribute('data-seen','1');" +
  "var l=localStorage.getItem('lang');" +
  "if(l!=='en'&&l!=='mr'){l=((navigator.language||'').toLowerCase().indexOf('mr')===0)?'mr':'en'}" +
  "document.documentElement.setAttribute('data-lang',l);document.documentElement.lang=l}catch(e){}";

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${fraunces.variable} ${notoSansDeva.variable} ${notoSerifDeva.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: initScript }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: localBusinessJsonLd }}
        />
      </head>
      <body className="min-h-full flex flex-col">
        <Suspense fallback={null}>
          <IntroSplash />
        </Suspense>
        <Suspense fallback={null}>
          <NavProgress />
        </Suspense>
        <CartProvider>
          <Suspense fallback={null}>
            <HideOnAdmin>
              <HeaderServer />
            </HideOnAdmin>
          </Suspense>
          <div className="flex-1">{children}</div>
          <Suspense fallback={null}>
            <HideOnAdmin>
              <FooterServer />
              <WhatsAppFloatServer />
            </HideOnAdmin>
          </Suspense>
        </CartProvider>
      </body>
    </html>
  );
}
