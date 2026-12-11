"use client";

import Link from "next/link";
import { Illustration, looks } from "./ProductThumb";
import { useAutoAdvance } from "./useAutoAdvance";
import { pick, useLang } from "./useLang";
import T from "./T";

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
  eyebrow: { en: string; mr: string };
  title: { en: string; mr: string };
  cta: { en: string; mr: string };
  href: string;
  items: PosterItem[];
};

function Mini({ item }: { item: PosterItem }) {
  const look = (item.category && looks[item.category]) || looks.Dilutions;
  return (
    <div className="w-12 shrink-0">
      <Illustration
        look={look}
        name={item.name}
        brand={item.brand ?? ""}
        potency={item.potency ?? ""}
        backdrop={false}
        className="h-auto w-full drop-shadow-md"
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
  const lang = useLang();

  const slides: PosterSlide[] = [
    ...(newest.length > 0
      ? [
          {
            key: "new",
            bg: "from-[#042428] via-[#073f45] to-[#085c51]",
            eyebrow: { en: "Just arrived", mr: "नुकतेच आलेले" },
            title: { en: "New arrivals", mr: "नवीन औषधे" },
            cta: { en: "See new arrivals", mr: "नवीन औषधे पाहा" },
            href: "/products?view=new",
            items: newest,
          },
        ]
      : []),
    ...(sale.length > 0 && maxOff > 0
      ? [
          {
            key: "sale",
            bg: "from-[#350e15] via-[#661924] to-[#872728]",
            eyebrow: {
              en: "Limited-time offers",
              mr: "मर्यादित काळासाठी ऑफर्स",
            },
            title: { en: `Up to ${maxOff}% off`, mr: `${maxOff}% पर्यंत सूट` },
            cta: { en: "See all offers", mr: "सर्व ऑफर्स पाहा" },
            href: "/products?view=sale",
            items: sale,
          },
        ]
      : []),
    {
      key: "order",
      bg: "from-[#03261d] via-brand-900 to-[#0a5a44]",
      eyebrow: { en: "Easy ordering", mr: "सोपी ऑर्डर" },
      title: { en: "Order on WhatsApp", mr: "WhatsApp वर ऑर्डर" },
      cta: { en: "Open your cart", mr: "कार्ट उघडा" },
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
      className="relative h-24 overflow-hidden rounded-xl sm:h-20"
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
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(450px_circle_at_80%_20%,rgba(227,194,106,0.16),transparent_65%)]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.035)_1px,transparent_1px)] [background-size:32px_32px]"
            />
            <div className="relative flex h-full items-center gap-4 px-4 pb-2 sm:px-6">
              <div className="min-w-0 flex-1">
                <p className="truncate text-[10px] font-semibold uppercase tracking-[0.2em] text-gold-400">
                  <T en={s.eyebrow.en} mr={s.eyebrow.mr} />
                </p>
                <h2 className="truncate font-display text-lg font-semibold leading-tight sm:text-xl">
                  <T en={s.title.en} mr={s.title.mr} />
                </h2>
              </div>
              {s.items.length > 0 && (
                <div className="hidden items-center gap-1 md:flex">
                  {s.items.map((item) => (
                    <Mini key={item.id} item={item} />
                  ))}
                </div>
              )}
              <Link
                href={s.href}
                className="btn-shine shrink-0 rounded-full bg-linear-to-r from-gold-400 to-[#edd285] px-4 py-1.5 text-xs font-semibold text-stone-950 shadow-sm hover:brightness-105"
              >
                <T en={s.cta.en} mr={s.cta.mr} />
              </Link>
            </div>
          </div>
        );
      })}

      <div className="absolute bottom-1.5 left-1/2 z-20 flex -translate-x-1/2 gap-1.5">
        {slides.map((s, i) => (
          <button
            key={s.key}
            type="button"
            aria-label={`${pick(lang, "Show", "दाखवा")}: ${pick(lang, s.title.en, s.title.mr)}`}
            onClick={() => go(i)}
            className={`h-1.5 rounded-full transition-all ${i === index ? "w-5 bg-white" : "w-1.5 bg-white/50"}`}
          />
        ))}
      </div>
    </section>
  );
}
