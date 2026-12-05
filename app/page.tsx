import Link from "next/link";
import { supabase } from "../lib/supabase";
import { shop } from "../lib/shop";
import { isSaleActive } from "../lib/pricing";
import { accents, careAreas } from "../lib/care";
import ProductCard, { type ProductCardData } from "../components/ProductCard";
import HeroCarousel from "../components/HeroCarousel";
import ScrollRow from "../components/ScrollRow";
import SectionHeading from "../components/SectionHeading";
import Reveal from "../components/Reveal";
import Countdown from "../components/Countdown";
import {
  ChatIcon,
  LeafIcon,
  PackageIcon,
  ShieldIcon,
} from "../components/Icons";

export const instant = false;

const cols =
  "id, name, brand, category, pack_size, potency, regular_price, sale_price, sale_ends_at, in_stock, image_url";

// Shows six cards across on wide screens, and scrolls for more
const rowItem = "w-40 shrink-0 snap-start sm:w-44 lg:w-[calc((100%-5rem)/6)]";

export default async function HomePage() {
  const [saleRes, newRes, brandRes, settingsRes] = await Promise.all([
    supabase
      .from("products")
      .select(cols)
      .not("sale_price", "is", null)
      .eq("in_stock", true)
      .order("sale_ends_at", { ascending: true })
      .limit(40),
    supabase
      .from("products")
      .select(cols)
      .eq("in_stock", true)
      .order("created_at", { ascending: false })
      .limit(12),
    supabase.from("product_brands").select("brand").order("brand"),
    supabase
      .from("settings")
      .select("show_prices, sale_banner, sale_banner_on")
      .eq("id", 1)
      .single(),
  ]);

  if (saleRes.error)
    throw new Error(`Unable to load sale products: ${saleRes.error.message}`);
  if (newRes.error)
    throw new Error(`Unable to load new products: ${newRes.error.message}`);
  if (brandRes.error)
    throw new Error(`Unable to load brands: ${brandRes.error.message}`);
  if (settingsRes.error)
    throw new Error(`Unable to load settings: ${settingsRes.error.message}`);

  const settings = settingsRes.data;
  const showPrices = settings.show_prices as boolean;
  const brands = (brandRes.data ?? [])
    .map((r) => r.brand as string)
    .slice(0, 12);
  const newProducts = (newRes.data ?? []) as ProductCardData[];
  const saleProducts = ((saleRes.data ?? []) as ProductCardData[])
    .filter((p) => isSaleActive(p.sale_price, p.sale_ends_at))
    .slice(0, 12);

  const maxOff = saleProducts.reduce(
    (max, p) =>
      Math.max(
        max,
        Math.round((1 - Number(p.sale_price) / Number(p.regular_price)) * 100),
      ),
    0,
  );
  const soonest = saleProducts.reduce<string | null>((min, p) => {
    if (!p.sale_ends_at) return min;
    return !min || new Date(p.sale_ends_at) < new Date(min)
      ? p.sale_ends_at
      : min;
  }, null);

  const showSale = showPrices && saleProducts.length > 0;
  const brandList = brands.length ? brands : shop.brands;

  const trust = [
    {
      icon: <PackageIcon />,
      tint: "bg-amber-100 text-amber-700",
      title: "Wholesale and retail",
      text: "Supplies for doctors, medical retailers and families.",
    },
    {
      icon: <ChatIcon />,
      tint: "bg-brand-100 text-brand-700",
      title: "Order on WhatsApp",
      text: "Send your cart in one tap and confirm in chat.",
    },
    {
      icon: <LeafIcon />,
      tint: "bg-indigo-100 text-indigo-700",
      title: "Brands we stock",
      text: `${brandList.slice(0, 5).join(", ")}.`,
    },
    {
      icon: <ShieldIcon />,
      tint: "bg-rose-100 text-rose-700",
      title: "Clinic on site",
      text: "Consult our doctor at the same address.",
    },
  ];

  return (
    <main className="mx-auto flex w-full max-w-360 flex-col gap-12 px-4 py-6 sm:px-6">
      <h1 className="sr-only">{shop.name}</h1>

      {settings.sale_banner_on && settings.sale_banner?.trim() && (
        <div className="rounded-xl bg-amber-100 px-4 py-3 text-center text-sm font-medium text-amber-900">
          {settings.sale_banner}
        </div>
      )}

      <HeroCarousel maxOff={showSale ? maxOff : 0} brands={brandList} />

      <section className="grid gap-5 rounded-2xl border border-stone-200 bg-white p-5 sm:grid-cols-2 lg:grid-cols-4">
        {trust.map((t) => (
          <div key={t.title} className="flex gap-3">
            <div
              className={`flex size-11 shrink-0 items-center justify-center rounded-full ${t.tint}`}
            >
              {t.icon}
            </div>
            <div>
              <p className="text-sm font-semibold text-stone-900">{t.title}</p>
              <p className="mt-0.5 text-xs text-stone-600">{t.text}</p>
            </div>
          </div>
        ))}
      </section>

      {showSale && (
        <section
          id="offers"
          className="scroll-mt-40 rounded-3xl border border-cream-200 bg-cream-100 p-5 sm:p-7"
        >
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="relative flex size-2.5">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-coral-500 opacity-75" />
                  <span className="relative inline-flex size-2.5 rounded-full bg-coral-600" />
                </span>
                <span className="text-xs font-semibold uppercase tracking-[0.2em] text-coral-600">
                  Limited-time offers
                </span>
              </div>
              <h2 className="mt-1 font-display text-2xl font-semibold text-stone-900 sm:text-3xl">
                Today’s special offers
              </h2>
              <p className="mt-1 text-sm text-stone-600">
                Prices return to normal when an offer ends.
              </p>
            </div>
            <div className="flex flex-col items-start gap-2 sm:items-end">
              {soonest && <Countdown endsAt={soonest} />}
              <Link
                href="/products?view=sale"
                className="text-sm font-semibold text-brand-700 hover:underline"
              >
                See all offers →
              </Link>
            </div>
          </div>
          <div className="mt-6">
            <ScrollRow label="offers">
              {saleProducts.map((p) => (
                <li key={p.id} className={rowItem}>
                  <ProductCard product={p} showPrices={showPrices} />
                </li>
              ))}
            </ScrollRow>
          </div>
        </section>
      )}

      <section id="brands" className="scroll-mt-40">
        <SectionHeading
          eyebrow="Our brands"
          title="Shop by brand"
          subtitle="Tap a brand to see all of its medicines."
        />
        <div className="mt-6">
          <ScrollRow label="brands">
            {brandList.map((b) => (
              <li key={b} className="shrink-0 snap-start">
                <Link
                  href={`/products?brand=${encodeURIComponent(b)}`}
                  className="group flex w-40 flex-col items-center gap-2 rounded-2xl border border-stone-200 bg-white p-4 text-center transition hover:-translate-y-1 hover:border-brand-600 hover:shadow-lg"
                >
                  <span className="flex size-12 items-center justify-center rounded-full bg-linear-to-br from-brand-700 to-accent-700 font-display text-lg font-semibold text-white transition group-hover:scale-110">
                    {b.slice(0, 2).toUpperCase()}
                  </span>
                  <span className="text-sm font-semibold text-stone-900">
                    {b}
                  </span>
                  <span className="text-xs text-brand-700">View medicines</span>
                </Link>
              </li>
            ))}
          </ScrollRow>
        </div>
      </section>

      <section>
        <SectionHeading
          eyebrow="Just added"
          eyebrowClass="text-indigo-600"
          title="Recently added medicines"
          subtitle="The latest additions to our range."
          href="/products?view=new"
          linkLabel="See all new arrivals"
        />
        <div className="mt-6">
          <ScrollRow label="new medicines">
            {newProducts.map((p) => (
              <li key={p.id} className={rowItem}>
                <ProductCard product={p} showPrices={showPrices} />
              </li>
            ))}
          </ScrollRow>
        </div>
      </section>

      <section>
        <SectionHeading
          eyebrow="Consultation"
          title="Areas of care"
          subtitle="Tap an area to see how we approach it."
        />
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {careAreas.map((c, i) => {
            const a = accents[c.accent];
            return (
              <Reveal key={c.slug} delay={i * 70} className="h-full">
                <Link
                  href={`/care/${c.slug}`}
                  className={`group relative block h-full overflow-hidden rounded-2xl bg-linear-to-br ${a.card} p-6 text-white transition duration-300 hover:-translate-y-1 hover:shadow-2xl`}
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-2 -top-4 select-none font-display text-[7rem] leading-none text-white/10 transition duration-500 group-hover:scale-110 group-hover:text-white/20"
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div className="pointer-events-none absolute -bottom-10 -left-10 size-40 rounded-full bg-white/10 blur-2xl" />
                  <div className="relative flex h-full min-h-44 flex-col">
                    <h3 className="font-display text-2xl font-semibold">
                      {c.title}
                    </h3>
                    <p className="mt-2 max-w-xs text-sm text-white/85">
                      {c.short}
                    </p>
                    <span className="mt-auto flex items-center gap-2 pt-6 text-sm font-semibold text-gold-400">
                      Explore
                      <span className="transition-transform duration-300 group-hover:translate-x-1.5">
                        →
                      </span>
                    </span>
                  </div>
                </Link>
              </Reveal>
            );
          })}
        </div>
      </section>
    </main>
  );
}
