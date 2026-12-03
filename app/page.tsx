import Link from "next/link";
import { supabase } from "../lib/supabase";
import { shop } from "../lib/shop";
import { isSaleActive } from "../lib/pricing";
import ProductCard, { type ProductCardData } from "../components/ProductCard";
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

const steps = [
  {
    title: "Browse and add",
    text: "Search our range by name, brand or category and add items to your cart.",
  },
  {
    title: "Send on WhatsApp",
    text: "Send your cart to us in one tap. No payment on the website.",
  },
  {
    title: "We confirm",
    text: "We confirm availability, price and delivery with you in the chat.",
  },
];

function ProductRow({
  id,
  title,
  href,
  products,
  showPrices,
}: {
  id?: string;
  title: string;
  href: string;
  products: ProductCardData[];
  showPrices: boolean;
}) {
  if (products.length === 0) return null;
  return (
    <section id={id} className="scroll-mt-40">
      <div className="flex items-end justify-between gap-4">
        <h2 className="text-xl font-semibold text-stone-900 sm:text-2xl">
          {title}
        </h2>
        <Link
          href={href}
          className="text-sm font-semibold text-brand-700 hover:underline"
        >
          View all
        </Link>
      </div>
      <ul className="mt-4 flex snap-x gap-3 overflow-x-auto pb-3">
        {products.map((p) => (
          <li key={p.id} className="w-44 shrink-0 snap-start sm:w-52">
            <ProductCard product={p} showPrices={showPrices} />
          </li>
        ))}
      </ul>
    </section>
  );
}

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
  const brandText = (brands.length ? brands : shop.brands)
    .slice(0, 5)
    .join(", ");

  const trust = [
    {
      icon: <PackageIcon />,
      title: "Wholesale and retail",
      text: "Supplies for doctors, medical retailers and families.",
    },
    {
      icon: <ChatIcon />,
      title: "Order on WhatsApp",
      text: "Send your cart in one tap and confirm details in chat.",
    },
    { icon: <LeafIcon />, title: "Trusted brands", text: `${brandText}.` },
    {
      icon: <ShieldIcon />,
      title: "Clinic on site",
      text: "Consult our doctor at the same address.",
    },
  ];

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-10 px-4 py-6 sm:px-6">
      {settings.sale_banner_on && settings.sale_banner?.trim() && (
        <div className="rounded-xl bg-amber-100 px-4 py-3 text-center font-medium text-amber-900">
          {settings.sale_banner}
        </div>
      )}

      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-brand-900 via-brand-800 to-accent-700 text-white">
        {shop.heroImage && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={shop.heroImage}
              alt={`${shop.name} storefront`}
              fetchPriority="high"
              className="absolute inset-0 h-full w-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-brand-900/70 md:bg-gradient-to-r md:from-brand-900/90 md:via-brand-900/70 md:to-brand-900/10" />
          </>
        )}
        <div className="relative max-w-2xl px-6 py-14 sm:px-12 sm:py-20">
          <p className="inline-block rounded-full bg-white/15 px-4 py-1 text-xs font-medium uppercase tracking-widest">
            {shop.name}
          </p>
          <h1 className="mt-4 text-3xl font-semibold leading-tight sm:text-5xl">
            {showSale && maxOff > 0
              ? `Up to ${maxOff}% off on selected medicines`
              : "Homeopathic medicines for every need"}
          </h1>
          <p className="mt-4 max-w-xl text-base text-emerald-50 sm:text-lg">
            {shop.tagline}
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              href={showSale ? "#on-sale" : "/products"}
              className="rounded-full bg-white px-7 py-3 text-sm font-semibold text-brand-800 shadow hover:bg-brand-50"
            >
              {showSale ? "See sale items" : "Browse medicines"}
            </Link>
            <Link
              href="/contact"
              className="rounded-full border border-white/50 px-7 py-3 text-sm font-semibold text-white hover:bg-white/10"
            >
              Visit our clinic
            </Link>
          </div>
        </div>
      </section>

      <section className="grid gap-4 rounded-2xl border border-stone-200 bg-white p-5 sm:grid-cols-2 lg:grid-cols-4">
        {trust.map((t) => (
          <div key={t.title} className="flex gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-700">
              {t.icon}
            </div>
            <div>
              <p className="text-sm font-semibold">{t.title}</p>
              <p className="mt-0.5 text-xs text-stone-600">{t.text}</p>
            </div>
          </div>
        ))}
      </section>

      {brands.length > 0 && (
        <section>
          <h2 className="text-xl font-semibold text-stone-900 sm:text-2xl">
            Top brands
          </h2>
          <div className="mt-4 flex gap-4 overflow-x-auto pb-2">
            {brands.map((b) => (
              <Link
                key={b}
                href={`/products?brand=${encodeURIComponent(b)}`}
                className="flex h-28 w-28 shrink-0 items-center justify-center rounded-full border border-stone-200 bg-white p-3 text-center text-sm font-semibold text-brand-800 shadow-sm hover:border-brand-600"
              >
                {b}
              </Link>
            ))}
          </div>
        </section>
      )}

      {showSale && (
        <ProductRow
          id="on-sale"
          title="On sale now"
          href="/products"
          products={saleProducts}
          showPrices={showPrices}
        />
      )}
      <ProductRow
        title="New arrivals"
        href="/products"
        products={newProducts}
        showPrices={showPrices}
      />

      <section className="rounded-2xl bg-white p-6 sm:p-8">
        <h2 className="text-xl font-semibold text-stone-900 sm:text-2xl">
          Areas of care
        </h2>
        <p className="mt-2 max-w-2xl text-sm text-stone-600">
          Homeopathic treatment is chosen individually after consultation with
          our doctor.
        </p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {areas.map((a) => (
            <div
              key={a.title}
              className="rounded-xl border border-stone-200 border-l-4 border-l-brand-600 p-4"
            >
              <h3 className="font-semibold">{a.title}</h3>
              <p className="mt-1 text-sm text-stone-600">{a.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {steps.map((s, i) => (
          <div
            key={s.title}
            className="flex gap-4 rounded-2xl border border-stone-200 bg-white p-5"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-700 font-semibold text-white">
              {i + 1}
            </div>
            <div>
              <h3 className="font-semibold">{s.title}</h3>
              <p className="mt-1 text-sm text-stone-600">{s.text}</p>
            </div>
          </div>
        ))}
      </section>

      <section className="grid gap-6 rounded-2xl border border-stone-200 bg-white p-6 sm:p-8 md:grid-cols-2">
        <div>
          <h2 className="text-xl font-semibold sm:text-2xl">Our clinic</h2>
          <p className="mt-3 text-stone-700">{shop.doctor}</p>
          <p className="mt-2 text-stone-600">{shop.address}</p>
          <Link
            href="/contact"
            className="mt-5 inline-block rounded-full bg-brand-700 px-6 py-3 text-sm font-semibold text-white hover:bg-brand-800"
          >
            Get directions and contact
          </Link>
        </div>
        <div>
          <h3 className="font-semibold">Clinic hours</h3>
          <ul className="mt-3 space-y-2 text-sm text-stone-700">
            {shop.hours.map(([day, time]) => (
              <li
                key={day}
                className="flex justify-between gap-4 border-b border-stone-100 pb-2 last:border-0"
              >
                <span>{day}</span>
                <span className="font-medium">{time}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </main>
  );
}
