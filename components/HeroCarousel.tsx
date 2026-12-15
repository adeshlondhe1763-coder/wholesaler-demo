"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { shop } from "../lib/shop";
import { shopMr } from "../lib/shopMr";
import ProductThumb from "./ProductThumb";
import type { PosterItem } from "./ProductsPoster";
import { useAutoAdvance } from "./useAutoAdvance";
import { pick, useLang } from "./useLang";
import T from "./T";

const INTERVAL = 5000;

type Slide = {
  key: string;
  label: string;
  bg: string;
  glow: string;
  photo?: boolean;
  body: ReactNode;
  art?: ReactNode;
};

function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-gold-400/30 bg-white/8 px-3 py-1 backdrop-blur-xs">
      <span
        aria-hidden="true"
        className="size-1.5 rounded-full bg-gold-400 shadow-[0_0_8px_rgba(227,194,106,0.9)]"
      />
      <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-gold-400">
        {children}
      </span>
    </div>
  );
}

function Headline({ children }: { children: ReactNode }) {
  return (
    <h2 className="mt-3 font-display text-[1.5rem] font-semibold leading-[1.1] tracking-[-0.015em] text-white sm:text-3xl lg:text-[2.35rem]">
      {children}
    </h2>
  );
}

function Hairline() {
  return (
    <div className="mt-3 flex items-center gap-2" aria-hidden="true">
      <span className="h-[2px] w-10 rounded-full bg-linear-to-r from-gold-400 to-gold-500/40" />
      <span className="size-1 rounded-full bg-gold-400/70" />
    </div>
  );
}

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

function Primary({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="btn-shine inline-flex items-center gap-2 rounded-full bg-linear-to-r from-gold-400 to-[#edd285] px-5 py-2.5 text-xs font-semibold tracking-wide text-stone-950 shadow-[0_8px_20px_-6px_rgba(227,194,106,0.65)] transition hover:brightness-105 sm:text-sm"
    >
      <span>{children}</span>
      <ArrowRight />
    </Link>
  );
}

function Ghost({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/6 px-5 py-2.5 text-xs font-medium text-white backdrop-blur-xs transition hover:border-white/45 hover:bg-white/14 sm:text-sm"
    >
      {children}
    </Link>
  );
}

function StagePhotoTile({
  item,
  fallbackName,
  fallbackBrand,
  fallbackCategory,
  className,
}: {
  item?: PosterItem;
  fallbackName: string;
  fallbackBrand: string;
  fallbackCategory: string;
  className: string;
}) {
  const name = item?.name ?? fallbackName;
  const brand = item?.brand ?? fallbackBrand;
  const category = item?.category ?? fallbackCategory;
  return (
    <div
      className={`overflow-hidden rounded-2xl border border-gold-400/35 bg-white p-1.5 shadow-[0_18px_28px_rgba(0,0,0,0.45)] ${className}`}
    >
      <ProductThumb
        category={category}
        imageUrl={item?.image_url ?? null}
        name={name}
        brand={brand}
        potency={null}
        size={320}
        backdrop={false}
        className="aspect-square size-full overflow-hidden rounded-xl bg-white"
        imgPadding="p-1"
      />
    </div>
  );
}

function ApothecaryBottleStage({
  badge,
  sublabel,
  items = [],
}: {
  badge?: ReactNode;
  sublabel?: ReactNode;
  items?: PosterItem[];
}) {
  const b = shop.brands;
  const left = items[1];
  const center = items[0];
  const right = items[2];
  return (
    <div className="relative mx-auto flex h-64 w-full max-w-[22rem] items-center justify-center">
      {/* Arch architectural backdrop */}
      <div
        aria-hidden="true"
        className="absolute inset-x-4 bottom-3 top-2 rounded-t-full rounded-b-3xl border border-white/15 bg-linear-to-b from-white/12 via-white/5 to-black/15 shadow-2xl backdrop-blur-xs"
      />
      <div
        aria-hidden="true"
        className="absolute inset-x-8 bottom-6 top-6 rounded-t-full rounded-b-2xl border border-gold-400/20"
      />
      {/* Warm plinth glow beneath bottles */}
      <div
        aria-hidden="true"
        className="absolute bottom-7 h-5 w-52 rounded-full bg-gold-400/20 blur-md"
      />

      {badge && (
        <div className="absolute right-1 top-3 z-20 rounded-xl border border-gold-400/40 bg-[#1a130e]/90 px-3 py-1.5 text-right shadow-xl backdrop-blur-sm">
          <div className="text-[11px] font-semibold tracking-wide text-gold-400">
            {badge}
          </div>
          {sublabel && (
            <div className="text-[10px] text-white/75">{sublabel}</div>
          )}
        </div>
      )}

      <div className="relative z-10 flex w-full items-end justify-center px-3 pt-6">
        <StagePhotoTile
          item={left}
          fallbackName="Calendula"
          fallbackBrand={b[1] ?? b[0]}
          fallbackCategory="Mother Tinctures"
          className="-mr-4 mb-2 w-[31%] -rotate-6"
        />
        <StagePhotoTile
          item={center}
          fallbackName="Arnica Montana"
          fallbackBrand={b[0]}
          fallbackCategory="Dilutions"
          className="relative z-10 w-[41%]"
        />
        <StagePhotoTile
          item={right}
          fallbackName="Silicea"
          fallbackBrand={b[2] ?? b[0]}
          fallbackCategory="Biochemic Tablets"
          className="-ml-4 mb-2 w-[31%] rotate-6"
        />
      </div>
    </div>
  );
}

function BrandShowcaseCard({
  brands,
  spotlight,
}: {
  brands: string[];
  spotlight?: PosterItem;
}) {
  const featured = brands.slice(0, 6);
  const b = shop.brands;
  return (
    <div className="relative mx-auto w-full max-w-[22rem] overflow-hidden rounded-2xl border border-white/15 bg-linear-to-br from-white/12 via-white/6 to-black/20 p-5 text-white shadow-2xl backdrop-blur-sm">
      <div className="flex items-center justify-between border-b border-white/12 pb-3">
        <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-gold-400">
          <T en="Verified stockists" mr="अधिकृत कंपन्या" />
        </span>
        <span className="rounded-full bg-emerald-400/15 px-2 py-0.5 text-[10px] font-medium text-emerald-200">
          <T en="Fresh batches" mr="ताजा साठा" />
        </span>
      </div>

      <div className="mt-3.5 grid grid-cols-[1fr_6rem] items-center gap-3">
        <div className="grid grid-cols-2 gap-2">
          {featured.map((brand) => (
            <Link
              key={brand}
              href={`/products?brand=${encodeURIComponent(brand)}`}
              className="group flex items-center justify-between rounded-lg border border-white/15 bg-black/20 px-2.5 py-2 text-xs font-medium text-white/95 transition hover:border-gold-400/50 hover:bg-white/12"
            >
              <span className="truncate">{brand}</span>
              <span
                aria-hidden="true"
                className="text-gold-400/70 transition group-hover:translate-x-0.5 group-hover:text-gold-400"
              >
                →
              </span>
            </Link>
          ))}
        </div>

        <div className="flex flex-col items-center rounded-xl border border-gold-400/20 bg-white/8 p-1.5">
          <div className="size-20 overflow-hidden rounded-lg bg-white p-0.5 shadow-md">
            <ProductThumb
              category={spotlight?.category ?? "Dilutions"}
              imageUrl={spotlight?.image_url ?? null}
              name={spotlight?.name ?? "SBL Medicine"}
              brand={spotlight?.brand ?? featured[0] ?? b[0]}
              potency={null}
              size={200}
              backdrop={false}
              className="aspect-square size-full bg-white"
              imgPadding="p-0.5"
            />
          </div>
          <span className="mt-1.5 text-[9px] font-medium uppercase tracking-widest text-gold-400/90">
            <T en="Sealed packs" mr="सीलबंद पॅक" />
          </span>
        </div>
      </div>
    </div>
  );
}

function Chevron({ dir }: { dir: "left" | "right" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={dir === "left" ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} />
    </svg>
  );
}

const orderSteps = [
  { en: "Browse and add to your cart", mr: "औषधे निवडा आणि कार्टमध्ये टाका" },
  { en: "Send your cart on WhatsApp", mr: "कार्ट WhatsApp वर पाठवा" },
  {
    en: "We confirm price and delivery",
    mr: "आम्ही किंमत व डिलिव्हरी निश्चित करतो",
  },
];

export default function HeroCarousel({
  maxOff,
  brands,
  featuredProducts = [],
  saleProducts = [],
}: {
  maxOff: number;
  brands: string[];
  featuredProducts?: PosterItem[];
  saleProducts?: PosterItem[];
}) {
  const lang = useLang();
  const offerShowcase = [
    ...saleProducts,
    ...featuredProducts.filter(
      (f) => !saleProducts.some((s) => s.id === f.id),
    ),
  ].slice(0, 3);

  const slides: Slide[] = [
    {
      key: "store",
      label: "Our pharmacy",
      bg: "bg-linear-to-br from-[#03261d] via-brand-900 to-[#0a5a44]",
      glow: "bg-[radial-gradient(600px_circle_at_82%_20%,rgba(227,194,106,0.16),transparent_60%)]",
      photo: Boolean(shop.heroImage),
      body: (
        <>
          <Eyebrow>
            <T en={shop.name} mr={shopMr.name} />
          </Eyebrow>
          <Headline>
            <T
              en="Homeopathic medicines, close to home"
              mr="होमिओपॅथिक औषधे, तुमच्या जवळ"
            />
          </Headline>
          <Hairline />
          <p className="mt-3 max-w-md text-xs leading-relaxed text-emerald-50/85 sm:text-[15px]">
            <T en={shop.tagline} mr={shopMr.tagline} />
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            <Primary href="/products">
              <T en="Browse medicines" mr="औषधे पाहा" />
            </Primary>
            <Ghost href="/contact">
              <T en="Contact us" mr="संपर्क करा" />
            </Ghost>
          </div>
        </>
      ),
      art: shop.heroImage ? undefined : (
        <ApothecaryBottleStage
          badge={<T en="Genuine stock" mr="अस्सल औषधे" />}
          sublabel={<T en="Direct WhatsApp order" mr="थेट WhatsApp ऑर्डर" />}
          items={featuredProducts}
        />
      ),
    },
    ...(maxOff > 0
      ? [
          {
            key: "offers",
            label: "Special offers",
            bg: "bg-linear-to-br from-[#2d0c12] via-[#5c1620] to-[#7c2224]",
            glow: "bg-[radial-gradient(620px_circle_at_78%_28%,rgba(227,194,106,0.22),transparent_60%)]",
            body: (
              <>
                <Eyebrow>
                  <T en="Limited-time offers" mr="मर्यादित काळासाठी ऑफर्स" />
                </Eyebrow>
                <div className="mt-3 flex items-center gap-4 sm:gap-5">
                  <p className="font-display text-[3.25rem] font-semibold leading-none tracking-tight text-white sm:text-[4.5rem]">
                    {maxOff}
                    <span className="text-gold-400">%</span>
                  </p>
                  <div className="border-l border-gold-400/35 pl-4">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-gold-400">
                      <T en="Up to" mr="जास्तीत जास्त" />
                    </p>
                    <p className="mt-0.5 font-display text-lg font-medium leading-snug text-white sm:text-xl">
                      <T en="off on selected medicines" mr="सूट निवडक औषधांवर" />
                    </p>
                  </div>
                </div>
                <div className="mt-5 flex flex-wrap items-center gap-2.5">
                  <Primary href="#offers">
                    <T en="See today’s offers" mr="आजच्या ऑफर्स पाहा" />
                  </Primary>
                </div>
              </>
            ),
            art: (
              <ApothecaryBottleStage
                badge={
                  <T
                    en={`Save up to ${maxOff}%`}
                    mr={`${maxOff}% पर्यंत बचत`}
                  />
                }
                sublabel={<T en="Selected packs" mr="निवडक औषधांवर" />}
                items={offerShowcase}
              />
            ),
          } satisfies Slide,
        ]
      : []),
    {
      key: "wholesale",
      label: "Wholesale supply",
      bg: "bg-linear-to-br from-[#0b1310] via-[#10251c] to-[#064a38]",
      glow: "bg-[radial-gradient(620px_circle_at_80%_20%,rgba(16,185,129,0.18),transparent_60%)]",
      body: (
        <>
          <Eyebrow>
            <T en="Wholesale supply" mr="घाऊक पुरवठा" />
          </Eyebrow>
          <Headline>
            <T
              en="Wholesale for doctors and retailers"
              mr="डॉक्टर आणि मेडिकल दुकानदारांसाठी घाऊक पुरवठा"
            />
          </Headline>
          <Hairline />
          <p className="mt-3 max-w-md text-xs leading-relaxed text-stone-200/90 sm:text-[15px]">
            <T
              en="Trusted homeopathic brands in regular stock with quick WhatsApp ordering."
              mr="नावाजलेल्या होमिओपॅथिक कंपन्यांचा नियमित साठा आणि WhatsApp वर झटपट ऑर्डर."
            />
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            <Primary href="/products">
              <T en="Browse medicines" mr="औषधे पाहा" />
            </Primary>
            <Ghost href="/contact">
              <T en="Contact us" mr="संपर्क करा" />
            </Ghost>
          </div>
        </>
      ),
      art:
        shop.hours.length > 0 ? (
          <div className="mx-auto w-full max-w-[22rem] overflow-hidden rounded-2xl border border-white/15 bg-black/25 text-white shadow-2xl backdrop-blur-sm">
            <div className="flex items-center justify-between border-b border-white/10 bg-white/6 px-5 py-3">
              <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-400">
                <T en="Shop hours" mr="दुकानाच्या वेळा" />
              </p>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/15 px-2 py-0.5 text-[10px] font-medium text-emerald-200">
                <span className="size-1.5 rounded-full bg-emerald-400" />
                <T en="B2B & Retail" mr="घाऊक व किरकोळ" />
              </span>
            </div>
            <ul className="space-y-2.5 px-5 py-4 text-sm">
              {shop.hours.map(([day, time], i) => (
                <li
                  key={day}
                  className="flex items-baseline justify-between gap-4 border-b border-dashed border-white/12 pb-2.5 last:border-0 last:pb-0"
                >
                  <span className="text-stone-300">
                    <T en={day} mr={shopMr.hours[i]?.[0]} />
                  </span>
                  <span className="font-semibold tabular-nums text-white">
                    <T en={time} mr={shopMr.hours[i]?.[1]} />
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : undefined,
    },
    {
      key: "order",
      label: "How to order",
      bg: "bg-linear-to-br from-[#042428] via-[#073f45] to-[#085c51]",
      glow: "bg-[radial-gradient(600px_circle_at_78%_30%,rgba(45,212,191,0.18),transparent_60%)]",
      body: (
        <>
          <Eyebrow>
            <T en="Easy ordering" mr="सोपी ऑर्डर" />
          </Eyebrow>
          <Headline>
            <T
              en="Order in three simple steps"
              mr="तीन सोप्या पायऱ्यांत ऑर्डर करा"
            />
          </Headline>
          <Hairline />
          <p className="mt-3 max-w-md text-xs leading-relaxed text-teal-50/85 sm:text-[15px]">
            <T
              en="No payment on the website. We confirm everything with you on WhatsApp."
              mr="वेबसाईटवर पैसे भरायचे नाहीत. सर्व काही आम्ही तुमच्याशी WhatsApp वर निश्चित करतो."
            />
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            <Primary href="/products">
              <T en="Start shopping" mr="खरेदी सुरू करा" />
            </Primary>
          </div>
        </>
      ),
      art: (
        <div className="mx-auto w-full max-w-[22rem] rounded-2xl border border-white/15 bg-black/20 p-5 text-white shadow-2xl backdrop-blur-sm">
          <ol className="relative space-y-3.5 before:absolute before:bottom-4 before:left-3.5 before:top-4 before:w-px before:bg-linear-to-b before:from-gold-400/70 before:to-gold-400/15">
            {orderSteps.map((s, i) => (
              <li key={s.en} className="relative flex items-center gap-3.5">
                <span className="relative z-10 flex size-7 shrink-0 items-center justify-center rounded-full border border-gold-400/40 bg-gold-400 font-display text-xs font-bold text-stone-950 shadow-sm">
                  0{i + 1}
                </span>
                <span className="rounded-lg border border-white/10 bg-white/7 px-3 py-2 text-xs font-medium text-white/95 sm:text-[13px] flex-1">
                  <T en={s.en} mr={s.mr} />
                </span>
              </li>
            ))}
          </ol>
        </div>
      ),
    },
    {
      key: "brands",
      label: "Our brands",
      bg: "bg-linear-to-br from-[#04281e] via-[#064534] to-[#0a5b44]",
      glow: "bg-[radial-gradient(620px_circle_at_80%_20%,rgba(227,194,106,0.16),transparent_60%)]",
      body: (
        <>
          <Eyebrow>
            <T en="Our brands" mr="आमच्याकडील कंपन्या" />
          </Eyebrow>
          <Headline>
            <T en="The brands we stock" mr="आमच्याकडे मिळणाऱ्या कंपन्या" />
          </Headline>
          <Hairline />
          <p className="mt-3 hidden max-w-md text-[15px] leading-relaxed text-emerald-50/85 lg:block">
            <T
              en="Dilutions, mother tinctures, biochemic tablets and specialties from trusted Indian manufacturers."
              mr="नावाजलेल्या भारतीय कंपन्यांची डायल्यूशन्स, मदर टिंक्चर आणि बायोकेमिक औषधे."
            />
          </p>
          <div className="mt-3.5 flex max-w-md flex-wrap gap-1.5 lg:hidden">
            {brands.slice(0, 8).map((b) => (
              <Link
                key={b}
                href={`/products?brand=${encodeURIComponent(b)}`}
                className="rounded-full border border-white/25 bg-white/8 px-3 py-1 text-xs font-medium text-white/95 transition hover:border-gold-400/60 hover:bg-white/15"
              >
                {b}
              </Link>
            ))}
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            <Primary href="#brands">
              <T en="Shop by brand" mr="कंपनीनुसार पाहा" />
            </Primary>
          </div>
        </>
      ),
      art: (
        <BrandShowcaseCard brands={brands} spotlight={featuredProducts[0]} />
      ),
    },
  ];

  const { index, go, paused, togglePause, running, tick, rootRef, rootProps } =
    useAutoAdvance(slides.length, INTERVAL);

  const ctl =
    "absolute z-20 flex items-center justify-center rounded-full border border-white/15 bg-black/25 text-white/90 backdrop-blur-md transition hover:border-white/30 hover:bg-black/45";

  return (
    <section
      ref={rootRef}
      {...rootProps}
      aria-roledescription="carousel"
      aria-label="Featured highlights"
      className="relative h-80 overflow-hidden rounded-2xl border border-black/10 shadow-[0_22px_50px_-24px_rgba(6,78,59,0.55)] sm:h-[22rem]"
    >
      {slides.map((s, i) => {
        const active = i === index;
        return (
          <div
            key={s.key}
            inert={!active}
            aria-hidden={!active}
            aria-label={s.label}
            className={`absolute inset-0 transition-opacity duration-700 ${s.bg} ${
              active ? "z-10 opacity-100" : "pointer-events-none z-0 opacity-0"
            }`}
          >
            {s.photo && shop.heroImage && (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={shop.heroImage}
                  alt=""
                  className="absolute inset-0 size-full object-cover"
                />
                <div className="absolute inset-0 bg-linear-to-r from-[#032119]/95 via-[#063e2f]/75 to-[#063e2f]/20 max-lg:to-[#063e2f]/70" />
              </>
            )}

            {/* Editorial atmospheric lighting + architectural motif */}
            <div className={`pointer-events-none absolute inset-0 ${s.glow}`} />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full border border-white/7"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-10 -top-10 size-64 rounded-full border border-gold-400/12"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.03)_1px,transparent_1px)] [background-size:48px_48px] [mask-image:radial-gradient(ellipse_at_top_right,black_20%,transparent_75%)]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-linear-to-t from-black/25 to-transparent"
            />

            <div className="relative mx-auto grid h-full max-w-360 items-center gap-6 px-6 pb-10 pt-6 sm:px-14 sm:pb-11 sm:pt-7 lg:grid-cols-[1.22fr_0.78fr] lg:px-16">
              <div
                className={`transition-all delay-150 duration-700 ${active ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"}`}
              >
                {s.body}
              </div>
              {s.art && (
                <div
                  className={`hidden items-center transition-all delay-200 duration-700 lg:flex ${active ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"}`}
                >
                  {s.art}
                </div>
              )}
            </div>
          </div>
        );
      })}

      <button
        type="button"
        aria-label={pick(lang, "Previous slide", "मागील")}
        onClick={() => go(index - 1)}
        className={`${ctl} left-3 top-1/2 hidden size-9 -translate-y-1/2 sm:flex`}
      >
        <Chevron dir="left" />
      </button>
      <button
        type="button"
        aria-label={pick(lang, "Next slide", "पुढील")}
        onClick={() => go(index + 1)}
        className={`${ctl} right-3 top-1/2 hidden size-9 -translate-y-1/2 sm:flex`}
      >
        <Chevron dir="right" />
      </button>

      <div className="absolute bottom-2.5 left-1/2 z-20 flex -translate-x-1/2 gap-2">
        {slides.map((s, i) => (
          <button
            key={s.key}
            type="button"
            onClick={() => go(i)}
            aria-label={`${pick(lang, "Show slide", "स्लाइड दाखवा")} ${i + 1}`}
            className="flex h-5 items-center"
          >
            <span className="block h-1 w-8 overflow-hidden rounded-full bg-white/25 sm:w-10">
              {i === index && (
                <span
                  key={tick}
                  className={`block h-full rounded-full bg-gold-400 ${paused ? "" : "hero-progress"}`}
                  style={
                    paused
                      ? undefined
                      : {
                          animationDuration: `${INTERVAL}ms`,
                          animationPlayState: running ? "running" : "paused",
                        }
                  }
                />
              )}
            </span>
          </button>
        ))}
      </div>

      <button
        type="button"
        aria-label={
          paused
            ? pick(lang, "Play slideshow", "सुरू करा")
            : pick(lang, "Pause slideshow", "थांबवा")
        }
        onClick={togglePause}
        className={`${ctl} bottom-2.5 right-3.5 size-7`}
      >
        <svg
          viewBox="0 0 24 24"
          className="size-3.5"
          fill="currentColor"
          aria-hidden="true"
        >
          {paused ? (
            <path d="M8 5v14l11-7z" />
          ) : (
            <path d="M7 5h4v14H7zM13 5h4v14h-4z" />
          )}
        </svg>
      </button>
    </section>
  );
}
