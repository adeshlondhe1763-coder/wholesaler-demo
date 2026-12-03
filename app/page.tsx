import { supabase } from "../lib/supabase";

export const instant = false;

function isSaleActive(salePrice: number | null, saleEndsAt: string | null) {
  return (
    salePrice !== null &&
    saleEndsAt !== null &&
    new Date(saleEndsAt).getTime() > Date.now()
  );
}

export default async function Home() {
  const { data: products, error } = await supabase
    .from("products")
    .select("*")
    .order("name");

  if (error) {
    throw new Error(`Unable to load products: ${error.message}`);
  }

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="mb-6 text-2xl font-semibold text-zinc-900">Products</h1>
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
              <th className="px-4 py-3 text-right" scope="col">
                Price
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 text-zinc-800">
            {products.map((product) => {
              const isOnSale = isSaleActive(
                product.sale_price,
                product.sale_ends_at,
              );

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
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </main>
  );
}
