"use client";

import Link from "next/link";
import { Illustration, looks } from "./ProductThumb";
import { useAutoAdvance } from "./useAutoAdvance";

export type PosterItem = {
  id: number | string;
  name: string;
  brand: string | null;
  category: string | null;
  potency: string | null;
  regular_price: number;
  sale_price: number | null;
};

const INTERVAL = 5000;

type PosterSlide = {
  key: string;
  bg: string;
  eyebrow: string;
  title: string;
  text: string;
  cta: string;
  href: string;
  items: PosterItem[];
};

function Mini({ item }: { item: PosterItem }) {
  const look = (item.category && looks[item.category]) || looks.Dilutions;
  return (
    <div className="w-16 shrink-0 lg:w-20">
      <Illustration
        look={look}
        name={item.name}
        brand={item.brand ?? ""}
        potency={item.potency ?? ""}
        backdrop={false}
        className="h-auto w-full drop-shadow-lg"
      />
    </div>
  );
}

export default function ProductsPoster({
  newest,
  sale,
  maxOff,
}: {
  newest: PosterItem[];
  sale: PosterItem[];
  maxOff: number;
}) {
  const slides: PosterSlide[] = [
    ...(newest.length > 0
      ? [
          {
            key: "new",
            bg: "from-indigo-900 via-indigo-800 to-teal-700",
            eyebrow: "Just arrived",
            title: "New arrivals",
            text: newest.map((n) => n.name).join(" · "),
            cta: "See new arrivals",
            href: "/products?view=new",
            items: newest,
          },
        ]
      : []),
    ...(sale.length > 0 && maxOff > 0
      ? [
          {
            key: "sale",
            bg: "from-coral-700 via-coral-600 to-amber-500",
            eyebrow: "Limited-time offers",
            title: `Up to ${maxOff}% off`,
            text: sale.map((n) => n.name).join(" · "),
            cta: "See all offers",
            href: "/products?view=sale",
            items: sale,
          },
        ]
      : []),
    {
      key: "order",
      bg: "from-brand-900 via-brand-800 to-accent-700",
      eyebrow: "Easy ordering",
      title: "Order on WhatsApp",
      text: "Add to cart, send it in one tap, and we confirm price and delivery in the chat.",
      cta: "Open your cart",
      href: "/cart",
      items: [],
    },
  ];

  const { index, go, rootRef, rootProps } = useAutoAdvance(
    slides.length,
    INTERVAL,
  );

  return (
    <section
      ref={rootRef}
      {...rootProps}
      aria-roledescription="carousel"
      aria-label="Featured medicines"
      className="relative h-40 overflow-hidden rounded-2xl sm:h-32"
    >
      {slides.map((s, i) => {
        const active = i === index;
        return (
          <div
            key={s.key}
            inert={!active}
            aria-hidden={!active}
            className={`absolute inset-0 bg-linear-to-r ${s.bg} text-white transition-opacity duration-700 ${
              active ? "z-10 opacity-100" : "pointer-events-none z-0 opacity-0"
            }`}
          >
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.08)_1px,transparent_1px)] [background-size:20px_20px]" />
            <div className="relative flex h-full items-center justify-between gap-4 px-5 sm:px-8">
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-400">
                  {s.eyebrow}
                </p>
                <h2 className="mt-1 font-display text-2xl font-semibold leading-tight sm:text-3xl">
                  {s.title}
                </h2>
                <p className="mt-1 line-clamp-1 max-w-md text-sm text-white/85">
                  {s.text}
                </p>
                <Link
                  href={s.href}
                  className="btn-shine mt-2 inline-block rounded-full bg-gold-400 px-4 py-1.5 text-xs font-semibold text-stone-900 hover:bg-gold-500"
                >
                  {s.cta}
                </Link>
              </div>
              {s.items.length > 0 && (
                <div className="hidden items-end gap-1 sm:flex">
                  {s.items.map((item) => (
                    <Mini key={item.id} item={item} />
                  ))}
                </div>
              )}
            </div>
          </div>
        );
      })}

      <div className="absolute bottom-2 right-4 z-20 flex gap-1.5">
        {slides.map((s, i) => (
          <button
            key={s.key}
            type="button"
            aria-label={`Show ${s.title}`}
            onClick={() => go(i)}
            className={`h-1.5 rounded-full transition-all ${i === index ? "w-6 bg-white" : "w-1.5 bg-white/50"}`}
          />
        ))}
      </div>
    </section>
  );
}
