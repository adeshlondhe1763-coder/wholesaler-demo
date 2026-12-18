import Link from "next/link";
import { connection } from "next/server";
import type { Metadata } from "next";
import ContactCards from "../../components/ContactCards";
import ContactForm from "../../components/ContactForm";
import T from "../../components/T";
import { getCachedSettings } from "../../lib/catalogCache";
import { shop } from "../../lib/shop";
import { shopMr } from "../../lib/shopMr";

export const instant = false;
export const metadata: Metadata = {
  title: "Contact Suman Homoeo Pharmacy",
  description:
    "Contact Suman Homoeo Pharmacy in Venegaon, Solapur for product availability, retail and wholesale enquiries, or directions to our store.",
  alternates: { canonical: "/contact" },
};

export default async function ContactPage() {
  await connection();
  const settings = await getCachedSettings().catch(() => null);
  const wa = settings?.whatsapp_number ?? null;
  const mapSrc = `https://www.google.com/maps?q=${encodeURIComponent(shop.mapQuery)}&output=embed`;
  const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(shop.mapQuery)}`;

  return (
    <main className="mx-auto flex w-full max-w-360 flex-col gap-8 px-4 py-6 sm:px-6">
      <header>
        <nav aria-label="Breadcrumb" className="text-xs text-stone-500">
          <Link href="/" className="link-u">
            <T en="Home" mr="मुख्यपृष्ठ" />
          </Link>{" "}
          /{" "}
          <span className="text-stone-700">
            <T en="Contact" mr="संपर्क" />
          </span>
        </nav>
        <h1 className="mt-2 font-display text-4xl font-semibold text-stone-900">
          <T en="Contact us" mr="संपर्क करा" />
        </h1>
        <p className="mt-2 max-w-2xl text-stone-600">
          <T
            en="Questions about medicines, wholesale orders or availability? Send us a message or visit us."
            mr="औषधे, घाऊक ऑर्डर किंवा उपलब्धतेबद्दल प्रश्न आहेत का? आम्हाला संदेश पाठवा किंवा भेट द्या."
          />
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[22rem_1fr]">
        <ContactCards whatsappNumber={wa} />
        <section className="rounded-2xl border border-stone-200 bg-white p-7 sm:p-8">
          <h2 className="font-display text-2xl font-semibold text-stone-900">
            <T en="Send us a message" mr="आम्हाला संदेश पाठवा" />
          </h2>
          <p className="mt-1 text-sm text-stone-600">
            <T
              en="Tell us what you need and we will reply on WhatsApp."
              mr="तुम्हाला काय हवे ते सांगा, आम्ही WhatsApp वर उत्तर देऊ."
            />
          </p>
          <div className="mt-6">
            <ContactForm whatsappNumber={wa} />
          </div>
        </section>
      </div>

      <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
        <iframe
          title="Map showing our location"
          src={mapSrc}
          className="h-80 w-full sm:h-96"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-200 px-6 py-4">
          <p className="text-sm text-stone-700">
            <T en={shop.address} mr={shopMr.address} />
          </p>
          <a
            href={maps}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full bg-gold-400 px-5 py-2 text-sm font-semibold text-stone-900 hover:bg-gold-500"
          >
            <T en="Open in Google Maps" mr="Google Maps मध्ये उघडा" />
          </a>
        </div>
      </section>
    </main>
  );
}
