import { supabase } from "../../lib/supabase";
import AddToCartButton from "../../components/AddToCartButton";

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

export default async function Home({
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

  let productsQuery = supabase
    .from("products")
    .select("*", { count: "exact" })
    .order("name");

  if (q) productsQuery = productsQuery.ilike("name", `%${q}%`);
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

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
      {settings.sale_banner_on && settings.sale_banner?.trim() && (
        <div className="mb-6 rounded-lg bg-amber-100 px-4 py-3 text-center font-medium text-amber-900">
          {settings.sale_banner}
        </div>
      )}
      <h1 className="mb-6 text-2xl font-semibold text-zinc-900">Products</h1>
      <form
        className="mb-6 flex flex-col gap-3 rounded-lg border border-zinc-200 bg-white p-4 sm:flex-row"
        action="/products"
        method="get"
      >
        <input
          className="min-w-0 flex-1 rounded-md border border-zinc-300 px-3 py-2 text-sm"
          type="text"
          name="q"
          placeholder="Search products"
          defaultValue={q}
        />
        <select
          className="rounded-md border border-zinc-300 px-3 py-2 text-sm"
          name="brand"
          defaultValue={brand}
        >
          <option value="">All brands</option>
          {brands.map((option) => (
            <option key={option.brand} value={option.brand}>
              {option.brand}
            </option>
          ))}
        </select>
        <select
          className="rounded-md border border-zinc-300 px-3 py-2 text-sm"
          name="category"
          defaultValue={category}
        >
          <option value="">All categories</option>
          {categories.map((option) => (
            <option key={option.category} value={option.category}>
              {option.category}
            </option>
          ))}
        </select>
        <button
          className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700"
          type="submit"
        >
          Search
        </button>
      </form>
      <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white">
        <table className="min-w-full divide-y divide-zinc-200 text-left text-sm">
          <thead className="bg-zinc-50 text-xs font-medium uppercase tracking-wide text-zinc-600">
            <tr>
              <th className="px-4 py-3" scope="col">
                Name
              </th>
              <th className="px-4 py-3" scope="col">
                Brand
              </th>
              <th className="px-4 py-3" scope="col">
                Category
              </th>
              <th className="px-4 py-3" scope="col">
                Pack size
              </th>
              <th className="px-4 py-3" scope="col">
                Potency
              </th>
              {settings.show_prices && (
                <th className="px-4 py-3 text-right" scope="col">
                  Price
                </th>
              )}
              <th className="px-4 py-3" scope="col">
                Cart
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 text-zinc-800">
            {products.length === 0 ? (
              <tr>
                <td
                  className="px-4 py-8 text-center text-zinc-500"
                  colSpan={settings.show_prices ? 7 : 6}
                >
                  No products found
                </td>
              </tr>
            ) : (
              products.map((product) => {
                const isOnSale = isSaleActive(
                  product.sale_price,
                  product.sale_ends_at,
                );
                const activePrice = isOnSale
                  ? product.sale_price
                  : product.regular_price;

                return (
                  <tr key={product.id}>
                    <td className="whitespace-nowrap px-4 py-3 font-medium">
                      {product.name}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {product.brand}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {product.category}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {product.pack_size}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {product.potency}
                    </td>
                    {settings.show_prices && (
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        {isOnSale ? (
                          <>
                            <span className="mr-2 text-zinc-500 line-through">
                              ₹{product.regular_price}
                            </span>
                            <span className="font-medium text-rose-700">
                              ₹{product.sale_price}
                            </span>
                          </>
                        ) : (
                          <>₹{product.regular_price}</>
                        )}
                        {product.in_stock === false && (
                          <span className="ml-2 text-zinc-500">
                            Out of stock
                          </span>
                        )}
                      </td>
                    )}
                    <td className="whitespace-nowrap px-4 py-3">
                      {product.in_stock === false ? (
                        <button
                          className="cursor-not-allowed rounded-md bg-zinc-200 px-3 py-2 text-sm text-zinc-500"
                          disabled
                          type="button"
                        >
                          Out of stock
                        </button>
                      ) : (
                        <AddToCartButton
                          id={product.id}
                          name={product.name}
                          brand={product.brand}
                          packSize={product.pack_size}
                          potency={product.potency}
                          unitPrice={activePrice}
                        />
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      <nav
        aria-label="Product pages"
        className="mt-4 flex items-center justify-between text-sm"
      >
        {requestedPage > 1 ? (
          <a
            className="font-medium text-zinc-700 hover:text-zinc-950"
            href={pageHref(requestedPage - 1, filters)}
          >
            Previous
          </a>
        ) : (
          <span className="text-zinc-400">Previous</span>
        )}
        <span className="text-zinc-600">
          Page {requestedPage} of {totalPages}
        </span>
        {requestedPage < totalPages ? (
          <a
            className="font-medium text-zinc-700 hover:text-zinc-950"
            href={pageHref(requestedPage + 1, filters)}
          >
            Next
          </a>
        ) : (
          <span className="text-zinc-400">Next</span>
        )}
      </nav>
    </main>
  );
}
