import Link from "next/link";
import { shop } from "../lib/shop";

export default function ContactCta() {
  return (
    <section className="flex flex-col items-start justify-between gap-5 rounded-3xl bg-linear-to-r from-gold-500 to-gold-400 p-6 text-stone-900 sm:flex-row sm:items-center sm:p-8">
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
          className="rounded-full bg-stone-900 px-6 py-3 text-sm font-semibold text-white hover:bg-stone-800"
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
    </section>
  );
}
