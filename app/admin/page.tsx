"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import AdminGuard from "../../components/AdminGuard";
import { supabase } from "../../lib/supabase";

const pageSize = 25;

type Product = {
  id: number | string;
  name: string;
  brand: string | null;
  category: string | null;
  pack_size: string | null;
  potency: string | null;
  regular_price: number | null;
  sale_price: number | null;
  sale_ends_at: string | null;
  stock_qty: number | null;
  in_stock: boolean | null;
};

export default function AdminPage() {
  return (
    <AdminGuard>
      <ProductsManager />
    </AdminGuard>
  );
}

function ProductsManager() {
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [updatingIds, setUpdatingIds] = useState<Array<Product["id"]>>([]);
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  useEffect(() => {
    let active = true;

    async function loadProducts() {
      let query = supabase
        .from("products")
        .select(
          "id, name, brand, category, pack_size, potency, regular_price, sale_price, sale_ends_at, stock_qty, in_stock",
          { count: "exact" },
        )
        .is("deleted_at", null)
        .order("name");

      if (search) query = query.ilike("name", `%${search}%`);

      try {
        const { data, error, count } = await query.range(
          (page - 1) * pageSize,
          page * pageSize - 1,
        );

        if (!active) return;

        if (error) {
          setErrorMessage(error.message);
        } else {
          setProducts(data ?? []);
          setTotalCount(count ?? 0);
          setErrorMessage("");
        }
      } catch (error) {
        if (active) {
          setErrorMessage(
            error instanceof Error ? error.message : "Unable to load products.",
          );
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void loadProducts();

    return () => {
      active = false;
    };
  }, [page, search]);

  async function updateStock(product: Product, inStock: boolean) {
    const previousValue = product.in_stock;
    setProducts((current) =>
      current.map((item) =>
        item.id === product.id ? { ...item, in_stock: inStock } : item,
      ),
    );
    setUpdatingIds((current) => [...current, product.id]);
    setErrorMessage("");

    try {
      const { error } = await supabase
        .from("products")
        .update({ in_stock: inStock })
        .eq("id", product.id);

      if (error) {
        setProducts((current) =>
          current.map((item) =>
            item.id === product.id
              ? { ...item, in_stock: previousValue }
              : item,
          ),
        );
        setErrorMessage(error.message);
      }
    } catch (error) {
      setProducts((current) =>
        current.map((item) =>
          item.id === product.id ? { ...item, in_stock: previousValue } : item,
        ),
      );
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to update stock.",
      );
    } finally {
      setUpdatingIds((current) => current.filter((id) => id !== product.id));
    }
  }

  async function moveToBin(product: Product) {
    if (!window.confirm("Move this product to the recycle bin?")) return;

    setErrorMessage("");

    try {
      const { error } = await supabase
        .from("products")
        .update({ deleted_at: new Date().toISOString() })
        .eq("id", product.id);

      if (error) {
        setErrorMessage(error.message);
        return;
      }

      setProducts((current) =>
        current.filter((item) => item.id !== product.id),
      );
      setTotalCount((current) => Math.max(0, current - 1));
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to move product.",
      );
    }
  }

  return (
    <section>
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 className="text-xl font-semibold text-zinc-900">Products</h2>
        <div className="flex items-center gap-3">
          <Link
            className="font-medium text-zinc-700 hover:text-zinc-950"
            href="/admin/trash"
          >
            Recycle bin
          </Link>
          <Link
            className="font-medium text-zinc-700 hover:text-zinc-950"
            href="/admin/settings"
          >
            Settings
          </Link>
          <Link
            className="font-medium text-zinc-700 hover:text-zinc-950"
            href="/admin/sales"
          >
            Sales
          </Link>
          <Link
            className="font-medium text-zinc-700 hover:text-zinc-950"
            href="/admin/reviews"
          >
            Reviews
          </Link>
          <Link
            className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700"
            href="/admin/products/new"
          >
            Add product
          </Link>
        </div>
      </div>
      <label className="mb-4 block max-w-sm">
        <span className="mb-1 block text-sm font-medium text-zinc-700">
          Search products
        </span>
        <input
          className="w-full rounded-md border border-zinc-300 px-3 py-2"
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
            setIsLoading(true);
            setErrorMessage("");
          }}
          type="search"
          value={search}
        />
      </label>

      {errorMessage && (
        <p className="mb-4 text-sm text-rose-700" role="alert">
          {errorMessage}
        </p>
      )}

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
                Regular price
              </th>
              <th className="px-4 py-3 text-right" scope="col">
                Sale price
              </th>
              <th className="px-4 py-3" scope="col">
                Sale ends
              </th>
              <th className="px-4 py-3 text-right" scope="col">
                Stock
              </th>
              <th className="px-4 py-3 text-center" scope="col">
                In stock
              </th>
              <th className="px-4 py-3" scope="col">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 text-zinc-800">
            {isLoading ? (
              <tr>
                <td
                  className="px-4 py-8 text-center text-zinc-500"
                  colSpan={11}
                >
                  Loading products...
                </td>
              </tr>
            ) : products.length === 0 ? (
              <tr>
                <td
                  className="px-4 py-8 text-center text-zinc-500"
                  colSpan={11}
                >
                  No products found
                </td>
              </tr>
            ) : (
              products.map((product) => (
                <tr key={product.id}>
                  <td className="whitespace-nowrap px-4 py-3 font-medium">
                    {product.name}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    {product.brand ?? ""}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    {product.category ?? ""}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    {product.pack_size ?? ""}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    {product.potency ?? ""}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    {product.regular_price === null
                      ? "—"
                      : `₹${product.regular_price}`}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    {product.sale_price === null
                      ? "—"
                      : `₹${product.sale_price}`}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    {product.sale_ends_at ?? "—"}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    {product.stock_qty ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <input
                      aria-label={`In stock: ${product.name}`}
                      checked={product.in_stock === true}
                      disabled={updatingIds.includes(product.id)}
                      onChange={(event) =>
                        void updateStock(product, event.target.checked)
                      }
                      type="checkbox"
                    />
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <div className="flex items-center gap-3">
                      <Link
                        className="font-medium text-zinc-700 hover:text-zinc-950"
                        href={`/admin/products/${product.id}/edit`}
                      >
                        Edit
                      </Link>
                      <button
                        className="font-medium text-rose-700 hover:text-rose-900"
                        onClick={() => void moveToBin(product)}
                        type="button"
                      >
                        Move to bin
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <nav
        aria-label="Product pages"
        className="mt-4 flex items-center justify-between text-sm"
      >
        <button
          className="font-medium text-zinc-700 hover:text-zinc-950 disabled:text-zinc-400"
          disabled={page <= 1 || isLoading}
          onClick={() => {
            setPage((current) => current - 1);
            setIsLoading(true);
          }}
          type="button"
        >
          Previous
        </button>
        <span className="text-zinc-600">
          Page {page} of {totalPages}
        </span>
        <button
          className="font-medium text-zinc-700 hover:text-zinc-950 disabled:text-zinc-400"
          disabled={page >= totalPages || isLoading}
          onClick={() => {
            setPage((current) => current + 1);
            setIsLoading(true);
          }}
          type="button"
        >
          Next
        </button>
      </nav>
    </section>
  );
}
