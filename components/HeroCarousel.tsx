"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { shop } from "../lib/shop";
import { shopMr } from "../lib/shopMr";
import { Illustration, looks } from "./ProductThumb";
import { useAutoAdvance } from "./useAutoAdvance";
import { pick, useLang } from "./useLang";
import T from "./T";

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
    <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-gold-400">
      {children}
    </p>
  );
}
function Headline({ children }: { children: ReactNode }) {
  return (
    <h2 className="mt-2 font-display text-2xl font-semibold leading-[1.1] text-white sm:text-3xl lg:text-4xl">
      {children}
    </h2>
  );
}
function Gold() {
  return <span className="mt-3 block h-1 w-12 rounded-full bg-gold-500" />;
}
function Primary({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="btn-shine rounded-full bg-gold-400 px-5 py-2 text-sm font-semibold text-stone-900 shadow-lg hover:bg-gold-500"
    >
      {children}
    </Link>
  );
}
function Ghost({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="rounded-full border border-white/40 px-5 py-2 text-sm font-semibold text-white hover:bg-white/10"
    >
      {children}
    </Link>
  );
}

export function BottleTrio() {
  const b = shop.brands;
  return (
    <div className="relative mx-auto h-52 w-full max-w-sm">
      <div className="absolute left-0 top-[22%] w-[46%] -rotate-6 drop-shadow-2xl">
        <Illustration
          look={looks["Mother Tinctures"]}
          name="Calendula"
          brand={b[1] ?? b[0]}
          potency="Q"
          backdrop={false}
          className="h-auto w-full"
        />
      </div>
      <div className="absolute left-[24%] top-0 z-10 w-[54%] drop-shadow-2xl">
        <Illustration
          look={looks.Dilutions}
          name="Arnica Montana"
          brand={b[0]}
          potency="30C"
          backdrop={false}
          className="h-auto w-full"
        />
      </div>
      <div className="absolute right-0 top-[24%] w-[46%] rotate-6 drop-shadow-2xl">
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
}: {
  maxOff: number;
  brands: string[];
}) {
  const lang = useLang();

  const slides: Slide[] = [
    {
      key: "store",
      label: "Our pharmacy",
      bg: "bg-linear-to-br from-brand-900 via-brand-800 to-accent-700",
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
          <Gold />
          <p className="mt-3 max-w-md text-sm text-emerald-50/90 sm:text-base">
            <T en={shop.tagline} mr={shopMr.tagline} />
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Primary href="/products">
              <T en="Browse medicines" mr="औषधे पाहा" />
            </Primary>
            <Ghost href="/contact">
              <T en="Contact us" mr="संपर्क करा" />
            </Ghost>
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
                <Eyebrow>
                  <T en="Limited-time offers" mr="मर्यादित काळासाठी ऑफर्स" />
                </Eyebrow>
                <p className="mt-2 text-xs font-semibold uppercase tracking-[0.3em] text-white/90">
                  <T en="Up to" mr="जास्तीत जास्त" />
                </p>
                <p className="font-display text-[3.5rem] font-semibold leading-none text-white sm:text-[5rem]">
                  {maxOff}
                  <span className="text-gold-400">%</span>
                </p>
                <p className="text-base text-white sm:text-lg">
                  <T en="off on selected medicines" mr="सूट निवडक औषधांवर" />
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Primary href="#offers">
                    <T en="See today’s offers" mr="आजच्या ऑफर्स पाहा" />
                  </Primary>
                </div>
              </>
            ),
            art: <BottleTrio />,
          } satisfies Slide,
        ]
      : []),
    {
      key: "wholesale",
      label: "Wholesale supply",
      bg: "bg-linear-to-br from-stone-900 via-stone-800 to-brand-900",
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
          <Gold />
          <p className="mt-3 max-w-md text-sm text-stone-200 sm:text-base">
            <T
              en="Trusted homeopathic brands in regular stock with quick WhatsApp ordering."
              mr="नावाजलेल्या होमिओपॅथिक कंपन्यांचा नियमित साठा आणि WhatsApp वर झटपट ऑर्डर."
            />
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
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
          <div className="glass-card mx-auto w-full max-w-xs rounded-2xl p-5 text-white">
            <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-gold-400">
              <T en="Shop hours" mr="दुकानाच्या वेळा" />
            </p>
            <ul className="mt-3 space-y-2 text-sm">
              {shop.hours.map(([day, time], i) => (
                <li
                  key={day}
                  className="flex justify-between gap-4 border-b border-white/10 pb-2 last:border-0 last:pb-0"
                >
                  <span className="text-stone-200">
                    <T en={day} mr={shopMr.hours[i]?.[0]} />
                  </span>
                  <span className="font-semibold">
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
      bg: "bg-linear-to-br from-indigo-900 via-indigo-800 to-teal-700",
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
          <Gold />
          <p className="mt-3 max-w-md text-sm text-indigo-50/90 sm:text-base">
            <T
              en="No payment on the website. We confirm everything with you on WhatsApp."
              mr="वेबसाईटवर पैसे भरायचे नाहीत. सर्व काही आम्ही तुमच्याशी WhatsApp वर निश्चित करतो."
            />
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Primary href="/products">
              <T en="Start shopping" mr="खरेदी सुरू करा" />
            </Primary>
          </div>
        </>
      ),
      art: (
        <ol className="mx-auto w-full max-w-xs space-y-2">
          {orderSteps.map((s, i) => (
            <li
              key={s.en}
              className="glass-card flex items-center gap-3 rounded-xl p-3 text-white"
            >
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-gold-400 font-display text-base font-semibold text-stone-900">
                {i + 1}
              </span>
              <span className="text-sm font-medium">
                <T en={s.en} mr={s.mr} />
              </span>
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
          <Eyebrow>
            <T en="Our brands" mr="आमच्याकडील कंपन्या" />
          </Eyebrow>
          <Headline>
            <T en="The brands we stock" mr="आमच्याकडे मिळणाऱ्या कंपन्या" />
          </Headline>
          <Gold />
          <div className="mt-3 flex max-w-md flex-wrap gap-2">
            {brands.slice(0, 8).map((b) => (
              <Link
                key={b}
                href={`/products?brand=${encodeURIComponent(b)}`}
                className="rounded-full border border-white/30 px-3 py-1 text-sm font-medium text-white hover:bg-white/10"
              >
                {b}
              </Link>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Primary href="#brands">
              <T en="Shop by brand" mr="कंपनीनुसार पाहा" />
            </Primary>
          </div>
        </>
      ),
      art: <BottleTrio />,
    },
  ];

  const { index, go, paused, togglePause, running, tick, rootRef, rootProps } =
    useAutoAdvance(slides.length, INTERVAL);

  const ctl =
    "absolute z-20 flex items-center justify-center rounded-full bg-white/15 text-white backdrop-blur hover:bg-white/25";

  return (
    <section
      ref={rootRef}
      {...rootProps}
      aria-roledescription="carousel"
      aria-label="Featured highlights"
      className="relative h-72 overflow-hidden rounded-2xl sm:h-80"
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
            <div className="pointer-events-none absolute -right-20 -top-20 size-72 rounded-full border border-white/10" />
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.07)_1px,transparent_1px)] [background-size:24px_24px]" />

            <div className="relative mx-auto grid h-full max-w-360 items-center gap-6 px-6 py-6 sm:px-12 lg:grid-cols-[1.2fr_0.8fr] lg:px-16">
              <div
                className={`transition-all delay-200 duration-700 ${active ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"}`}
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

      <div className="absolute bottom-2 left-1/2 z-20 flex -translate-x-1/2 gap-2">
        {slides.map((s, i) => (
          <button
            key={s.key}
            type="button"
            onClick={() => go(i)}
            aria-label={`${pick(lang, "Show slide", "स्लाइड दाखवा")} ${i + 1}`}
            className="flex h-5 items-center"
          >
            <span className="block h-1 w-8 overflow-hidden rounded-full bg-white/30 sm:w-10">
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
        aria-label={
          paused
            ? pick(lang, "Play slideshow", "सुरू करा")
            : pick(lang, "Pause slideshow", "थांबवा")
        }
        onClick={togglePause}
        className={`${ctl} bottom-2 right-3 size-7`}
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
