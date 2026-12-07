import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Reveal from "../../../components/Reveal";
import T from "../../../components/T";
import { careAreas, careSteps } from "../../../lib/care";
import { careMr, careStepsMr } from "../../../lib/careMr";
import { accents } from "../../../lib/careTheme";
import { shop } from "../../../lib/shop";
import { shopMr } from "../../../lib/shopMr";

export const instant = false;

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
  const mr = careMr[area.slug];
  const others = careAreas.filter((x) => x.slug !== area.slug);
  const hours0 = shop.hours[0];
  const hours0Mr = shopMr.hours[0];

  return (
    <main className="mx-auto flex w-full max-w-360 flex-col gap-8 px-4 py-6 sm:px-6">
      <nav aria-label="Breadcrumb" className="text-xs text-stone-500">
        <Link href="/" className="link-u">
          <T en="Home" mr="मुख्यपृष्ठ" />
        </Link>{" "}
        / <T en="Areas of care" mr="आरोग्य सेवा क्षेत्रे" /> /{" "}
        <span className="text-stone-700">
          <T en={area.title} mr={mr?.title} />
        </span>
      </nav>

      <section className="relative isolate overflow-hidden rounded-2xl bg-stone-900 text-white shadow-lg">
        {area.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={area.image}
            alt=""
            className="kenburns absolute inset-0 -z-10 size-full object-cover"
          />
        ) : (
          <div className={`absolute inset-0 -z-10 bg-linear-to-br ${a.card}`} />
        )}
        <div className="absolute inset-0 -z-10 bg-linear-to-r from-black/85 via-black/60 to-black/20" />
        <div
          className="pointer-events-none absolute -left-24 -top-24 -z-10 size-72 rounded-full opacity-50 blur-3xl"
          style={{ background: a.glow }}
        />

        <div className="relative px-5 py-5 sm:px-8 sm:py-6">
          <div className="max-w-2xl">
            <span
              className={`inline-block rounded-full px-3 py-0.5 text-[10px] font-semibold uppercase tracking-[0.2em] ring-1 ${a.chip}`}
            >
              <T en="Areas of care" mr="आरोग्य सेवा क्षेत्रे" />
            </span>
            <h1 className="mt-2 font-display text-2xl font-semibold leading-tight sm:text-3xl">
              <T en={area.title} mr={mr?.title} />
            </h1>
            <p className="mt-1.5 max-w-xl text-sm text-white/85">
              <T en={area.short} mr={mr?.short} />
            </p>

            <div className="mt-3 flex flex-wrap gap-2">
              <Link
                href="/contact"
                className="btn-shine rounded-full bg-gold-400 px-5 py-2 text-sm font-semibold text-stone-900 hover:bg-gold-500"
              >
                <T en="Book a consultation" mr="सल्ल्यासाठी वेळ घ्या" />
              </Link>
              <a
                href={`tel:${shop.phoneTel}`}
                className="rounded-full border border-white/40 px-5 py-2 text-sm font-semibold hover:bg-white/10"
              >
                <T en="Call" mr="फोन करा" /> {shop.phoneDisplay}
              </a>
            </div>
          </div>
        </div>
      </section>

      <Reveal>
        <section className="mx-auto max-w-3xl py-2 text-center">
          <span
            className={`mx-auto mb-5 block h-1 w-12 rounded-full ${a.bar}`}
          />
          <p className="font-display text-xl leading-relaxed text-stone-800 sm:text-2xl">
            <T en={area.intro} mr={mr?.intro} />
          </p>
        </section>
      </Reveal>

      <section>
        <h2 className="font-display text-2xl font-semibold text-stone-900 sm:text-3xl">
          <T en="How we care for you" mr="आम्ही तुमची काळजी कशी घेतो" />
        </h2>
        <div className="mt-6 grid gap-5 md:grid-cols-3">
          {careSteps.map((s, i) => (
            <Reveal key={s.title} delay={i * 100}>
              <div className="h-full rounded-2xl border border-stone-200 bg-white p-6 transition hover:-translate-y-1 hover:shadow-lg">
                <span
                  className={`flex size-10 items-center justify-center rounded-full ${a.soft} font-display text-lg font-semibold ${a.text}`}
                >
                  {i + 1}
                </span>
                <h3 className="mt-4 font-semibold text-stone-900">
                  <T en={s.title} mr={careStepsMr[i]?.title} />
                </h3>
                <p className="mt-1 text-sm text-stone-600">
                  <T en={s.text} mr={careStepsMr[i]?.text} />
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <Reveal>
        <section className={`rounded-3xl ${a.soft} p-6 sm:p-10`}>
          <h2 className="font-display text-2xl font-semibold text-stone-900 sm:text-3xl">
            <T
              en="What we talk about in your consultation"
              mr="सल्ल्यामध्ये आम्ही काय बोलतो"
            />
          </h2>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2">
            {area.discuss.map((d, i) => (
              <li key={d} className={`flex gap-3 ${a.text}`}>
                <Tick />
                <span className="text-stone-800">
                  <T en={d} mr={mr?.discuss[i]} />
                </span>
              </li>
            ))}
          </ul>
        </section>
      </Reveal>

      {area.gallery && area.gallery.length > 0 && (
        <section>
          <h2 className="font-display text-2xl font-semibold text-stone-900 sm:text-3xl">
            <T en="Inside the clinic" mr="क्लिनिकच्या आत" />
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
            <T en="Talk to our doctor" mr="आमच्या डॉक्टरांशी बोला" />
          </h2>
          <p className="mt-2 text-sm text-emerald-100">
            <T en={shop.doctor} mr={shopMr.doctor} />
          </p>
          {hours0 && (
            <p className="text-sm text-emerald-100">
              <T
                en={`${hours0[0]}: ${hours0[1]}`}
                mr={hours0Mr ? `${hours0Mr[0]}: ${hours0Mr[1]}` : undefined}
              />
            </p>
          )}
        </div>
        <Link
          href="/contact"
          className="btn-shine rounded-full bg-gold-400 px-7 py-3 text-sm font-semibold text-stone-900 hover:bg-gold-500"
        >
          <T en="Contact the clinic" mr="क्लिनिकशी संपर्क करा" />
        </Link>
      </section>

      <section>
        <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-stone-500">
          <T en="Other areas of care" mr="इतर आरोग्य सेवा क्षेत्रे" />
        </h2>
        <div className="mt-4 flex flex-wrap gap-3">
          {others.map((o) => (
            <Link
              key={o.slug}
              href={`/care/${o.slug}`}
              className="rounded-full border border-stone-300 bg-white px-5 py-2 text-sm font-medium text-stone-700 hover:border-brand-600 hover:text-brand-700"
            >
              <T en={o.title} mr={careMr[o.slug]?.title} />
            </Link>
          ))}
        </div>
        <p className="mt-6 text-xs text-stone-500">
          <T
            en="Information on this page is for general awareness and is not a substitute for medical advice. Please consult a registered practitioner."
            mr="या पानावरील माहिती सर्वसाधारण जागरूकतेसाठी आहे; ती वैद्यकीय सल्ल्याला पर्याय नाही. कृपया नोंदणीकृत डॉक्टरांचा सल्ला घ्या."
          />
        </p>
      </section>
    </main>
  );
}
