import Link from "next/link";
import { supabase } from "../lib/supabase";
import { shop } from "../lib/shop";
import { isSaleActive } from "../lib/pricing";
import ProductCard, { type ProductCardData } from "../components/ProductCard";
import HeroCarousel from "../components/HeroCarousel";
import ScrollRow from "../components/ScrollRow";
import SectionHeading from "../components/SectionHeading";
import Reveal from "../components/Reveal";
import {
  ChatIcon,
  LeafIcon,
  PackageIcon,
  ShieldIcon,
} from "../components/Icons";

export const instant = false;

const cols =
  "id, name, brand, category, pack_size, potency, regular_price, sale_price, sale_ends_at, in_stock, image_url";

// The doctor must approve this wording. Never name diseases from the 1954 Act's schedule
// (cancer, diabetes, cataract, heart disease and so on) and never write "cure" or "guaranteed".
const areas = [
  {
    title: "Skin & Hair",
    text: "Consultation and homeopathic medicines for everyday skin and hair concerns.",
  },
  {
    title: "Digestive Health",
    text: "Support for common digestive complaints, chosen after consultation.",
  },
  {
    title: "Women’s Health",
    text: "Individual consultation for women at every stage of life.",
  },
  {
    title: "Children’s Health",
    text: "Gentle homeopathic care for children, with the doctor’s guidance.",
  },
  {
    title: "Cough, Cold & Allergy",
    text: "Medicines for seasonal complaints and common respiratory troubles.",
  },
  {
    title: "Joint & Muscle Comfort",
    text: "Homeopathic options for everyday aches, strains and stiffness.",
  },
];

export default async function HomePage() {
  const [saleRes, newRes, brandRes, settingsRes] = await Promise.all([
    supabase
      .from("products")
      .select(cols)
      .not("sale_price", "is", null)
      .eq("in_stock", true)
      .order("sale_ends_at", { ascending: false })
      .limit(40),
    supabase
      .from("products")
      .select(cols)
      .eq("in_stock", true)
      .order("created_at", { ascending: false })
      .limit(10),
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
    .slice(0, 10);

  const maxOff = saleProducts.reduce(
    (max, p) =>
      Math.max(
        max,
        Math.round((1 - Number(p.sale_price) / Number(p.regular_price)) * 100),
      ),
    0,
  );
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
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-14 px-4 py-6 sm:px-6">
      <h1 className="sr-only">{shop.name}</h1>

      {settings.sale_banner_on && settings.sale_banner?.trim() && (
        <div className="rounded-xl bg-amber-100 px-4 py-3 text-center text-sm font-medium text-amber-900">
          {settings.sale_banner}
        </div>
      )}

      <HeroCarousel maxOff={showSale ? maxOff : 0} brands={brandList} />

      <section className="grid gap-6 rounded-2xl border border-stone-200 bg-white p-6 sm:grid-cols-2 lg:grid-cols-4">
        {trust.map((t) => (
          <div key={t.title} className="flex gap-3">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-full ${t.tint}">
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
          className="scroll-mt-40 rounded-3xl border border-cream-200 bg-cream-100 p-6 sm:p-8"
        >
          <SectionHeading
            eyebrow="Limited-time offers"
            eyebrowClass="text-coral-600"
            title="Today’s special offers"
            subtitle="Discounted medicines. Prices return to normal when an offer ends."
            href="/products?view=sale"
            linkLabel="See all offers"
          />
          <div className="mt-6">
            <ScrollRow label="offers">
              {saleProducts.map((p) => (
                <li key={p.id} className="w-52 shrink-0 snap-start sm:w-60">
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
                  className="flex w-44 flex-col items-center gap-3 rounded-2xl border border-stone-200 bg-white p-5 text-center hover:border-brand-600"
                >
                  <span className="flex size-14 items-center justify-center rounded-full bg-linear-to-br from-brand-700 to-accent-700 font-display text-xl font-semibold text-white">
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
          title="Recently added medicines"
          subtitle="The latest additions to our range."
          href="/products?view=new"
          linkLabel="See all new arrivals"
        />
        <div className="mt-6">
          <ScrollRow label="new medicines">
            {newProducts.map((p) => (
              <li key={p.id} className="w-52 shrink-0 snap-start sm:w-60">
                <ProductCard product={p} showPrices={showPrices} />
              </li>
            ))}
          </ScrollRow>
        </div>
      </section>

      <section className="grid overflow-hidden rounded-3xl bg-linear-to-br from-brand-900 to-brand-800 text-white md:grid-cols-2">
        <div className="p-8 sm:p-12">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold-400">
            Visit us
          </p>
          <h2 className="mt-3 font-display text-3xl font-semibold sm:text-4xl">
            Our clinic and pharmacy
          </h2>
          <p className="mt-4 text-emerald-50">{shop.doctor}</p>
          <p className="mt-2 text-sm text-emerald-100/90">{shop.address}</p>
          <Link
            href="/contact"
            className="mt-6 inline-block rounded-full bg-white px-6 py-3 text-sm font-semibold text-brand-900 hover:bg-brand-50"
          >
            Get directions and contact
          </Link>
        </div>
        <div className="bg-black/10 p-8 sm:p-12">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold-400">
            Clinic hours
          </p>
          <ul className="mt-4 space-y-3 text-sm">
            {shop.hours.map(([day, time]) => (
              <li
                key={day}
                className="flex justify-between gap-4 border-b border-white/10 pb-3 last:border-0"
              >
                <span className="text-emerald-100">{day}</span>
                <span className="font-semibold">{time}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section>
        <SectionHeading
          eyebrow="Consultation"
          title="Areas of care"
          subtitle="Homeopathic treatment is chosen individually after consultation with our doctor."
        />
        <div className="mt-8 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {areas.map((a, i) => (
            <Reveal key={a.title} delay={i * 70}>
              <div className="border-t border-stone-300 pt-5">
                <p className="font-display text-sm text-gold-600">
                  {String(i + 1).padStart(2, "0")}
                </p>
                <h3 className="mt-2 text-lg font-semibold text-stone-900">
                  {a.title}
                </h3>
                <p className="mt-1 text-sm text-stone-600">{a.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>
    </main>
  );
}
