import { supabase } from "../../lib/supabase";
import AddToCartButton from "../../components/AddToCartButton";
import ProductThumb from "../../components/ProductThumb";

export const instant = false;

const pageSize = 24;

type SearchParams = {
  [key: string]: string | string[] | undefined;
};

function isSaleActive(salePrice: number | null, saleEndsAt: string | null) {
  return (
    salePrice !== null &&
    saleEndsAt !== null &&
    new Date(saleEndsAt).getTime() > Date.now()
  );
}

function rupees(value: number | string) {
  return `₹${Number(value).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

function pageHref(
  page: number,
  filters: { q: string; brand: string; category: string },
) {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.brand) params.set("brand", filters.brand);
  if (filters.category) params.set("category", filters.category);
  params.set("page", String(page));
  return `/products?${params.toString()}`;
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

  // Characters that would break the search filter are removed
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
      .select("show_prices, sale_banner, sale_banner_on")
      .eq("id", 1)
      .single(),
  ]);

  if (productsError) {
    throw new Error(`Unable to load products: ${productsError.message}`);
  }
  if (brandsError) {
    throw new Error(`Unable to load product brands: ${brandsError.message}`);
  }
  if (categoriesError) {
    throw new Error(
      `Unable to load product categories: ${categoriesError.message}`,
    );
  }
  if (settingsError) {
    throw new Error(`Unable to load settings: ${settingsError.message}`);
  }

  const totalPages = Math.max(1, Math.ceil((count ?? 0) / pageSize));
  const filters = { q, brand, category };
  const hasFilters = Boolean(q || brand || category);

  const field =
    "w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900";

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      {settings.sale_banner_on && settings.sale_banner?.trim() && (
        <div className="mb-6 rounded-xl bg-amber-100 px-4 py-3 text-center font-medium text-amber-900">
          {settings.sale_banner}
        </div>
      )}

      <h1 className="text-3xl font-semibold text-stone-900">Our medicines</h1>
      <p className="mt-2 text-stone-600">
        Add items to your cart and send your order to us on WhatsApp.
      </p>

      <form
        className="mt-6 grid gap-3 rounded-xl border border-stone-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-[1fr_12rem_12rem_auto]"
        action="/products"
        method="get"
      >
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
        <select className={field} name="category" defaultValue={category}>
          <option value="">All categories</option>
          {categories.map((option) => (
            <option key={option.category} value={option.category}>
              {option.category}
            </option>
          ))}
        </select>
        <button
          className="rounded-full bg-emerald-700 px-6 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
          type="submit"
        >
          Search
        </button>
      </form>

      <div className="mt-4 flex items-center justify-between text-sm text-stone-600">
        <span>
          {count ?? 0} {(count ?? 0) === 1 ? "product" : "products"}
        </span>
        {hasFilters && (
          <a
            className="font-medium text-emerald-800 underline"
            href="/products"
          >
            Clear filters
          </a>
        )}
      </div>

      {products.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-stone-300 bg-white px-4 py-14 text-center text-stone-500">
          No products found. Try a different search or clear the filters.
        </div>
      ) : (
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
          {products.map((product) => {
            const isOnSale = isSaleActive(
              product.sale_price,
              product.sale_ends_at,
            );
            const activePrice = isOnSale
              ? product.sale_price
              : product.regular_price;
            const outOfStock = product.in_stock === false;
            const percentOff = isOnSale
              ? Math.round(
                  (1 -
                    Number(product.sale_price) /
                      Number(product.regular_price)) *
                    100,
                )
              : 0;
            const details = [product.potency, product.pack_size]
              .filter(Boolean)
              .join(" · ");

            return (
              <li
                key={product.id}
                className={`flex flex-col overflow-hidden rounded-xl border border-stone-200 bg-white ${
                  outOfStock ? "opacity-70" : ""
                }`}
              >
                <div className="relative">
                  <ProductThumb
                    category={product.category}
                    imageUrl={product.image_url}
                    name={product.name}
                  />
                  {isOnSale && settings.show_prices && (
                    <span className="absolute left-2 top-2 rounded-full bg-rose-600 px-2 py-1 text-xs font-semibold text-white">
                      {percentOff}% off
                    </span>
                  )}
                  {outOfStock && (
                    <span className="absolute right-2 top-2 rounded-full bg-stone-800 px-2 py-1 text-xs font-medium text-white">
                      Out of stock
                    </span>
                  )}
                </div>

                <div className="flex flex-1 flex-col p-3 sm:p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                    {product.brand}
                  </p>
                  <h2 className="mt-1 text-sm font-semibold leading-snug text-stone-900 sm:text-base">
                    {product.name}
                  </h2>
                  {details && (
                    <p className="mt-1 text-xs text-stone-500">{details}</p>
                  )}

                  <div className="mt-auto pt-3">
                    {settings.show_prices ? (
                      <p className="mb-3 flex flex-wrap items-baseline gap-x-2">
                        {isOnSale ? (
                          <>
                            <span className="text-lg font-semibold text-rose-700">
                              {rupees(product.sale_price)}
                            </span>
                            <span className="text-sm text-stone-400 line-through">
                              {rupees(product.regular_price)}
                            </span>
                          </>
                        ) : (
                          <span className="text-lg font-semibold text-stone-900">
                            {rupees(product.regular_price)}
                          </span>
                        )}
                      </p>
                    ) : (
                      <p className="mb-3 text-sm text-stone-500">
                        Price on request
                      </p>
                    )}

                    {outOfStock ? (
                      <button
                        className="w-full cursor-not-allowed rounded-full bg-stone-200 px-4 py-2 text-sm font-medium text-stone-500"
                        disabled
                        type="button"
                      >
                        Unavailable
                      </button>
                    ) : (
                      <AddToCartButton
                        id={product.id}
                        name={product.name}
                        brand={product.brand}
                        packSize={product.pack_size}
                        potency={product.potency}
                        unitPrice={activePrice}
                        regularPrice={Number(product.regular_price)}
                      />
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <nav
        aria-label="Product pages"
        className="mt-8 flex items-center justify-between text-sm"
      >
        {requestedPage > 1 ? (
          <a
            className="rounded-full border border-stone-300 bg-white px-5 py-2 font-medium text-stone-800 hover:border-emerald-600"
            href={pageHref(requestedPage - 1, filters)}
          >
            Previous
          </a>
        ) : (
          <span className="rounded-full border border-stone-200 px-5 py-2 text-stone-400">
            Previous
          </span>
        )}
        <span className="text-stone-600">
          Page {requestedPage} of {totalPages}
        </span>
        {requestedPage < totalPages ? (
          <a
            className="rounded-full border border-stone-300 bg-white px-5 py-2 font-medium text-stone-800 hover:border-emerald-600"
            href={pageHref(requestedPage + 1, filters)}
          >
            Next
          </a>
        ) : (
          <span className="rounded-full border border-stone-200 px-5 py-2 text-stone-400">
            Next
          </span>
        )}
      </nav>
    </main>
  );
}
