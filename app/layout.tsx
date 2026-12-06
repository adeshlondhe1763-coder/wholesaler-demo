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
import Header from "../components/Header";
import Footer from "../components/Footer";
import WhatsAppFloat from "../components/WhatsAppFloat";
import IntroSplash from "../components/IntroSplash";
import NavProgress from "../components/NavProgress";
import HideOnAdmin from "../components/HideOnAdmin";
import { shop } from "../lib/shop";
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

export const metadata: Metadata = {
  title: {
    default: `${shop.name} | Homeopathic medicines`,
    template: `%s | ${shop.name}`,
  },
  description:
    "Homeopathic medicines for doctors, medical retailers and families. Browse our range and order on WhatsApp.",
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
              <Header />
            </HideOnAdmin>
          </Suspense>
          <div className="flex-1">{children}</div>
          <Suspense fallback={null}>
            <HideOnAdmin>
              <Footer />
              <WhatsAppFloat />
            </HideOnAdmin>
          </Suspense>
        </CartProvider>
      </body>
    </html>
  );
}
