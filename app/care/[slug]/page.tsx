import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Reveal from "../../../components/Reveal";
import { accents, careAreas, careSteps } from "../../../lib/care";
import { shop } from "../../../lib/shop";

export function generateStaticParams() {
  return careAreas.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const area = careAreas.find((a) => a.slug === slug);
  return {
    title: area ? area.title : "Areas of care",
    description: area?.short,
  };
}

function Tick() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="mt-0.5 size-5 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

export default async function CarePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const area = careAreas.find((a) => a.slug === slug);
  if (!area) notFound();

  const a = accents[area.accent];
  const others = careAreas.filter((x) => x.slug !== area.slug);
  const index = careAreas.findIndex((x) => x.slug === area.slug);

  return (
    <main className="mx-auto flex w-full max-w-360 flex-col gap-10 px-4 py-6 sm:px-6">
      <nav aria-label="Breadcrumb" className="text-xs text-stone-500">
        <Link href="/" className="hover:underline">
          Home
        </Link>{" "}
        / <span>Areas of care</span> /{" "}
        <span className="text-stone-700">{area.title}</span>
      </nav>

      <section
        className={`relative overflow-hidden rounded-3xl bg-linear-to-br ${a.card} text-white`}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-4 -top-10 select-none font-display text-[16rem] leading-none text-white/10"
        >
          {String(index + 1).padStart(2, "0")}
        </span>
        <div className="pointer-events-none absolute -bottom-20 -left-20 size-72 rounded-full bg-white/10 blur-3xl" />
        <div className="relative grid items-center gap-8 px-6 py-10 sm:px-12 sm:py-14 lg:grid-cols-[1.2fr_0.8fr]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold-400">
              Areas of care
            </p>
            <h1 className="mt-3 font-display text-4xl font-semibold leading-tight sm:text-5xl">
              {area.title}
            </h1>
            <p className="mt-4 max-w-xl text-base text-white/90 sm:text-lg">
              {area.short}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/contact"
                className="btn-shine rounded-full bg-gold-400 px-6 py-3 text-sm font-semibold text-stone-900 hover:bg-gold-500"
              >
                Book a consultation
              </Link>
              <a
                href={`tel:${shop.phoneTel}`}
                className="rounded-full border border-white/40 px-6 py-3 text-sm font-semibold hover:bg-white/10"
              >
                Call {shop.phoneDisplay}
              </a>
            </div>
          </div>
          <div className="hidden lg:block">
            {area.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={area.image}
                alt={area.title}
                className="aspect-4/3 w-full rounded-2xl border border-white/20 object-cover shadow-2xl"
              />
            ) : (
              <svg
                viewBox="0 0 200 150"
                className="mx-auto w-full max-w-sm text-white/25"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.2"
                aria-hidden="true"
              >
                <circle cx="100" cy="75" r="62" />
                <circle cx="100" cy="75" r="42" />
                <circle cx="100" cy="75" r="22" />
                <path d="M62 112c0-30 18-52 56-52 0 38-22 56-52 56" />
                <path d="M62 112c10-18 22-30 38-38" />
              </svg>
            )}
          </div>
        </div>
      </section>

      <Reveal>
        <section className="mx-auto max-w-3xl text-center">
          <p className="font-display text-2xl leading-snug text-stone-800 sm:text-3xl">
            {area.intro}
          </p>
        </section>
      </Reveal>

      <section>
        <h2 className="font-display text-2xl font-semibold text-stone-900 sm:text-3xl">
          How we care for you
        </h2>
        <div className="mt-6 grid gap-5 md:grid-cols-3">
          {careSteps.map((s, i) => (
            <Reveal key={s.title} delay={i * 100}>
              <div className="h-full rounded-2xl border border-stone-200 bg-white p-6">
                <span
                  className={`flex size-10 items-center justify-center rounded-full ${a.soft} font-display text-lg font-semibold ${a.text}`}
                >
                  {i + 1}
                </span>
                <h3 className="mt-4 font-semibold text-stone-900">{s.title}</h3>
                <p className="mt-1 text-sm text-stone-600">{s.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <Reveal>
        <section className={`rounded-3xl ${a.soft} p-6 sm:p-10`}>
          <h2 className="font-display text-2xl font-semibold text-stone-900 sm:text-3xl">
            What we talk about in your consultation
          </h2>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2">
            {area.discuss.map((d) => (
              <li key={d} className={`flex gap-3 text-stone-800 ${a.text}`}>
                <Tick />
                <span className="text-stone-800">{d}</span>
              </li>
            ))}
          </ul>
        </section>
      </Reveal>

      {area.gallery && area.gallery.length > 0 && (
        <section>
          <h2 className="font-display text-2xl font-semibold text-stone-900 sm:text-3xl">
            Inside the clinic
          </h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {area.gallery.map((src) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={src}
                src={src}
                alt=""
                className="aspect-4/3 w-full rounded-2xl object-cover"
                loading="lazy"
              />
            ))}
          </div>
        </section>
      )}

      <section className="flex flex-col items-start justify-between gap-4 rounded-3xl bg-linear-to-br from-brand-900 to-brand-800 p-6 text-white sm:flex-row sm:items-center sm:p-10">
        <div>
          <h2 className="font-display text-2xl font-semibold sm:text-3xl">
            Talk to our doctor
          </h2>
          <p className="mt-2 text-sm text-emerald-100">{shop.doctor}</p>
          <p className="text-sm text-emerald-100">
            {shop.hours[0]?.join(": ")}
          </p>
        </div>
        <Link
          href="/contact"
          className="btn-shine rounded-full bg-gold-400 px-7 py-3 text-sm font-semibold text-stone-900 hover:bg-gold-500"
        >
          Contact the clinic
        </Link>
      </section>

      <section>
        <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-stone-500">
          Other areas of care
        </h2>
        <div className="mt-4 flex flex-wrap gap-3">
          {others.map((o) => (
            <Link
              key={o.slug}
              href={`/care/${o.slug}`}
              className="rounded-full border border-stone-300 bg-white px-5 py-2 text-sm font-medium text-stone-700 hover:border-brand-600 hover:text-brand-700"
            >
              {o.title}
            </Link>
          ))}
        </div>
        <p className="mt-6 text-xs text-stone-500">
          Information on this page is for general awareness and is not a
          substitute for medical advice. Please consult a registered
          practitioner.
        </p>
      </section>
    </main>
  );
}
