import Link from "next/link";
import { shop } from "../lib/shop";
import {
  BottleIcon,
  ChatIcon,
  LeafIcon,
  PackageIcon,
  PillIcon,
  ShieldIcon,
} from "../components/Icons";

// The doctor must approve this wording. Never name diseases from the 1954 Act's schedule
// (cancer, diabetes, cataract, heart disease and so on) and never write "cure" or "guaranteed".
const areas = [
  {
    title: "Skin & Hair",
    text: "Consultation and homeopathic medicines for everyday skin and hair concerns.",
    tint: "bg-emerald-100 text-emerald-700",
  },
  {
    title: "Digestive Health",
    text: "Support for common digestive complaints, chosen after consultation.",
    tint: "bg-amber-100 text-amber-700",
  },
  {
    title: "Women’s Health",
    text: "Individual consultation for women at every stage of life.",
    tint: "bg-rose-100 text-rose-700",
  },
  {
    title: "Children’s Health",
    text: "Gentle homeopathic care for children, with the doctor’s guidance.",
    tint: "bg-sky-100 text-sky-700",
  },
  {
    title: "Cough, Cold & Allergy",
    text: "Medicines for seasonal complaints and common respiratory troubles.",
    tint: "bg-violet-100 text-violet-700",
  },
  {
    title: "Joint & Muscle Comfort",
    text: "Homeopathic options for everyday aches, strains and stiffness.",
    tint: "bg-cyan-100 text-cyan-700",
  },
];

const steps = [
  {
    title: "Browse and add",
    text: "Search our range by name, brand or category and add items to your cart.",
  },
  {
    title: "Send on WhatsApp",
    text: "Send your cart to us in one tap. No payment on the website.",
  },
  {
    title: "We confirm",
    text: "We confirm availability, price and delivery with you in the chat.",
  },
];

export default function HomePage() {
  const trust = [
    {
      icon: <PackageIcon />,
      title: "Wholesale and retail",
      text: "Supplies for doctors, medical retailers and families.",
    },
    {
      icon: <ChatIcon />,
      title: "Order on WhatsApp",
      text: "Send your cart in one tap and confirm details in chat.",
    },
    {
      icon: <LeafIcon />,
      title: "Trusted brands",
      text: shop.brands.join(", ") + ".",
    },
    {
      icon: <ShieldIcon />,
      title: "Clinic on site",
      text: "Consult our doctor at the same address.",
    },
  ];

  return (
    <div className="bg-stone-50 text-stone-900">
      <section className="relative overflow-hidden bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-800 text-white">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-emerald-500/20" />
        <div className="pointer-events-none absolute -bottom-32 left-1/3 h-96 w-96 rounded-full bg-teal-400/10" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-2">
          <div>
            <p className="inline-block rounded-full bg-white/10 px-4 py-1 text-xs font-medium uppercase tracking-widest text-emerald-100">
              {shop.name}
            </p>
            <h1 className="mt-5 text-4xl font-semibold leading-tight sm:text-5xl">
              Homeopathic medicines and care you can rely on
            </h1>
            <p className="mt-5 max-w-xl text-lg text-emerald-100">
              {shop.tagline}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/products"
                className="rounded-full bg-white px-7 py-3 text-sm font-semibold text-emerald-900 shadow hover:bg-emerald-50"
              >
                Browse medicines
              </Link>
              <Link
                href="/contact"
                className="rounded-full border border-white/40 px-7 py-3 text-sm font-semibold text-white hover:bg-white/10"
              >
                Visit our clinic
              </Link>
            </div>
          </div>

          <div className="hidden lg:block">
            {shop.heroImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={shop.heroImage}
                alt={shop.name}
                className="aspect-[4/3] w-full rounded-3xl object-cover shadow-2xl"
              />
            ) : (
              <div className="grid grid-cols-2 gap-4">
                <div className="flex aspect-square items-center justify-center rounded-3xl bg-white/10 text-emerald-100">
                  <BottleIcon className="h-20 w-20" />
                </div>
                <div className="mt-8 flex aspect-square items-center justify-center rounded-3xl bg-amber-100/90 text-amber-700">
                  <PillIcon className="h-20 w-20" />
                </div>
                <div className="-mt-4 flex aspect-square items-center justify-center rounded-3xl bg-sky-100/90 text-sky-700">
                  <LeafIcon className="h-20 w-20" />
                </div>
                <div className="mt-4 flex aspect-square items-center justify-center rounded-3xl bg-white/10 text-emerald-100">
                  <BottleIcon className="h-20 w-20" />
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="relative z-10 mx-auto -mt-8 max-w-6xl px-4 sm:px-6">
        <div className="grid gap-4 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:grid-cols-2 lg:grid-cols-4">
          {trust.map((t) => (
            <div key={t.title} className="flex gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                {t.icon}
              </div>
              <div>
                <p className="text-sm font-semibold">{t.title}</p>
                <p className="mt-0.5 text-xs text-stone-600">{t.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <h2 className="text-sm font-semibold uppercase tracking-widest text-stone-500">
          Shop by brand
        </h2>
        <div className="mt-4 flex flex-wrap gap-3">
          {shop.brands.map((b) => (
            <Link
              key={b}
              href={`/products?brand=${encodeURIComponent(b)}`}
              className="rounded-full border border-emerald-200 bg-white px-6 py-2.5 text-sm font-semibold text-emerald-900 hover:border-emerald-600 hover:bg-emerald-50"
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
              className="rounded-2xl border border-stone-200 bg-white p-6 transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div
                className={`flex h-12 w-12 items-center justify-center rounded-xl ${a.tint}`}
              >
                <LeafIcon />
              </div>
              <h3 className="mt-4 font-semibold">{a.title}</h3>
              <p className="mt-2 text-sm text-stone-600">{a.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-white">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <h2 className="text-2xl font-semibold">How ordering works</h2>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {steps.map((s, i) => (
              <div key={s.title} className="rounded-2xl bg-stone-50 p-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-700 font-semibold text-white">
                  {i + 1}
                </div>
                <h3 className="mt-4 font-semibold">{s.title}</h3>
                <p className="mt-1 text-sm text-stone-600">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="grid gap-8 md:grid-cols-2">
          <div>
            <h2 className="text-2xl font-semibold">Our clinic</h2>
            <p className="mt-3 text-stone-700">{shop.doctor}</p>
            <p className="mt-3 text-stone-600">{shop.address}</p>
            <Link
              href="/contact"
              className="mt-5 inline-block rounded-full bg-emerald-700 px-6 py-3 text-sm font-semibold text-white hover:bg-emerald-800"
            >
              Get directions and contact
            </Link>
          </div>
          <div className="rounded-2xl border border-stone-200 bg-white p-6">
            <h3 className="font-semibold">Clinic hours</h3>
            <ul className="mt-3 space-y-2 text-sm text-stone-700">
              {shop.hours.map(([day, time]) => (
                <li
                  key={day}
                  className="flex justify-between gap-4 border-b border-stone-100 pb-2 last:border-0"
                >
                  <span>{day}</span>
                  <span className="font-medium">{time}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="bg-emerald-900 text-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-4 py-12 text-center sm:px-6">
          <h2 className="text-2xl font-semibold">Ready to place an order?</h2>
          <p className="max-w-xl text-emerald-100">
            Pick your medicines and send the cart to us on WhatsApp.
          </p>
          <Link
            href="/products"
            className="rounded-full bg-white px-8 py-3 text-sm font-semibold text-emerald-900 hover:bg-emerald-50"
          >
            Start shopping
          </Link>
        </div>
      </section>
    </div>
  );
}
