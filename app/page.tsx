import Link from "next/link";
import { shop } from "../lib/shop";

// The doctor must approve this wording. Never name diseases from the 1954 Act's schedule
// (cancer, diabetes, cataract, heart disease and so on) and never write "cure" or "guaranteed".
const areas = [
  {
    title: "Skin & Hair",
    text: "Consultation and homeopathic medicines for everyday skin and hair concerns.",
  },
  {
    title: "Digestive Health",
    text: "Support for common digestive complaints, chosen after consultation.",
  },
  {
    title: "Women’s Health",
    text: "Individual consultation for women at every stage of life.",
  },
  {
    title: "Children’s Health",
    text: "Gentle homeopathic care for children, with the doctor’s guidance.",
  },
  {
    title: "Cough, Cold & Allergy",
    text: "Medicines for seasonal complaints and common respiratory troubles.",
  },
  {
    title: "Joint & Muscle Comfort",
    text: "Homeopathic options for everyday aches, strains and stiffness.",
  },
];

const steps = [
  {
    title: "Browse and add",
    text: "Search our range by name, brand or category and add items to your cart.",
  },
  {
    title: "Send on WhatsApp",
    text: "Send your cart to us on WhatsApp in one tap. No payment on the website.",
  },
  {
    title: "We confirm",
    text: "We confirm availability, price and delivery with you directly in the chat.",
  },
];

export default function HomePage() {
  return (
    <div className="bg-stone-50 text-stone-900">
      <section className="bg-emerald-900 text-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <p className="text-sm font-medium uppercase tracking-widest text-emerald-200">
            {shop.name}
          </p>
          <h1 className="mt-4 max-w-2xl text-4xl font-semibold leading-tight sm:text-5xl">
            Homeopathic medicines and care you can rely on
          </h1>
          <p className="mt-5 max-w-xl text-lg text-emerald-100">
            {shop.tagline}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/products"
              className="rounded-full bg-white px-6 py-3 text-sm font-semibold text-emerald-900 hover:bg-emerald-50"
            >
              Browse medicines
            </Link>
            <Link
              href="/contact"
              className="rounded-full border border-emerald-300 px-6 py-3 text-sm font-semibold text-white hover:bg-emerald-800"
            >
              Visit our clinic
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <h2 className="text-sm font-semibold uppercase tracking-widest text-stone-500">
          Brands we stock
        </h2>
        <div className="mt-4 flex flex-wrap gap-3">
          {shop.brands.map((b) => (
            <Link
              key={b}
              href={`/products?brand=${encodeURIComponent(b)}`}
              className="rounded-full border border-emerald-200 bg-white px-5 py-2 text-sm font-medium text-emerald-900 hover:border-emerald-600"
            >
              {b}
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-14 sm:px-6">
        <h2 className="text-2xl font-semibold">Areas of care</h2>
        <p className="mt-2 max-w-2xl text-stone-600">
          Homeopathic treatment is chosen individually after consultation with
          our doctor.
        </p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {areas.map((a) => (
            <div
              key={a.title}
              className="rounded-xl border border-stone-200 border-l-4 border-l-emerald-600 bg-white p-5"
            >
              <h3 className="font-semibold">{a.title}</h3>
              <p className="mt-2 text-sm text-stone-600">{a.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-white">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <h2 className="text-2xl font-semibold">How ordering works</h2>
          <div className="mt-6 grid gap-6 md:grid-cols-3">
            {steps.map((s, i) => (
              <div key={s.title} className="flex gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-700 font-semibold text-white">
                  {i + 1}
                </div>
                <div>
                  <h3 className="font-semibold">{s.title}</h3>
                  <p className="mt-1 text-sm text-stone-600">{s.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="grid gap-8 md:grid-cols-2">
          <div>
            <h2 className="text-2xl font-semibold">Our clinic</h2>
            <p className="mt-3 text-stone-600">{shop.doctor}</p>
            <p className="mt-3 text-stone-600">{shop.address}</p>
            <Link
              href="/contact"
              className="mt-5 inline-block rounded-full bg-emerald-700 px-6 py-3 text-sm font-semibold text-white hover:bg-emerald-800"
            >
              Get directions and contact
            </Link>
          </div>
          <div className="rounded-xl border border-stone-200 bg-white p-6">
            <h3 className="font-semibold">Clinic hours</h3>
            <ul className="mt-3 space-y-2 text-sm text-stone-700">
              {shop.hours.map(([day, time]) => (
                <li key={day} className="flex justify-between gap-4">
                  <span>{day}</span>
                  <span className="font-medium">{time}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
