"use client";

import { useEffect, useState, type FormEvent } from "react";
import AdminGuard from "../../../components/AdminGuard";
import { supabase } from "../../../lib/supabase";

export default function AdminSalesPage() {
  const [brands, setBrands] = useState<string[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [percent, setPercent] = useState("");
  const [brand, setBrand] = useState("");
  const [category, setCategory] = useState("");
  const [allProducts, setAllProducts] = useState(false);
  const [endsAt, setEndsAt] = useState("");
  const [isLoadingOptions, setIsLoadingOptions] = useState(true);
  const [isApplyingSale, setIsApplyingSale] = useState(false);
  const [isEndingSales, setIsEndingSales] = useState(false);
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let active = true;

    async function loadOptions() {
      try {
        const [
          { data: brandRows, error: brandsError },
          { data: categoryRows, error: categoriesError },
        ] = await Promise.all([
          supabase.from("product_brands").select("brand").order("brand"),
          supabase
            .from("product_categories")
            .select("category")
            .order("category"),
        ]);

        if (!active) return;
        if (brandsError) throw new Error(brandsError.message);
        if (categoriesError) throw new Error(categoriesError.message);

        setBrands(
          brandRows
            .map((row) => row.brand)
            .filter((value): value is string => typeof value === "string"),
        );
        setCategories(
          categoryRows
            .map((row) => row.category)
            .filter((value): value is string => typeof value === "string"),
        );
      } catch (error) {
        if (active) {
          setErrorMessage(
            error instanceof Error ? error.message : "Unable to load options.",
          );
        }
      } finally {
        if (active) setIsLoadingOptions(false);
      }
    }

    void loadOptions();

    return () => {
      active = false;
    };
  }, []);

  async function handleApplySale(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setMessage("");

    const discount = Number(percent);
    if (!Number.isFinite(discount) || discount < 1 || discount > 90) {
      setErrorMessage("Discount percent must be between 1 and 90.");
      return;
    }

    if (!allProducts && !brand && !category) {
      setErrorMessage(
        "Choose a brand, a category, or apply the sale to all products.",
      );
      return;
    }

    if (!endsAt || new Date(endsAt).getTime() <= Date.now()) {
      setErrorMessage("End date and time must be in the future.");
      return;
    }

    const choice = allProducts
      ? "all products"
      : [
          brand ? `brand "${brand}"` : "",
          category ? `category "${category}"` : "",
        ]
          .filter(Boolean)
          .join(" and ");

    if (
      !window.confirm(
        `Apply a ${discount}% sale to ${choice} until ${new Date(endsAt).toLocaleString()}? Existing sale prices on matching products will be overwritten.`,
      )
    ) {
      return;
    }

    setIsApplyingSale(true);
    try {
      const { data, error } = await supabase.rpc("apply_sale", {
        p_percent: discount,
        p_ends_at: new Date(endsAt).toISOString(),
        p_brand: brand || null,
        p_category: category || null,
        p_all: allProducts,
      });

      if (error) {
        setErrorMessage(error.message);
        return;
      }

      setMessage(`${data} products updated`);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to apply sale.",
      );
    } finally {
      setIsApplyingSale(false);
    }
  }

  async function handleEndSales() {
    setErrorMessage("");
    setMessage("");

    if (!window.confirm("End all sales now?")) return;

    setIsEndingSales(true);
    try {
      const { data, error } = await supabase.rpc("end_all_sales");

      if (error) {
        setErrorMessage(error.message);
        return;
      }

      setMessage(`${data} sales ended`);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to end sales.",
      );
    } finally {
      setIsEndingSales(false);
    }
  }

  return (
    <AdminGuard>
      <div className="max-w-3xl space-y-10">
        <section>
          <h2 className="mb-5 text-xl font-semibold text-zinc-900">
            Start a sale
          </h2>
          {isLoadingOptions ? (
            <p className="text-zinc-600">Loading sale options...</p>
          ) : (
            <form
              className="space-y-5 rounded-lg border border-zinc-200 bg-white p-5"
              onSubmit={handleApplySale}
            >
              <label className="block max-w-xs">
                <span className="mb-1 block text-sm font-medium text-zinc-700">
                  Discount percent
                </span>
                <input
                  className="w-full rounded-md border border-zinc-300 px-3 py-2"
                  max="90"
                  min="1"
                  onChange={(event) => setPercent(event.target.value)}
                  required
                  step="any"
                  type="number"
                  value={percent}
                />
              </label>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-sm font-medium text-zinc-700">
                    Brand
                  </span>
                  <select
                    className="w-full rounded-md border border-zinc-300 px-3 py-2 disabled:bg-zinc-100"
                    disabled={allProducts}
                    onChange={(event) => setBrand(event.target.value)}
                    value={brand}
                  >
                    <option value="">Any brand</option>
                    {brands.map((value) => (
                      <option key={value} value={value}>
                        {value}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1 block text-sm font-medium text-zinc-700">
                    Category
                  </span>
                  <select
                    className="w-full rounded-md border border-zinc-300 px-3 py-2 disabled:bg-zinc-100"
                    disabled={allProducts}
                    onChange={(event) => setCategory(event.target.value)}
                    value={category}
                  >
                    <option value="">Any category</option>
                    {categories.map((value) => (
                      <option key={value} value={value}>
                        {value}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="flex items-center gap-2 text-sm text-zinc-700">
                <input
                  checked={allProducts}
                  onChange={(event) => {
                    setAllProducts(event.target.checked);
                    if (event.target.checked) {
                      setBrand("");
                      setCategory("");
                    }
                  }}
                  type="checkbox"
                />
                Apply to ALL products
              </label>

              <label className="block max-w-xs">
                <span className="mb-1 block text-sm font-medium text-zinc-700">
                  End date and time
                </span>
                <input
                  className="w-full rounded-md border border-zinc-300 px-3 py-2"
                  onChange={(event) => setEndsAt(event.target.value)}
                  required
                  type="datetime-local"
                  value={endsAt}
                />
              </label>

              {errorMessage && (
                <p className="text-sm text-rose-700" role="alert">
                  {errorMessage}
                </p>
              )}
              {message && (
                <p className="text-sm text-green-700" role="status">
                  {message}
                </p>
              )}

              <button
                className="rounded-md bg-zinc-900 px-4 py-2 font-medium text-white hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-50"
                disabled={isApplyingSale}
                type="submit"
              >
                {isApplyingSale ? "Applying..." : "Start sale"}
              </button>
            </form>
          )}
        </section>

        <section>
          <h2 className="mb-4 text-xl font-semibold text-zinc-900">
            End all sales now
          </h2>
          <button
            className="rounded-md bg-rose-700 px-4 py-2 font-medium text-white hover:bg-rose-800 disabled:cursor-not-allowed disabled:opacity-50"
            disabled={isEndingSales}
            onClick={() => void handleEndSales()}
            type="button"
          >
            {isEndingSales ? "Ending sales..." : "End all sales now"}
          </button>
        </section>

        {errorMessage && isLoadingOptions && (
          <p className="text-sm text-rose-700" role="alert">
            {errorMessage}
          </p>
        )}
      </div>
    </AdminGuard>
  );
}
