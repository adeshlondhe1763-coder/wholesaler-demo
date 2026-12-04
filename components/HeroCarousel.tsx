"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { shop } from "../lib/shop";
import { Illustration, looks } from "./ProductThumb";

const INTERVAL = 5000;

type Slide = {
  key: string;
  label: string;
  bg: string;
  photo?: boolean;
  body: ReactNode;
  art?: ReactNode;
};

function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold-400">
      {children}
    </p>
  );
}
function Headline({ children }: { children: ReactNode }) {
  return (
    <h2 className="mt-4 font-display text-4xl font-semibold leading-[1.05] text-white sm:text-5xl lg:text-6xl">
      {children}
    </h2>
  );
}
function Gold() {
  return <span className="mt-6 block h-1 w-16 rounded-full bg-gold-500" />;
}
function Primary({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="rounded-full bg-gold-400 px-7 py-3 text-sm font-semibold text-stone-900 shadow-lg hover:bg-gold-500"
    >
      {children}
    </Link>
  );
}
function Ghost({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="rounded-full border border-white/40 px-7 py-3 text-sm font-semibold text-white hover:bg-white/10"
    >
      {children}
    </Link>
  );
}

export function BottleTrio() {
  const b = shop.brands;
  return (
    <div className="relative mx-auto h-72 w-full max-w-md">
      <div className="absolute left-0 top-[22%] w-[46%] -rotate-6">
        <Illustration
          look={looks["Mother Tinctures"]}
          name="Calendula"
          brand={b[1] ?? b[0]}
          potency="Q"
          backdrop={false}
          className="h-auto w-full"
        />
      </div>
      <div className="absolute left-[24%] top-0 z-10 w-[54%]">
        <Illustration
          look={looks.Dilutions}
          name="Arnica Montana"
          brand={b[0]}
          potency="30C"
          backdrop={false}
          className="h-auto w-full"
        />
      </div>
      <div className="absolute right-0 top-[24%] w-[46%] rotate-6">
        <Illustration
          look={looks["Biochemic Tablets"]}
          name="Silicea"
          brand={b[2] ?? b[0]}
          potency="6X"
          backdrop={false}
          className="h-auto w-full"
        />
      </div>
    </div>
  );
}

function Chevron({ dir }: { dir: "left" | "right" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-5"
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
  brands,
}: {
  maxOff: number;
  brands: string[];
}) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hover, setHover] = useState(false);
  const [tick, setTick] = useState(0);
  const touchX = useRef<number | null>(null);

  const slides: Slide[] = [
    {
      key: "store",
      label: "Our pharmacy",
      bg: "bg-linear-to-br from-brand-900 via-brand-800 to-accent-700",
      photo: Boolean(shop.heroImage),
      body: (
        <>
          <Eyebrow>{shop.name}</Eyebrow>
          <Headline>Homeopathic medicines, close to home</Headline>
          <Gold />
          <p className="mt-5 max-w-md text-base text-emerald-50/90 sm:text-lg">
            {shop.tagline}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Primary href="/products">Browse medicines</Primary>
            <Ghost href="/contact">Visit our clinic</Ghost>
          </div>
        </>
      ),
      art: shop.heroImage ? undefined : <BottleTrio />,
    },
    ...(maxOff > 0
      ? [
          {
            key: "offers",
            label: "Special offers",
            bg: "bg-linear-to-br from-coral-700 via-coral-600 to-amber-500",
            body: (
              <>
                <Eyebrow>Limited-time offers</Eyebrow>
                <p className="mt-4 text-sm font-semibold uppercase tracking-[0.3em] text-emerald-100">
                  Up to
                </p>
                <p className="font-display text-[6rem] font-semibold leading-none text-white sm:text-[9rem]">
                  {maxOff}
                  <span className="text-gold-400">%</span>
                </p>
                <p className="text-xl text-emerald-50 sm:text-2xl">
                  off on selected medicines
                </p>
                <Gold />
                <div className="mt-6 flex flex-wrap gap-3">
                  <Primary href="#offers">See today’s offers</Primary>
                </div>
              </>
            ),
            art: <BottleTrio />,
          } satisfies Slide,
        ]
      : []),
    {
      key: "clinic",
      label: "Our clinic",
      bg: "bg-linear-to-br from-stone-900 via-stone-800 to-brand-900",
      body: (
        <>
          <Eyebrow>Clinic and pharmacy</Eyebrow>
          <Headline>See the doctor. Collect your medicines.</Headline>
          <Gold />
          <p className="mt-5 max-w-md text-base text-stone-200 sm:text-lg">
            {shop.doctor}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Primary href="/contact">Get directions</Primary>
            <Ghost href="/reviews">Read reviews</Ghost>
          </div>
        </>
      ),
      art: (
        <div className="glass-card mx-auto w-full max-w-sm rounded-2xl p-6 text-white">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold-400">
            Clinic hours
          </p>
          <ul className="mt-4 space-y-3 text-sm">
            {shop.hours.map(([day, time]) => (
              <li
                key={day}
                className="flex justify-between gap-4 border-b border-white/10 pb-3 last:border-0 last:pb-0"
              >
                <span className="text-stone-200">{day}</span>
                <span className="font-semibold">{time}</span>
              </li>
            ))}
          </ul>
          <p className="mt-5 text-xs text-stone-300">{shop.address}</p>
        </div>
      ),
    },
    {
      key: "order",
      label: "How to order",
      bg: "bg-linear-to-br from-indigo-900 via-indigo-800 to-teal-700",
      body: (
        <>
          <Eyebrow>Easy ordering</Eyebrow>
          <Headline>Order in three simple steps</Headline>
          <Gold />
          <p className="mt-5 max-w-md text-base text-emerald-50/90 sm:text-lg">
            No payment on the website. We confirm availability, price and
            delivery with you on WhatsApp.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Primary href="/products">Start shopping</Primary>
          </div>
        </>
      ),
      art: (
        <ol className="mx-auto w-full max-w-sm space-y-3">
          {[
            "Browse and add to your cart",
            "Send your cart on WhatsApp",
            "We confirm price and delivery",
          ].map((t, i) => (
            <li
              key={t}
              className="glass-card flex items-center gap-4 rounded-2xl p-4 text-white"
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white font-display text-lg font-semibold text-brand-800">
                {i + 1}
              </span>
              <span className="text-sm font-medium">{t}</span>
            </li>
          ))}
        </ol>
      ),
    },
    {
      key: "brands",
      label: "Our brands",
      bg: "bg-linear-to-br from-brand-800 via-brand-900 to-stone-900",
      body: (
        <>
          <Eyebrow>Our brands</Eyebrow>
          <Headline>The brands we stock</Headline>
          <Gold />
          <div className="mt-6 flex max-w-md flex-wrap gap-2">
            {brands.slice(0, 8).map((b) => (
              <Link
                key={b}
                href={`/products?brand=${encodeURIComponent(b)}`}
                className="rounded-full border border-white/30 px-4 py-1.5 text-sm font-medium text-white hover:bg-white/10"
              >
                {b}
              </Link>
            ))}
          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            <Primary href="#brands">Shop by brand</Primary>
          </div>
        </>
      ),
      art: <BottleTrio />,
    },
  ];

  const count = slides.length;
  const go = useCallback(
    (i: number) => {
      setIndex(((i % count) + count) % count);
      setTick((t) => t + 1);
    },
    [count],
  );

  useEffect(() => {
    queueMicrotask(() => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches)
        setPaused(true);
    });
  }, []);

  const running = !paused && !hover;

  useEffect(() => {
    if (!running) return;
    const t = setTimeout(() => go(index + 1), INTERVAL);
    return () => clearTimeout(t);
  }, [running, index, tick, go]);

  const ctl =
    "absolute z-20 flex size-11 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur hover:bg-white/25";

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured highlights"
      className="relative h-120 overflow-hidden rounded-3xl lg:h-130"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => {
        setHover(false);
        setTick((t) => t + 1);
      }}
      onTouchStart={(e) => {
        touchX.current = e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        touchX.current = null;
        if (Math.abs(dx) > 50) go(index + (dx < 0 ? 1 : -1));
      }}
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
                <div className="absolute inset-0 bg-linear-to-r from-brand-900/95 via-brand-900/75 to-brand-900/25 max-lg:to-brand-900/70" />
              </>
            )}
            <div className="pointer-events-none absolute -right-28 -top-28 size-112 rounded-full border border-white/10" />
            <div className="pointer-events-none absolute -right-10 -top-10 size-72 rounded-full border border-white/10" />
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.07)_1px,transparent_1px)] [background-size:24px_24px]" />

            <div className="relative mx-auto grid h-full max-w-7xl items-center gap-6 px-6 py-10 sm:px-14 lg:grid-cols-[1.1fr_0.9fr] lg:px-20">
              <div
                className={`transition-all delay-200 duration-700 ${active ? "translate-y-0 opacity-100" : "translate-y-5 opacity-0"}`}
              >
                {s.body}
              </div>
              {s.art && (
                <div className="hidden items-center lg:flex">{s.art}</div>
              )}
            </div>
          </div>
        );
      })}

      <button
        type="button"
        aria-label="Previous slide"
        onClick={() => go(index - 1)}
        className={`${ctl} left-3 top-1/2 hidden -translate-y-1/2 sm:flex`}
      >
        <Chevron dir="left" />
      </button>
      <button
        type="button"
        aria-label="Next slide"
        onClick={() => go(index + 1)}
        className={`${ctl} right-3 top-1/2 hidden -translate-y-1/2 sm:flex`}
      >
        <Chevron dir="right" />
      </button>

      <div className="absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 gap-2">
        {slides.map((s, i) => (
          <button
            key={s.key}
            type="button"
            onClick={() => go(i)}
            aria-label={`Show slide ${i + 1}: ${s.label}`}
            className="flex h-6 items-center"
          >
            <span className="block h-1 w-8 overflow-hidden rounded-full bg-white/30 sm:w-12">
              {i === index && (
                <span
                  key={tick}
                  className={`block h-full bg-white ${paused ? "" : "hero-progress"}`}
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
        aria-label={paused ? "Play slideshow" : "Pause slideshow"}
        onClick={() => {
          setPaused((p) => !p);
          setTick((t) => t + 1);
        }}
        className={`${ctl} bottom-3 right-3 size-9`}
      >
        <svg
          viewBox="0 0 24 24"
          className="size-4"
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
