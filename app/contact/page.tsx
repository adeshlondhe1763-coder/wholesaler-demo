import PageHero from "../../components/PageHero";
import ContactCards from "../../components/ContactCards";
import ContactForm from "../../components/ContactForm";
import { shop } from "../../lib/shop";

export const metadata = { title: "Contact us" };

export default function ContactPage() {
  const mapSrc = `https://www.google.com/maps?q=${encodeURIComponent(shop.mapQuery)}&output=embed`;

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-6 sm:px-6">
      <PageHero
        tone="dark"
        eyebrow="Contact us"
        title="Visit, call or message us"
        subtitle="Questions about medicines, availability or the clinic? Reach us the way that suits you."
      />

      <ContactCards />

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-stone-200 bg-white p-6 sm:p-8">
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

        <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
          <iframe
            title="Map showing our location"
            src={mapSrc}
            className="h-72 w-full sm:h-96"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
          <div className="p-6 sm:p-8">
            <h2 className="font-display text-xl font-semibold text-stone-900">
              Opening hours
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              {shop.hours.map(([day, time]) => (
                <li
                  key={day}
                  className="flex justify-between gap-4 border-b border-stone-100 pb-2 last:border-0"
                >
                  <span className="text-stone-600">{day}</span>
                  <span className="font-semibold text-stone-900">{time}</span>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-sm text-stone-600">{shop.address}</p>
          </div>
        </section>
      </div>
    </main>
  );
}
