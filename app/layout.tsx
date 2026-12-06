import type { Metadata } from "next";
import { Suspense } from "react";
import { Geist, Geist_Mono, Fraunces } from "next/font/google";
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

export const metadata: Metadata = {
  title: {
    default: `${shop.name} | Homeopathic medicines`,
    template: `%s | ${shop.name}`,
  },
  description:
    "Homeopathic medicines for doctors, medical retailers and families. Browse our range and order on WhatsApp.",
};

const introCheck =
  "try{if(sessionStorage.getItem('intro-seen'))document.documentElement.setAttribute('data-seen','1')}catch(e){}";

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${fraunces.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: introCheck }} />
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
