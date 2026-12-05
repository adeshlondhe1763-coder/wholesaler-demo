import Link from "next/link";
import ContactCards from "../../components/ContactCards";
import ContactForm from "../../components/ContactForm";
import { shop } from "../../lib/shop";

export const metadata = { title: "Contact us" };

export default function ContactPage() {
  const mapSrc = `https://www.google.com/maps?q=${encodeURIComponent(shop.mapQuery)}&output=embed`;
  const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(shop.mapQuery)}`;

  return (
    <main className="mx-auto flex w-full max-w-360 flex-col gap-8 px-4 py-6 sm:px-6">
      <header>
        <nav aria-label="Breadcrumb" className="text-xs text-stone-500">
          <Link href="/" className="hover:underline">
            Home
          </Link>{" "}
          / <span className="text-stone-700">Contact</span>
        </nav>
        <h1 className="mt-2 font-display text-4xl font-semibold text-stone-900">
          Contact us
        </h1>
        <p className="mt-2 max-w-2xl text-stone-600">
          Questions about medicines, availability or the clinic? Send us a
          message or visit us.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[22rem_1fr]">
        <ContactCards />
        <section className="rounded-2xl border border-stone-200 bg-white p-7 sm:p-8">
          <h2 className="font-display text-2xl font-semibold text-stone-900">
            Send us a message
          </h2>
          <p className="mt-1 text-sm text-stone-600">
            Tell us what you need and we will reply on WhatsApp.
          </p>
          <div className="mt-6">
            <ContactForm />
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
          <p className="text-sm text-stone-700">{shop.address}</p>
          <a
            href={maps}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full bg-gold-400 px-5 py-2 text-sm font-semibold text-stone-900 hover:bg-gold-500"
          >
            Open in Google Maps
          </a>
        </div>
      </section>
    </main>
  );
}
