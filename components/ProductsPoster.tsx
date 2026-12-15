"use client";

import Link from "next/link";
import ProductThumb from "./ProductThumb";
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
  image_url: string | null;
};

const INTERVAL = 5000;

type PosterSlide = {
  key: string;
  bg: string;
  glow: string;
  eyebrow: { en: string; mr: string };
  title: { en: string; mr: string };
  subtitle: { en: string; mr: string };
  cta: { en: string; mr: string };
  href: string;
  items: PosterItem[];
};

function ArrowRight({ className = "size-3.5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M4 10h12M11 5l5 5-5 5" />
    </svg>
  );
}

function ItemSpotlight({
  item,
  index,
  isSale,
}: {
  item: PosterItem;
  index: number;
  isSale: boolean;
}) {
  const off =
    isSale &&
    item.sale_price != null &&
    item.regular_price > 0 &&
    item.sale_price < item.regular_price
      ? Math.round((1 - item.sale_price / item.regular_price) * 100)
      : 0;

  return (
    <div
      className={`h-[4.625rem] w-[10.75rem] items-center gap-2.5 rounded-xl border border-white/15 bg-black/25 px-3 py-2 backdrop-blur-sm ${
        index === 2 ? "hidden xl:flex" : "flex"
      }`}
    >
      <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white p-0.5 shadow-[0_6px_12px_rgba(0,0,0,0.35)]">
        <ProductThumb
          category={item.category}
          imageUrl={item.image_url}
          name={item.name}
          brand={item.brand}
          potency={null}
          size={120}
          backdrop={false}
          className="aspect-square size-full bg-white"
          imgPadding="p-0.5"
        />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[9px] font-semibold uppercase tracking-wider text-gold-400">
          {item.brand || "\u00A0"}
        </p>
        <p className="truncate text-xs font-semibold leading-tight text-white">
          {item.name}
        </p>
        <div className="mt-0.5 flex min-h-4 items-center gap-1.5">
          <span className="truncate text-[10px] text-white/75">
            {item.category || "\u00A0"}
          </span>
          {off > 0 && (
            <span className="shrink-0 rounded bg-gold-400/20 px-1.5 py-0.5 text-[9px] font-semibold text-gold-400">
              -{off}%
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

const whatsappSteps = [
  { num: "01", en: "Add items", mr: "औषधे निवडा" },
  { num: "02", en: "Send cart", mr: "यादी पाठवा" },
  { num: "03", en: "Quick reply", mr: "लगेच निरोप" },
];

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
            glow: "bg-[radial-gradient(500px_circle_at_75%_20%,rgba(45,212,191,0.18),transparent_65%)]",
            eyebrow: { en: "Just arrived", mr: "नुकतेच आलेले" },
            title: { en: "New arrivals", mr: "नवीन औषधे" },
            subtitle: {
              en: "Freshly stocked dilutions, mother tinctures & remedies.",
              mr: "नुकतीच दाखल झालेली डायल्यूशन्स आणि औषधे.",
            },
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
            bg: "from-[#2d0c12] via-[#5c1620] to-[#7c2224]",
            glow: "bg-[radial-gradient(500px_circle_at_75%_25%,rgba(227,194,106,0.22),transparent_65%)]",
            eyebrow: {
              en: "Limited-time offers",
              mr: "मर्यादित काळासाठी ऑफर्स",
            },
            title: { en: `Up to ${maxOff}% off`, mr: `${maxOff}% पर्यंत सूट` },
            subtitle: {
              en: "Live discounts on selected packs while offers last.",
              mr: "निवडक औषधांवर सध्या विशेष सूट सुरू आहे.",
            },
            cta: { en: "See all offers", mr: "सर्व ऑफर्स पाहा" },
            href: "/products?view=sale",
            items: sale,
          },
        ]
      : []),
    {
      key: "order",
      bg: "from-[#03261d] via-brand-900 to-[#0a5a44]",
      glow: "bg-[radial-gradient(500px_circle_at_78%_20%,rgba(227,194,106,0.18),transparent_65%)]",
      eyebrow: { en: "Easy ordering", mr: "सोपी ऑर्डर" },
      title: { en: "Order on WhatsApp", mr: "WhatsApp वर ऑर्डर" },
      subtitle: {
        en: "No online payment — we confirm prices and delivery directly in chat.",
        mr: "ऑनलाईन पेमेंट नाही — किंमत व डिलिव्हरी थेट WhatsApp वर ठरते.",
      },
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
      className="relative h-52 overflow-hidden rounded-2xl border border-black/10 shadow-[0_18px_40px_-22px_rgba(6,78,59,0.5)] sm:h-40"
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
            <div className={`pointer-events-none absolute inset-0 ${s.glow}`} />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full border border-gold-400/15"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.03)_1px,transparent_1px)] [background-size:36px_36px] [mask-image:radial-gradient(ellipse_at_right,black_20%,transparent_80%)]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-linear-to-t from-black/25 to-transparent"
            />

            <div className="relative flex h-full flex-col justify-center gap-3 px-5 pb-8 pt-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-7 sm:pb-6 sm:pt-3">
              <div className="min-w-0 sm:flex-1">
                <div className="inline-flex items-center gap-1.5 rounded-full border border-gold-400/30 bg-white/8 px-2.5 py-0.5 backdrop-blur-xs">
                  <span
                    aria-hidden="true"
                    className="size-1.5 rounded-full bg-gold-400"
                  />
                  <span className="truncate text-[10px] font-semibold uppercase tracking-[0.2em] text-gold-400">
                    <T en={s.eyebrow.en} mr={s.eyebrow.mr} />
                  </span>
                </div>
                <h2 className="mt-2 font-display text-[1.35rem] font-semibold leading-tight tracking-tight sm:truncate sm:text-[1.75rem]">
                  <T en={s.title.en} mr={s.title.mr} />
                </h2>
                <p className="mt-1 line-clamp-2 max-w-md text-xs leading-snug text-white/80 sm:line-clamp-1 sm:text-[13px]">
                  <T en={s.subtitle.en} mr={s.subtitle.mr} />
                </p>
              </div>

              {s.items.length > 0 ? (
                <div className="hidden shrink-0 items-stretch gap-2.5 md:flex">
                  {s.items.slice(0, 3).map((item, idx) => (
                    <ItemSpotlight
                      key={item.id}
                      item={item}
                      index={idx}
                      isSale={s.key === "sale"}
                    />
                  ))}
                </div>
              ) : (
                <div className="hidden shrink-0 items-center gap-2 rounded-xl border border-white/15 bg-black/20 p-2.5 backdrop-blur-sm md:flex">
                  {whatsappSteps.map((step) => (
                    <div
                      key={step.num}
                      className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/6 px-2.5 py-1.5"
                    >
                      <span className="flex size-5 items-center justify-center rounded-full bg-gold-400 font-display text-[10px] font-bold text-stone-950">
                        {step.num}
                      </span>
                      <span className="text-xs font-medium text-white/95">
                        <T en={step.en} mr={step.mr} />
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <Link
                href={s.href}
                className="btn-shine inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full bg-linear-to-r from-gold-400 to-[#edd285] px-4 py-2 text-xs font-semibold text-stone-950 shadow-[0_8px_18px_-6px_rgba(227,194,106,0.6)] transition hover:brightness-105 sm:px-5 sm:py-2.5 sm:text-sm"
              >
                <span>
                  <T en={s.cta.en} mr={s.cta.mr} />
                </span>
                <ArrowRight />
              </Link>
            </div>
          </div>
        );
      })}

      <div className="absolute bottom-2 left-1/2 z-20 flex -translate-x-1/2 gap-1.5">
        {slides.map((s, i) => (
          <button
            key={s.key}
            type="button"
            aria-label={`${pick(lang, "Show", "दाखवा")}: ${pick(lang, s.title.en, s.title.mr)}`}
            onClick={() => go(i)}
            className="flex h-4 items-center"
          >
            <span
              className={`block h-1.5 rounded-full transition-all ${
                i === index ? "w-6 bg-gold-400" : "w-1.5 bg-white/45"
              }`}
            />
          </button>
        ))}
      </div>
    </section>
  );
}
