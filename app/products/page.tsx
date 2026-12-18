import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import type { Metadata } from "next";
import { supabase } from "../../lib/supabase";
import {
  getCachedBrands,
  getCachedCategories,
  getCachedCategoryThumbs,
  getCachedSettings,
} from "../../lib/catalogCache";
import {
  PRODUCT_CARD_COLS,
  PRODUCT_CARD_COLS_LEGACY,
  isMissingStockStatusError,
  isRangeNotSatisfiableError,
} from "../../lib/productColumns";
import { bestSellerSpecs } from "../../lib/bestSellerProducts";
import { FREE_DELIVERY_THRESHOLD } from "../../lib/shop";
import { rupees } from "../../lib/pricing";
import {
  buildCandidateOrClauses,
  rankSearchMatches,
} from "../../lib/productSearch";
import ProductCard, {
  type ProductCardData,
} from "../../components/ProductCard";
import ProductsPoster, {
  type PosterItem,
} from "../../components/ProductsPoster";
import ProductFilters from "../../components/ProductFilters";
import CategoryCircles from "../../components/CategoryCircles";
import PromoTicker from "../../components/PromoTicker";
import WhatsAppAsk from "../../components/WhatsAppAsk";
import CategoryLabel from "../../components/CategoryLabel";
import T from "../../components/T";

export const instant = false;
export const metadata: Metadata = {
  title: "Homoeopathic medicines",
  description:
    "Browse homoeopathic medicines for families, doctors and medical retailers. Explore products by brand and category, then order on WhatsApp.",
  alternates: { canonical: "/products" },
  openGraph: {
    title: "Homoeopathic medicines",
    description:
      "Browse homoeopathic medicines for families, doctors and medical retailers. Explore products by brand and category, then order on WhatsApp.",
    url: "/products",
    type: "website",
  },
};

const pageSize = 24;
const posterCols =
  "id, name, brand, category, potency, regular_price, sale_price, image_url";

type SearchParams = { [key: string]: string | string[] | undefined };
type Filters = { q: string; brand: string; category: string; view: string };

const categoryInfo: Record<string, { dot: string; en: string; mr: string }> = {
  Dilutions: {
    dot: "bg-blue-500",
    en: "Liquid homoeopathic preparations available in standard bottle pack sizes.",
    mr: "प्रमाणित बाटलीच्या पॅक आकारात उपलब्ध द्रव होमिओपॅथिक औषधे.",
  },
  "Mother Tinctures": {
    dot: "bg-amber-500",
    en: "Concentrated plant extracts in alcohol available in standard pack sizes.",
    mr: "प्रमाणित पॅक आकारात उपलब्ध वनस्पतींचे अर्क.",
  },
  "Biochemic Tablets": {
    dot: "bg-sky-500",
    en: "Tissue-salt tablets prepared in gentle mineral combinations.",
    mr: "खनिज मिश्रणातून तयार केलेल्या टिश्यू-सॉल्ट गोळ्या.",
  },
  Tablets: {
    dot: "bg-sky-600",
    en: "Compound homoeopathic tablets formulated for specific everyday relief.",
    mr: "विशिष्ट तक्रारींवर उपयुक्त होमिओपॅथिक गोळ्या.",
  },
  "Ointments & Oils": {
    dot: "bg-rose-500",
    en: "Preparations for external use only.",
    mr: "फक्त बाहेरून लावण्यासाठी.",
  },
  "Tonics & Syrups": {
    dot: "bg-violet-500",
    en: "Liquid preparations taken by the spoonful.",
    mr: "चमच्याने घ्यायची द्रव औषधे.",
  },
  Drops: {
    dot: "bg-cyan-500",
    en: "Ready-to-use drops. Check each label for how it is used.",
    mr: "थेट वापरायचे ड्रॉप्स. कसे वापरायचे ते प्रत्येक लेबलवर पाहा.",
  },
  "Personal Care": {
    dot: "bg-teal-500",
    en: "Everyday personal, oral, hair, and skin care products.",
    mr: "दैनंदिन वैयक्तिक निगा, केस, त्वचा व दंत काळजी उत्पादने.",
  },
};

const viewInfo: Record<
  string,
  { titleEn: string; titleMr: string; en: string; mr: string; box: string }
> = {
  new: {
    titleEn: "New arrivals",
    titleMr: "नवीन औषधे",
    en: "The most recently added medicines, newest first.",
    mr: "नुकतीच जोडलेली औषधे, सर्वात नवीन आधी.",
    box: "border-indigo-200 bg-indigo-50",
  },
  sale: {
    titleEn: "Offers",
    titleMr: "ऑफर्स",
    en: "Medicines with a live discount. Prices return to normal when an offer ends.",
    mr: "सध्या सूट सुरू असलेली औषधे. ऑफर संपल्यावर किमती पूर्वीप्रमाणे होतात.",
    box: "border-cream-200 bg-cream-100",
  },
};

function buildHref(f: Filters, page = 1) {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  if (f.brand) p.set("brand", f.brand);
  if (f.category) p.set("category", f.category);
  if (f.view) p.set("view", f.view);
  if (page > 1) p.set("page", String(page));
  const s = p.toString();
  return s ? `/products?${s}` : "/products";
}

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await connection();
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q : "";
  const brand = typeof params.brand === "string" ? params.brand : "";
  const category = typeof params.category === "string" ? params.category : "";
  const view =
    params.view === "new" || params.view === "sale" ? params.view : "";
  const requestedPage =
    typeof params.page === "string" && /^\d+$/.test(params.page)
      ? Math.max(1, Number(params.page))
      : 1;
  const start = (requestedPage - 1) * pageSize;
  const nowIso = new Date().toISOString();
  const hasFilters = Boolean(q || brand || category || view);
  const shouldPrioritizeBestSellers = !hasFilters;
  const bestSellerNames = [...new Set(bestSellerSpecs.map(({ name }) => name))];
  const bestSellerBrands = [
    ...new Set(bestSellerSpecs.map(({ brand }) => brand)),
  ];

  const searchClauses = buildCandidateOrClauses(q);

  const buildProductsQuery = (
    cols: string,
    options?: {
      usePaginationRange?: boolean;
      head?: boolean;
      rangeStart?: number;
      rangeEnd?: number;
      excludeIds?: (number | string)[];
    },
  ) => {
    const usePaginationRange = options?.usePaginationRange ?? true;
    const head = options?.head ?? false;
    let query = supabase
      .from("products")
      .select(cols, { count: "exact", head })
      .is("deleted_at", null);
    if (!head) {
      query =
        view === "new"
          ? query.order("created_at", { ascending: false })
          : query.order("name");
    }
    if (view === "sale") {
      query = query
        .not("sale_price", "is", null)
        .gt("sale_ends_at", nowIso);
    }
    if (searchClauses.length > 0) {
      query = query.or(searchClauses.join(","));
    }
    if (brand) query = query.eq("brand", brand);
    if (category) query = query.eq("category", category);
    if (options?.excludeIds?.length) {
      const ids = options.excludeIds
        .map((id) =>
          typeof id === "number"
            ? String(id)
            : `"${id.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`,
        )
        .join(",");
      query = query.not("id", "in", `(${ids})`);
    }
    if (head) return query;
    if (q.trim()) {
      return query.limit(240);
    }
    const rangeStart = options?.rangeStart ?? start;
    const rangeEnd = options?.rangeEnd ?? rangeStart + pageSize - 1;
    return usePaginationRange
      ? query.range(rangeStart, rangeEnd)
      : query;
  };

  const buildBestSellerQuery = (cols: string) =>
    supabase
      .from("products")
      .select(cols)
      .is("deleted_at", null)
      .in("brand", bestSellerBrands)
      .in("name", bestSellerNames);

  const emptyPoster = Promise.resolve({ data: null, error: null });
  const emptyBestSellers = Promise.resolve({ data: null, error: null });

  const [
    initialProductsRes,
    initialBestSellerRes,
    brands,
    categories,
    settings,
    { data: newestRows, error: newestError },
    { data: saleRows, error: saleError },
  ] = await Promise.all([
    buildProductsQuery(PRODUCT_CARD_COLS, {
      head: shouldPrioritizeBestSellers,
    }),
    shouldPrioritizeBestSellers
      ? buildBestSellerQuery(PRODUCT_CARD_COLS)
      : emptyBestSellers,
    getCachedBrands(),
    getCachedCategories(),
    getCachedSettings(),
    hasFilters
      ? emptyPoster
      : supabase
          .from("products")
          .select(posterCols)
          .is("deleted_at", null)
          .eq("in_stock", true)
          .order("created_at", { ascending: false })
          .limit(12),
    hasFilters
      ? emptyPoster
      : supabase
          .from("products")
          .select(posterCols)
          .is("deleted_at", null)
          .eq("in_stock", true)
          .not("sale_price", "is", null)
          .gt("sale_ends_at", nowIso)
          .limit(40),
  ]);

  let {
    data: rawProducts,
    error: productsError,
    count,
  } = initialProductsRes;
  let bestSellerRes = initialBestSellerRes;
  const categoryThumbs = await getCachedCategoryThumbs(categories);

  let activeCardCols = PRODUCT_CARD_COLS;
  if (
    isMissingStockStatusError(productsError?.message) ||
    (shouldPrioritizeBestSellers &&
      isMissingStockStatusError(bestSellerRes.error?.message))
  ) {
    activeCardCols = PRODUCT_CARD_COLS_LEGACY;
    const [fallbackProductsRes, fallbackBestSellerRes] = await Promise.all([
      buildProductsQuery(activeCardCols, {
        head: shouldPrioritizeBestSellers,
      }),
      shouldPrioritizeBestSellers
        ? buildBestSellerQuery(activeCardCols)
        : emptyBestSellers,
    ]);
    ({ data: rawProducts, error: productsError, count } = fallbackProductsRes);
    bestSellerRes = fallbackBestSellerRes;
  }

  if (isRangeNotSatisfiableError(productsError) && requestedPage > 1) {
    const { count: exactCount, error: countError } = await buildProductsQuery(
      "id",
      { usePaginationRange: false, head: true },
    );
    if (!countError) {
      const lastPage = Math.max(1, Math.ceil((exactCount ?? 0) / pageSize));
      const targetPage = lastPage < requestedPage ? lastPage : 1;
      redirect(buildHref({ q, brand, category, view }, targetPage));
    }
  }

  if (productsError)
    throw new Error(`Unable to load products: ${productsError.message}`);
  if (shouldPrioritizeBestSellers && bestSellerRes.error)
    throw new Error(
      `Unable to load best-selling products: ${bestSellerRes.error.message}`,
    );

  if (shouldPrioritizeBestSellers && requestedPage > 1) {
    const lastPage = Math.max(1, Math.ceil((count ?? 0) / pageSize));
    if (requestedPage > lastPage) {
      redirect(buildHref({ q, brand, category, view }, lastPage));
    }
  }

  let products = (rawProducts ?? []) as unknown as ProductCardData[];
  let total = count ?? 0;
  let similarProducts: ProductCardData[] = [];

  if (shouldPrioritizeBestSellers) {
    const bestSellerRows = (bestSellerRes.data ??
      []) as unknown as ProductCardData[];
    const bestSellerByKey = new Map(
      bestSellerRows.map((product) => [
        `${product.brand}\u0000${product.name}`,
        product,
      ]),
    );
    const matchedBestSellers = bestSellerSpecs
      .map(({ brand, name }) =>
        bestSellerByKey.get(`${brand}\u0000${name}`),
      )
      .filter((product): product is ProductCardData => Boolean(product));
    const orderedBestSellers = [
      ...matchedBestSellers.filter((product) => product.brand === "New Life"),
      ...matchedBestSellers.filter((product) => product.brand === "SBL"),
    ];
    const bestSellerIds = orderedBestSellers.map((product) => product.id);
    const pageBestSellers = orderedBestSellers.slice(start, start + pageSize);
    const regularCount = pageSize - pageBestSellers.length;
    const regularStart = Math.max(0, start - orderedBestSellers.length);
    let regularProducts: ProductCardData[] = [];

    if (regularCount > 0) {
      const { data: regularRows, error: regularError } =
        await buildProductsQuery(activeCardCols, {
          rangeStart: regularStart,
          rangeEnd: regularStart + regularCount - 1,
          excludeIds: bestSellerIds,
        });
      if (regularError)
        throw new Error(
          `Unable to load remaining products: ${regularError.message}`,
        );
      regularProducts = (regularRows ?? []) as unknown as ProductCardData[];
    }

    products = [...pageBestSellers, ...regularProducts];
  }

  if (q.trim()) {
    let candidates = products;
    if (candidates.length === 0 && searchClauses.length > 0) {
      let broadQuery = supabase
        .from("products")
        .select(activeCardCols)
        .is("deleted_at", null)
        .order("name")
        .limit(200);
      if (brand) broadQuery = broadQuery.eq("brand", brand);
      if (category) broadQuery = broadQuery.eq("category", category);
      if (view === "sale") {
        broadQuery = broadQuery
          .not("sale_price", "is", null)
          .gt("sale_ends_at", nowIso);
      }
      const broadRes = await broadQuery;
      if (!broadRes.error && broadRes.data) {
        candidates = broadRes.data as unknown as ProductCardData[];
      }
    }

    const ranked = rankSearchMatches(candidates, q);
    total = ranked.length;
    const searchLastPage = Math.max(1, Math.ceil(total / pageSize));
    if (requestedPage > searchLastPage) {
      redirect(buildHref({ q, brand, category, view }, searchLastPage));
    }
    products = ranked
      .slice(start, start + pageSize)
      .map((entry) => entry.product);

    if (ranked.length < 6) {
      const shownIds = new Set<string | number>(
        ranked.map((r) => r.product.id),
      );
      const top = ranked[0]?.product;
      let simQuery = supabase
        .from("products")
        .select(activeCardCols)
        .is("deleted_at", null)
        .order("in_stock", { ascending: false })
        .order("name")
        .limit(10);

      if (top) {
        const simClauses: string[] = [];
        if (top.category) {
          simClauses.push(
            `category.eq.${top.category.replace(/[,()]/g, "")}`,
          );
        }
        if (top.brand) {
          simClauses.push(`brand.eq.${top.brand.replace(/[,()]/g, "")}`);
        }
        if (simClauses.length > 0) {
          simQuery = simQuery.or(simClauses.join(","));
        }
      }

      const simRes = await simQuery;
      if (!simRes.error && simRes.data) {
        similarProducts = (simRes.data as unknown as ProductCardData[])
          .filter((item) => !shownIds.has(item.id))
          .slice(0, 6);
      }
    }
  }

  // The poster is a nice extra: if its data fails to load, the page still works
  const newestPool = newestError ? [] : ((newestRows ?? []) as PosterItem[]);
  const newest = [
    ...newestPool.filter((p) => Boolean(p.image_url)),
    ...newestPool.filter((p) => !p.image_url),
  ].slice(0, 3);
  const saleAll =
    saleError || !settings.show_prices
      ? []
      : ((saleRows ?? []) as PosterItem[]);
  const pct = (p: PosterItem) =>
    Math.round((1 - Number(p.sale_price) / Number(p.regular_price)) * 100);
  const saleSorted = [...saleAll].sort((a, b) => pct(b) - pct(a));
  const saleTop = [
    ...saleSorted.filter((p) => Boolean(p.image_url)),
    ...saleSorted.filter((p) => !p.image_url),
  ].slice(0, 3);
  const maxOff = saleSorted.length ? pct(saleSorted[0]) : 0;

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const filters: Filters = { q, brand, category, view };
  const wa =
    (settings.whatsapp_number as string | null)?.replace(/\D/g, "") ?? "";
  const info = category ? categoryInfo[category] : undefined;
  const vInfo = view ? viewInfo[view] : undefined;

  const pageStart = Math.max(1, Math.min(requestedPage - 2, totalPages - 4));
  const pageEnd = Math.min(totalPages, pageStart + 4);
  const pageNumbers = Array.from(
    { length: pageEnd - pageStart + 1 },
    (_, i) => pageStart + i,
  );

  const from = start + 1;
  const to = start + products.length;
  const pill =
    "flex size-10 items-center justify-center rounded-full border text-sm font-medium";

  const categoryHrefs = Object.fromEntries(
    categories.map((c) => [c, buildHref({ ...filters, category: c })]),
  );

  return (
    <main className="mx-auto flex w-full max-w-360 flex-col gap-6 px-4 py-6 sm:px-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-600">
          <T en="The full range" mr="संपूर्ण संग्रह" />
        </p>
        <h1 className="mt-1 font-display text-3xl font-semibold text-stone-900 sm:text-4xl">
          <T en="Homoeopathic medicines" mr="होमिओपॅथिक औषधे" />
        </h1>
      </header>

      {!hasFilters && (
        <ProductsPoster newest={newest} sale={saleTop} maxOff={maxOff} />
      )}

      <PromoTicker
        maxOff={settings.show_prices ? maxOff : 0}
        saleBanner={settings.sale_banner}
        saleBannerOn={settings.sale_banner_on}
      />
      <div className="flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-center text-sm font-semibold text-emerald-900">
        <svg
          aria-hidden="true"
          className="size-5 shrink-0 text-emerald-700"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.8"
          viewBox="0 0 24 24"
        >
          <path d="M3 7h11v10H3zM14 10h4l3 3v4h-7" />
          <circle cx="7.5" cy="18" r="1.5" />
          <circle cx="17.5" cy="18" r="1.5" />
        </svg>
        <T
          en={`Free delivery on orders above ${rupees(FREE_DELIVERY_THRESHOLD)}`}
          mr={`${rupees(FREE_DELIVERY_THRESHOLD)} पेक्षा जास्त ऑर्डरवर मोफत डिलिव्हरी`}
        />
      </div>

      <section aria-label="Find medicines" className="flex flex-col gap-4">
        <CategoryCircles
          categories={categories}
          thumbs={categoryThumbs}
          activeCategory={category}
          showAllCircle
          allHref={buildHref({ ...filters, category: "" })}
          categoryHrefs={categoryHrefs}
        />

        {vInfo && (
          <div className={`mt-4 rounded-2xl border p-4 ${vInfo.box}`}>
            <p className="font-semibold text-stone-900">
              <T en={vInfo.titleEn} mr={vInfo.titleMr} />
            </p>
            <p className="text-sm text-stone-600">
              <T en={vInfo.en} mr={vInfo.mr} />
            </p>
          </div>
        )}

        {info && (
          <div className="mt-4 flex items-start gap-3 rounded-2xl border border-stone-200 bg-white p-4">
            <span
              className={`mt-1.5 size-3 shrink-0 rounded-full ${info.dot}`}
            />
            <div>
              <p className="font-semibold text-stone-900">
                <CategoryLabel name={category} />
              </p>
              <p className="text-sm text-stone-600">
                <T en={info.en} mr={info.mr} />
              </p>
            </div>
          </div>
        )}

        <ProductFilters
          q={q}
          brand={brand}
          category={category}
          view={view}
          brands={brands}
        />

        <div className="mt-4 flex items-center justify-between text-sm text-stone-600">
          <span>
            {total === 0 ? (
              <T en="No products" mr="औषधे नाहीत" />
            ) : (
              <T
                en={`Showing ${from}–${to} of ${total} ${total === 1 ? "product" : "products"}`}
                mr={`${total} पैकी ${from}–${to} औषधे`}
              />
            )}
          </span>
          {hasFilters && (
            <Link
              className="font-medium text-brand-700 underline"
              href="/products"
            >
              <T en="Clear filters" mr="फिल्टर काढा" />
            </Link>
          )}
        </div>
      </section>

      {products.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-16 text-center">
          <p className="font-display text-2xl font-semibold text-stone-900">
            <T
              en="No medicines match that search"
              mr="या शोधाशी जुळणारे औषध सापडले नाही"
            />
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm text-stone-600">
            <T
              en="Try fewer words, check the spelling, or clear the filters to see the full range."
              mr="कमी शब्द वापरून पाहा, स्पेलिंग तपासा किंवा सर्व औषधे पाहण्यासाठी फिल्टर काढा."
            />
          </p>
          <Link
            href="/products"
            className="mt-6 inline-block rounded-full bg-brand-700 px-6 py-2.5 text-sm font-semibold text-white"
          >
            <T en="Show all medicines" mr="सर्व औषधे दाखवा" />
          </Link>
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
          {products.map((product, index) => (
            <li key={product.id}>
              <ProductCard
                product={product}
                showPrices={settings.show_prices}
                priority={index < 6}
              />
            </li>
          ))}
        </ul>
      )}

      {similarProducts.length > 0 && (
        <section aria-label="Similar medicines" className="mt-2">
          <h2 className="mb-3 font-display text-xl font-semibold text-stone-900 sm:text-2xl">
            <T en="Similar medicines" mr="संबंधित औषधे" />
          </h2>
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
            {similarProducts.map((product) => (
              <li key={product.id}>
                <ProductCard
                  product={product}
                  showPrices={settings.show_prices}
                />
              </li>
            ))}
          </ul>
        </section>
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
              <T en="Previous" mr="मागील" />
            </Link>
          ) : (
            <span className="rounded-full border border-stone-200 px-5 py-2 text-sm text-stone-400">
              <T en="Previous" mr="मागील" />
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
              <T en="Next" mr="पुढील" />
            </Link>
          ) : (
            <span className="rounded-full border border-stone-200 px-5 py-2 text-sm text-stone-400">
              <T en="Next" mr="पुढील" />
            </span>
          )}
        </nav>
      )}

      {wa && (
        <section className="flex flex-col items-start justify-between gap-4 rounded-2xl bg-linear-to-br from-brand-900 to-brand-800 p-6 text-white sm:flex-row sm:items-center sm:p-8">
          <div>
            <h2 className="font-display text-2xl font-semibold">
              <T en="Can’t find a medicine?" mr="औषध सापडत नाही का?" />
            </h2>
            <p className="mt-1 text-sm text-emerald-100">
              <T
                en="Ask us on WhatsApp and tell us what you need."
                mr="WhatsApp वर आम्हाला विचारा आणि काय हवे ते सांगा."
              />
            </p>
          </div>
          <WhatsAppAsk number={wa} />
        </section>
      )}
    </main>
  );
}
