"use client";

import Link from "next/link";
import Image from "next/image";
import type { ReactNode } from "react";
import { shop } from "../lib/shop";
import ProductThumb from "./ProductThumb";
import type { PosterItem } from "./ProductsPoster";
import { useAutoAdvance } from "./useAutoAdvance";
import { pick, useLang, type Lang } from "./useLang";
import T from "./T";

const INTERVAL = 5000;

type Slide = {
  key: string;
  label: string;
  bg: string;
  glow: string;
  body: ReactNode;
  art?: ReactNode;
  poster?: boolean;
};

function HomoeopathyPoster({ lang }: { lang: Lang }) {
  return (
    <Link
      href="/products"
      aria-label={pick(
        lang,
        "Shop homoeopathic medicines",
        "होमिओपॅथिक औषधे खरेदी करा",
      )}
      className="absolute inset-0"
    >
      <picture className="absolute inset-y-0 left-1/2 block w-full -translate-x-1/2 landscape:w-[76%]">
        <source media="(max-width: 639px)" srcSet="/posters/homeopathy-mobile.png" />
        <Image
          src="/posters/homeopathy-desktop.png"
          alt="Best Homoeopathy — care at one click, with a selection of homoeopathic products"
          fill
          sizes="100vw"
          className="object-fill"
          loading="eager"
          fetchPriority="high"
        />
      </picture>
      <span className="sr-only">
        {pick(lang, "Shop now", "आता खरेदी करा")}
      </span>
    </Link>
  );
}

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
      className={`overflow-hidden rounded-2xl border border-gold-400/40 bg-white p-1.5 shadow-[0_20px_36px_-10px_rgba(0,0,0,0.55)] ring-1 ring-black/5 ${className}`}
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
  footerLabel,
  centerProducts = false,
  items = [],
}: {
  badge?: ReactNode;
  sublabel?: ReactNode;
  footerLabel?: ReactNode;
  centerProducts?: boolean;
  items?: PosterItem[];
}) {
  const b = shop.brands;
  const left = items[1];
  const center = items[0];
  const right = items[2];
  return (
    <div className="relative mx-auto flex h-72 w-full max-w-[24rem] flex-col justify-between overflow-hidden rounded-3xl border border-white/15 bg-linear-to-b from-white/12 via-white/5 to-black/30 p-4 shadow-[0_28px_60px_-15px_rgba(0,0,0,0.65)] backdrop-blur-md">
      {/* Soft warm spotlight behind bottles */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_48%,rgba(227,194,106,0.22),transparent_68%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-10 bottom-11 h-5 rounded-full bg-gold-400/20 blur-md"
      />

      <div className="relative z-20 flex items-center justify-between gap-2">
        {badge ? (
          <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 shadow-sm">
            <span className="size-1.5 rounded-full bg-amber-500" />
            <span className="text-[11px] font-semibold tracking-wide text-stone-900">
              {badge}
            </span>
          </div>
        ) : (
          <span />
        )}
        {sublabel && (
          <span className="rounded-full border border-white/15 bg-white/8 px-2.5 py-0.5 text-[10px] font-medium text-white/85">
            {sublabel}
          </span>
        )}
      </div>

      <div
        className={`relative z-10 flex w-full justify-center px-2 ${
          centerProducts ? "flex-1 items-center" : "items-end pt-2"
        }`}
      >
        <StagePhotoTile
          item={left}
          fallbackName="Calendula"
          fallbackBrand={b[1] ?? b[0]}
          fallbackCategory="Mother Tinctures"
          className="-mr-4 mb-1.5 w-[31%] -rotate-6 transition-transform duration-500"
        />
        <StagePhotoTile
          item={center}
          fallbackName="Arnica Montana"
          fallbackBrand={b[0]}
          fallbackCategory="Dilutions"
          className="relative z-10 w-[41%] ring-2 ring-gold-400/40"
        />
        <StagePhotoTile
          item={right}
          fallbackName="Silicea"
          fallbackBrand={b[2] ?? b[0]}
          fallbackCategory="Biochemic Tablets"
          className="-ml-4 mb-1.5 w-[31%] rotate-6 transition-transform duration-500"
        />
      </div>

      {footerLabel && (
        <div className="relative z-20 border-t border-white/12 pt-2 text-center text-[11px] font-medium tracking-wide text-emerald-100/85">
          {footerLabel}
        </div>
      )}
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

export default function HeroCarousel({
  maxOff,
  saleProducts = [],
}: {
  maxOff: number;
  saleProducts?: PosterItem[];
}) {
  const lang = useLang();
  const offerShowcase = saleProducts.slice(0, 3);

  const slides: Slide[] = [
    {
      key: "homoeopathy-poster",
      label: "Best Homoeopathy",
      bg: "bg-[#19b77f]",
      glow: "",
      body: null,
      poster: true,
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
                <div className="mt-4 flex items-center gap-3 sm:gap-5">
                  <div className="relative flex size-24 shrink-0 items-center justify-center rounded-full border border-gold-400/45 bg-[radial-gradient(circle_at_35%_30%,rgba(255,255,255,0.16),rgba(227,194,106,0.12)_48%,rgba(0,0,0,0.12))] shadow-[0_12px_30px_-12px_rgba(227,194,106,0.65)] sm:size-32">
                    <span
                      aria-hidden="true"
                      className="absolute inset-1.5 rounded-full border border-dashed border-gold-300/45"
                    />
                    <p className="relative font-display text-4xl font-semibold leading-none tracking-tight text-white sm:text-6xl">
                      {maxOff}
                      <span className="text-gold-400">%</span>
                    </p>
                  </div>
                  <div className="min-w-0 border-l border-gold-400/35 pl-3 sm:pl-5">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-gold-400">
                      <T en="Up to" mr="जास्तीत जास्त" />
                    </p>
                    <p className="mt-1 font-display text-base font-medium leading-snug text-white sm:text-xl">
                      <T en="off on selected medicines" mr="सूट निवडक औषधांवर" />
                    </p>
                    <p className="mt-1.5 max-w-48 text-[11px] leading-relaxed text-rose-100/75 sm:text-xs">
                      <T
                        en="Special prices on selected homoeopathic packs."
                        mr="निवडक होमिओपॅथिक औषधांवर खास किंमती."
                      />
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
                centerProducts
                items={offerShowcase}
              />
            ),
          } satisfies Slide,
        ]
      : []),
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
      className="relative h-[36rem] overflow-hidden rounded-2xl border border-black/10 shadow-[0_22px_50px_-24px_rgba(6,78,59,0.55)] sm:h-[36rem] lg:h-[24rem]"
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
            {s.poster ? (
              <HomoeopathyPoster lang={lang} />
            ) : (
              <>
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

                <div className="relative mx-auto grid h-full max-w-360 items-center gap-4 px-5 pb-9 pt-5 sm:gap-6 sm:px-14 sm:pb-11 sm:pt-7 lg:grid-cols-[1.22fr_0.78fr] lg:gap-6 lg:px-16">
                  <div
                    className={`transition-all delay-150 duration-700 ${active ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"}`}
                  >
                    {s.body}
                  </div>
                  {s.art && (
                    <div
                      className={`flex min-w-0 items-center transition-all delay-200 duration-700 ${active ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"} lg:w-full`}
                    >
                      {s.art}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        );
      })}

      {slides.length > 1 && (
        <>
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
        </>
      )}
    </section>
  );
}
