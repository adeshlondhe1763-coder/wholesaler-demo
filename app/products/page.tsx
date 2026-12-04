import Link from "next/link";
import { supabase } from "../../lib/supabase";
import ProductCard, {
  type ProductCardData,
} from "../../components/ProductCard";
import PageHero from "../../components/PageHero";
import { BottleTrio } from "../../components/HeroCarousel";

export const instant = false;
export const metadata = { title: "Our medicines" };

const pageSize = 24;

type SearchParams = { [key: string]: string | string[] | undefined };
type Filters = { q: string; brand: string; category: string };

const categoryInfo: Record<string, { dot: string; blurb: string }> = {
  Dilutions: {
    dot: "bg-blue-500",
    blurb:
      "Liquid medicines prepared by serial dilution and sold by potency, such as 30C and 200C.",
  },
  "Mother Tinctures": {
    dot: "bg-amber-500",
    blurb:
      "Plant extracts in alcohol, marked Q. They are the starting point for many dilutions.",
  },
  "Biochemic Tablets": {
    dot: "bg-sky-500",
    blurb: "Tissue-salt tablets, usually sold in 6X and 12X potencies.",
  },
  "Ointments & Oils": {
    dot: "bg-rose-500",
    blurb: "Preparations for external use only.",
  },
  "Tonics & Syrups": {
    dot: "bg-violet-500",
    blurb: "Liquid preparations taken by the spoonful.",
  },
  Drops: {
    dot: "bg-cyan-500",
    blurb: "Ready-to-use drops. Check each label for how it is used.",
  },
};

function buildHref(f: Filters, page = 1) {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  if (f.brand) p.set("brand", f.brand);
  if (f.category) p.set("category", f.category);
  if (page > 1) p.set("page", String(page));
  const s = p.toString();
  return s ? `/products?${s}` : "/products";
}

function Chip({
  href,
  active,
  dot,
  children,
}: {
  href: string;
  active: boolean;
  dot?: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={`flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium ${
        active
          ? "border-brand-700 bg-brand-700 text-white"
          : "border-stone-300 bg-white text-stone-700 hover:border-brand-600 hover:text-brand-700"
      }`}
    >
      {dot && <span className={`size-2.5 rounded-full ${dot}`} />}
      {children}
    </Link>
  );
}

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q : "";
  const brand = typeof params.brand === "string" ? params.brand : "";
  const category = typeof params.category === "string" ? params.category : "";
  const requestedPage =
    typeof params.page === "string" && /^\d+$/.test(params.page)
      ? Math.max(1, Number(params.page))
      : 1;
  const start = (requestedPage - 1) * pageSize;

  const safeQ = q.replace(/[,()%*\\"]/g, " ").trim();

  let productsQuery = supabase
    .from("products")
    .select("*", { count: "exact" })
    .order("name");
  if (safeQ) {
    productsQuery = productsQuery.or(
      `name.ilike.%${safeQ}%,brand.ilike.%${safeQ}%,category.ilike.%${safeQ}%`,
    );
  }
  if (brand) productsQuery = productsQuery.eq("brand", brand);
  if (category) productsQuery = productsQuery.eq("category", category);

  const [
    { data: products, error: productsError, count },
    { data: brands, error: brandsError },
    { data: categories, error: categoriesError },
    { data: settings, error: settingsError },
  ] = await Promise.all([
    productsQuery.range(start, start + pageSize - 1),
    supabase.from("product_brands").select("brand").order("brand"),
    supabase.from("product_categories").select("category").order("category"),
    supabase
      .from("settings")
      .select("show_prices, sale_banner, sale_banner_on, whatsapp_number")
      .eq("id", 1)
      .single(),
  ]);

  if (productsError)
    throw new Error(`Unable to load products: ${productsError.message}`);
  if (brandsError)
    throw new Error(`Unable to load product brands: ${brandsError.message}`);
  if (categoriesError)
    throw new Error(
      `Unable to load product categories: ${categoriesError.message}`,
    );
  if (settingsError)
    throw new Error(`Unable to load settings: ${settingsError.message}`);

  const total = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const filters: Filters = { q, brand, category };
  const hasFilters = Boolean(q || brand || category);
  const wa =
    (settings.whatsapp_number as string | null)?.replace(/\D/g, "") ?? "";
  const info = category ? categoryInfo[category] : undefined;

  const pageStart = Math.max(1, Math.min(requestedPage - 2, totalPages - 4));
  const pageEnd = Math.min(totalPages, pageStart + 4);
  const pageNumbers = Array.from(
    { length: pageEnd - pageStart + 1 },
    (_, i) => pageStart + i,
  );

  const field =
    "w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-900 outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20";
  const pill =
    "flex size-10 items-center justify-center rounded-full border text-sm font-medium";

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-6 sm:px-6">
      {settings.sale_banner_on && settings.sale_banner?.trim() && (
        <div className="rounded-xl bg-amber-100 px-4 py-3 text-center text-sm font-medium text-amber-900">
          {settings.sale_banner}
        </div>
      )}

      <PageHero
        tone="green"
        eyebrow="The full range"
        title="Our medicines"
        subtitle="Search by name, brand or type, add what you need to your cart and send the order to us on WhatsApp."
        art={<BottleTrio />}
      />

      <section aria-label="Find medicines">
        <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          <Chip
            href={buildHref({ ...filters, category: "" })}
            active={!category}
          >
            All medicines
          </Chip>
          {categories.map((c) => (
            <Chip
              key={c.category}
              href={buildHref({ ...filters, category: c.category })}
              active={category === c.category}
              dot={categoryInfo[c.category]?.dot}
            >
              {c.category}
            </Chip>
          ))}
        </div>

        {info && (
          <div className="mt-4 flex items-start gap-3 rounded-2xl border border-stone-200 bg-white p-4">
            <span
              className={`mt-1.5 size-3 shrink-0 rounded-full ${info.dot}`}
            />
            <div>
              <p className="font-semibold text-stone-900">{category}</p>
              <p className="text-sm text-stone-600">{info.blurb}</p>
            </div>
          </div>
        )}

        <form
          className="mt-4 grid gap-3 rounded-2xl border border-stone-200 bg-white p-4 sm:grid-cols-[1fr_14rem_auto]"
          action="/products"
          method="get"
        >
          {category && <input type="hidden" name="category" value={category} />}
          <input
            className={field}
            type="text"
            name="q"
            placeholder="Search by medicine, brand or category"
            defaultValue={q}
          />
          <select className={field} name="brand" defaultValue={brand}>
            <option value="">All brands</option>
            {brands.map((option) => (
              <option key={option.brand} value={option.brand}>
                {option.brand}
              </option>
            ))}
          </select>
          <button
            className="rounded-lg bg-brand-700 px-6 py-2.5 text-sm font-semibold text-white"
            type="submit"
          >
            Search
          </button>
        </form>

        <div className="mt-4 flex items-center justify-between text-sm text-stone-600">
          <span>
            {total === 0
              ? "No products"
              : `Showing ${start + 1}–${start + products.length} of ${total} ${total === 1 ? "product" : "products"}`}
          </span>
          {hasFilters && (
            <Link
              className="font-medium text-brand-700 underline"
              href="/products"
            >
              Clear filters
            </Link>
          )}
        </div>
      </section>

      {products.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-16 text-center">
          <p className="font-display text-2xl font-semibold text-stone-900">
            No medicines match that search
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm text-stone-600">
            Try fewer words, check the spelling, or clear the filters to see the
            full range.
          </p>
          <Link
            href="/products"
            className="mt-6 inline-block rounded-full bg-brand-700 px-6 py-2.5 text-sm font-semibold text-white"
          >
            Show all medicines
          </Link>
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
          {products.map((product) => (
            <li key={product.id}>
              <ProductCard
                product={product as ProductCardData}
                showPrices={settings.show_prices}
              />
            </li>
          ))}
        </ul>
      )}

      {totalPages > 1 && (
        <nav
          aria-label="Product pages"
          className="flex flex-wrap items-center justify-center gap-2"
        >
          {requestedPage > 1 ? (
            <Link
              href={buildHref(filters, requestedPage - 1)}
              className="rounded-full border border-stone-300 bg-white px-5 py-2 text-sm font-medium text-stone-800 hover:border-brand-600"
            >
              Previous
            </Link>
          ) : (
            <span className="rounded-full border border-stone-200 px-5 py-2 text-sm text-stone-400">
              Previous
            </span>
          )}
          {pageNumbers.map((n) => (
            <Link
              key={n}
              href={buildHref(filters, n)}
              aria-current={n === requestedPage ? "page" : undefined}
              className={`${pill} ${n === requestedPage ? "border-brand-700 bg-brand-700 text-white" : "border-stone-300 bg-white text-stone-700 hover:border-brand-600"}`}
            >
              {n}
            </Link>
          ))}
          {requestedPage < totalPages ? (
            <Link
              href={buildHref(filters, requestedPage + 1)}
              className="rounded-full border border-stone-300 bg-white px-5 py-2 text-sm font-medium text-stone-800 hover:border-brand-600"
            >
              Next
            </Link>
          ) : (
            <span className="rounded-full border border-stone-200 px-5 py-2 text-sm text-stone-400">
              Next
            </span>
          )}
        </nav>
      )}

      {wa && (
        <section className="flex flex-col items-start justify-between gap-4 rounded-2xl bg-linear-to-br from-brand-900 to-brand-800 p-6 text-white sm:flex-row sm:items-center sm:p-8">
          <div>
            <h2 className="font-display text-2xl font-semibold">
              Can’t find a medicine?
            </h2>
            <p className="mt-1 text-sm text-emerald-100">
              Ask us on WhatsApp and tell us what you need.
            </p>
          </div>
          <a
            href={`https://wa.me/${wa}?text=${encodeURIComponent("Hello, I am looking for a medicine that I could not find on your website.")}`}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full bg-white px-6 py-3 text-sm font-semibold text-brand-900"
          >
            Ask on WhatsApp
          </a>
        </section>
      )}
    </main>
  );
}
