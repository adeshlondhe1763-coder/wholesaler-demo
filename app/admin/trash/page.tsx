"use client";

import { useEffect, useState } from "react";
import AdminGuard from "../../../components/AdminGuard";
import { supabase } from "../../../lib/supabase";

const pageSize = 25;

type DeletedProduct = {
  id: number | string;
  name: string;
  brand: string | null;
  pack_size: string | null;
  potency: string | null;
  deleted_at: string;
};

export default function TrashPage() {
  return (
    <AdminGuard>
      <TrashList />
    </AdminGuard>
  );
}

function TrashList() {
  const [products, setProducts] = useState<DeletedProduct[]>([]);
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [busyIds, setBusyIds] = useState<Array<DeletedProduct["id"]>>([]);
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  useEffect(() => {
    let active = true;

    async function loadDeletedProducts() {
      try {
        const { data, error, count } = await supabase
          .from("products")
          .select("id, name, brand, pack_size, potency, deleted_at", {
            count: "exact",
          })
          .not("deleted_at", "is", null)
          .order("deleted_at", { ascending: false })
          .range((page - 1) * pageSize, page * pageSize - 1);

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
            error instanceof Error
              ? error.message
              : "Unable to load deleted products.",
          );
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void loadDeletedProducts();

    return () => {
      active = false;
    };
  }, [page]);

  async function restoreProduct(product: DeletedProduct) {
    setBusyIds((current) => [...current, product.id]);
    setErrorMessage("");

    try {
      const { error } = await supabase
        .from("products")
        .update({ deleted_at: null })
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
        error instanceof Error ? error.message : "Unable to restore product.",
      );
    } finally {
      setBusyIds((current) =>
        current.filter((id) => id !== product.id),
      );
    }
  }

  async function deletePermanently(product: DeletedProduct) {
    if (!window.confirm("This cannot be undone. Delete permanently?")) return;

    setBusyIds((current) => [...current, product.id]);
    setErrorMessage("");

    try {
      const { error } = await supabase
        .from("products")
        .delete()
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
        error instanceof Error
          ? error.message
          : "Unable to delete product permanently.",
      );
    } finally {
      setBusyIds((current) =>
        current.filter((id) => id !== product.id),
      );
    }
  }

  return (
    <section>
      <h2 className="mb-4 text-xl font-semibold text-zinc-900">Recycle bin</h2>
      {errorMessage && (
        <p className="mb-4 text-sm text-rose-700" role="alert">
          {errorMessage}
        </p>
      )}
      <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white">
        <table className="min-w-full divide-y divide-zinc-200 text-left text-sm">
          <thead className="bg-zinc-50 text-xs font-medium uppercase tracking-wide text-zinc-600">
            <tr>
              <th className="px-4 py-3" scope="col">Name</th>
              <th className="px-4 py-3" scope="col">Brand</th>
              <th className="px-4 py-3" scope="col">Pack size</th>
              <th className="px-4 py-3" scope="col">Potency</th>
              <th className="px-4 py-3" scope="col">Deleted at</th>
              <th className="px-4 py-3" scope="col">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 text-zinc-800">
            {isLoading ? (
              <tr>
                <td className="px-4 py-8 text-center text-zinc-500" colSpan={6}>
                  Loading deleted products...
                </td>
              </tr>
            ) : products.length === 0 ? (
              <tr>
                <td className="px-4 py-8 text-center text-zinc-500" colSpan={6}>
                  No deleted products found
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
                    {product.pack_size ?? ""}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    {product.potency ?? ""}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    {product.deleted_at}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <div className="flex items-center gap-3">
                      <button
                        className="font-medium text-zinc-700 hover:text-zinc-950 disabled:opacity-50"
                        disabled={busyIds.includes(product.id)}
                        onClick={() => void restoreProduct(product)}
                        type="button"
                      >
                        Restore
                      </button>
                      <button
                        className="font-medium text-rose-700 hover:text-rose-900 disabled:opacity-50"
                        disabled={busyIds.includes(product.id)}
                        onClick={() => void deletePermanently(product)}
                        type="button"
                      >
                        Delete forever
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
        aria-label="Recycle bin pages"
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
