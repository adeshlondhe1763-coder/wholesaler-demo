import ContactForm from "../../components/ContactForm";
import { shop } from "../../lib/shop";

export default function ContactPage() {
  const mapSrc = `https://www.google.com/maps?q=${encodeURIComponent(shop.mapQuery)}&output=embed`;
  return (
    <div className="bg-stone-50 text-stone-900">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <h1 className="text-3xl font-semibold">Contact us</h1>
        <p className="mt-2 text-stone-600">
          Questions about medicines, availability or the clinic? Send us a
          message.
        </p>
        <div className="mt-8 grid gap-10 md:grid-cols-2">
          <div>
            <ContactForm />
            <div className="mt-8 space-y-2 text-sm text-stone-700">
              <p className="font-semibold">{shop.name}</p>
              <p>{shop.address}</p>
              <p>
                <a
                  className="text-emerald-800 underline"
                  href={`tel:${shop.phoneTel}`}
                >
                  {shop.phoneDisplay}
                </a>
              </p>
              {shop.hours.map(([day, time]) => (
                <p key={day}>
                  {day}: {time}
                </p>
              ))}
            </div>
          </div>
          <div className="h-80 overflow-hidden rounded-xl border border-stone-200 md:h-full md:min-h-96">
            <iframe
              title="Map showing our location"
              src={mapSrc}
              className="h-full w-full"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
