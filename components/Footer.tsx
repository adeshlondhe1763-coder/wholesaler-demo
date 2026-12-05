import Link from "next/link";
import { shop } from "../lib/shop";
import { careAreas } from "../lib/care";
import { ClockIcon, LeafIcon, PhoneIcon, PinIcon, ShieldIcon } from "./Icons";

const explore = [
  { href: "/", label: "Home" },
  { href: "/products", label: "All medicines" },
  { href: "/products?view=sale", label: "Offers" },
  { href: "/products?view=new", label: "New arrivals" },
  { href: "/reviews", label: "Customer reviews" },
  { href: "/contact", label: "Contact us" },
  { href: "/cart", label: "Your cart" },
];

export default function Footer() {
  const heading =
    "text-xs font-semibold uppercase tracking-[0.22em] text-gold-400";
  const link =
    "text-sm text-emerald-100/90 transition hover:translate-x-1 hover:text-white";

  return (
    <footer className="relative mt-16 overflow-hidden bg-linear-to-b from-brand-900 to-[#03251b] text-emerald-100">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.05)_1px,transparent_1px)] [background-size:26px_26px]" />

      <div className="relative mx-auto max-w-360 px-4 pt-14 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-5 rounded-3xl bg-linear-to-r from-gold-500 to-gold-400 p-6 text-stone-900 sm:flex-row sm:items-center sm:p-8">
          <div>
            <h2 className="font-display text-2xl font-semibold sm:text-3xl">
              Need a medicine or advice?
            </h2>
            <p className="mt-1 text-sm text-stone-800">
              Call us, visit the clinic, or send your order on WhatsApp.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a
              href={`tel:${shop.phoneTel}`}
              className="btn-shine rounded-full bg-stone-900 px-6 py-3 text-sm font-semibold text-white hover:bg-stone-800"
            >
              Call {shop.phoneDisplay}
            </a>
            <Link
              href="/contact"
              className="rounded-full border border-stone-900/30 px-6 py-3 text-sm font-semibold hover:bg-white/30"
            >
              Contact us
            </Link>
          </div>
        </div>

        <div className="grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.3fr_0.8fr_1fr_1.2fr]">
          <div>
            <div className="flex items-center gap-3">
              <span className="flex size-11 items-center justify-center rounded-full bg-white/10 text-gold-400">
                <LeafIcon className="size-6" />
              </span>
              <p className="font-display text-xl font-semibold text-white">
                {shop.name}
              </p>
            </div>
            <p className="mt-4 max-w-xs text-sm text-emerald-100/80">
              {shop.tagline}
            </p>
            <p className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-xs text-emerald-100">
              <ShieldIcon className="size-4 text-gold-400" />
              {shop.licence}
            </p>
          </div>

          <div>
            <p className={heading}>Explore</p>
            <ul className="mt-4 space-y-2.5">
              {explore.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className={`inline-block ${link}`}>
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className={heading}>Areas of care</p>
            <ul className="mt-4 space-y-2.5">
              {careAreas.map((c) => (
                <li key={c.slug}>
                  <Link
                    href={`/care/${c.slug}`}
                    className={`inline-block ${link}`}
                  >
                    {c.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-5">
            <p className={heading}>Visit or call</p>
            <div className="flex gap-3 text-sm">
              <PinIcon className="mt-0.5 size-5 shrink-0 text-gold-400" />
              <p>{shop.address}</p>
            </div>
            <div className="flex gap-3 text-sm">
              <PhoneIcon className="mt-0.5 size-5 shrink-0 text-gold-400" />
              <a href={`tel:${shop.phoneTel}`} className="hover:text-white">
                {shop.phoneDisplay}
              </a>
            </div>
            <div className="flex gap-3 text-sm">
              <ClockIcon className="mt-0.5 size-5 shrink-0 text-gold-400" />
              <ul className="space-y-1">
                {shop.hours.map(([day, time]) => (
                  <li key={day}>
                    <span className="text-emerald-100/70">{day}:</span> {time}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <p
          aria-hidden="true"
          className="pointer-events-none -mb-6 select-none text-center font-display text-[14vw] font-semibold uppercase leading-none tracking-wider text-white/5"
        >
          {shop.shortName}
        </p>
      </div>

      <div className="relative border-t border-white/10 bg-black/20">
        <div className="mx-auto flex max-w-360 flex-col items-center justify-between gap-3 px-4 py-5 pb-20 text-center text-xs text-emerald-100/70 sm:flex-row sm:px-6 sm:pb-5 sm:text-left">
          <p className="max-w-3xl">
            Information on this website is for general awareness and is not a
            substitute for medical advice. Please consult a registered
            practitioner before using any medicine.
          </p>
          <a
            href="#"
            className="shrink-0 rounded-full border border-white/20 px-4 py-2 font-semibold text-white hover:bg-white/10"
          >
            Back to top ↑
          </a>
        </div>
      </div>
    </footer>
  );
}
