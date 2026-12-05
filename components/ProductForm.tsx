"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../lib/supabase";

type ProductFormProps = {
  productId?: string;
};

type ProductFormValues = {
  name: string;
  brand: string;
  category: string;
  packSize: string;
  potency: string;
  stockQuantity: string;
  margItemCode: string;
  regularPrice: string;
  salePrice: string;
  saleEndsAt: string;
  inStock: boolean;
  imageUrl: string;
};

const emptyValues: ProductFormValues = {
  name: "",
  brand: "",
  category: "",
  packSize: "",
  potency: "",
  stockQuantity: "",
  margItemCode: "",
  regularPrice: "",
  salePrice: "",
  saleEndsAt: "",
  inStock: true,
  imageUrl: "",
};

function toLocalDateTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 16);
}

export default function ProductForm({ productId }: ProductFormProps) {
  const router = useRouter();
  const [values, setValues] = useState(emptyValues);
  const [brands, setBrands] = useState<string[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadFormData() {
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
            .filter((brand): brand is string => typeof brand === "string"),
        );
        setCategories(
          categoryRows
            .map((row) => row.category)
            .filter(
              (category): category is string => typeof category === "string",
            ),
        );

        if (productId) {
          const { data: product, error } = await supabase
            .from("products")
            .select(
              "name, brand, category, pack_size, potency, stock_qty, marg_code, regular_price, sale_price, sale_ends_at, in_stock, image_url",
            )
            .eq("id", productId)
            .single();

          if (!active) return;
          if (error) throw new Error(error.message);

          setValues({
            name: product.name ?? "",
            brand: product.brand ?? "",
            category: product.category ?? "",
            packSize: product.pack_size ?? "",
            potency: product.potency ?? "",
            stockQuantity:
              product.stock_qty === null ? "" : String(product.stock_qty),
            margItemCode: product.marg_code ?? "",
            regularPrice:
              product.regular_price === null
                ? ""
                : String(product.regular_price),
            salePrice:
              product.sale_price === null ? "" : String(product.sale_price),
            saleEndsAt: product.sale_ends_at
              ? toLocalDateTime(product.sale_ends_at)
              : "",
            inStock: product.in_stock ?? false,
            imageUrl: product.image_url ?? "",
          });
        }
      } catch (error) {
        if (active) {
          setErrorMessage(
            error instanceof Error ? error.message : "Unable to load product.",
          );
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void loadFormData();

    return () => {
      active = false;
    };
  }, [productId]);

  function updateField<K extends keyof ProductFormValues>(
    field: K,
    value: ProductFormValues[K],
  ) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");

    const regularPrice = Number(values.regularPrice);
    const salePrice = values.salePrice.trim() ? Number(values.salePrice) : null;
    const stockQuantity = values.stockQuantity.trim()
      ? Number(values.stockQuantity)
      : null;

    if (
      !values.name.trim() ||
      !values.brand.trim() ||
      !values.category.trim()
    ) {
      setErrorMessage("Name, brand, and category are required.");
      return;
    }

    if (
      !values.regularPrice.trim() ||
      !Number.isFinite(regularPrice) ||
      regularPrice < 0
    ) {
      setErrorMessage("Enter a valid regular price.");
      return;
    }

    if (salePrice !== null && (!Number.isFinite(salePrice) || salePrice < 0)) {
      setErrorMessage("Enter a valid sale price.");
      return;
    }

    if (salePrice !== null && salePrice >= regularPrice) {
      setErrorMessage("Sale price must be lower than regular price.");
      return;
    }

    if (
      stockQuantity !== null &&
      (!Number.isInteger(stockQuantity) || stockQuantity < 0)
    ) {
      setErrorMessage("Stock quantity must be a whole number of at least 0.");
      return;
    }

    if (salePrice !== null && !values.saleEndsAt) {
      setErrorMessage("Sale end date is required when a sale price is set.");
      return;
    }

    if (
      values.saleEndsAt &&
      new Date(values.saleEndsAt).getTime() <= Date.now()
    ) {
      setErrorMessage("Sale end date must be in the future.");
      return;
    }

    const productValues = {
      name: values.name.trim(),
      brand: values.brand.trim(),
      category: values.category.trim(),
      pack_size: values.packSize.trim() || null,
      potency: values.potency.trim() || null,
      stock_qty: stockQuantity,
      marg_code: values.margItemCode.trim() || null,
      regular_price: regularPrice,
      sale_price: salePrice,
      sale_ends_at:
        salePrice !== null && values.saleEndsAt
          ? new Date(values.saleEndsAt).toISOString()
          : null,
      in_stock: values.inStock,
      image_url: values.imageUrl.trim() || null,
    };

    setIsSaving(true);
    try {
      const { error } = productId
        ? await supabase
            .from("products")
            .update(productValues)
            .eq("id", productId)
        : await supabase.from("products").insert(productValues);

      if (error) {
        setErrorMessage(error.message);
        return;
      }

      router.push("/admin");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to save product.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading) {
    return <p className="text-zinc-600">Loading product form...</p>;
  }

  return (
    <section className="max-w-3xl">
      <h2 className="mb-6 text-xl font-semibold text-zinc-900">
        {productId ? "Edit product" : "Add product"}
      </h2>
      <form className="space-y-5" onSubmit={handleSubmit}>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-zinc-700">
              Name
            </span>
            <input
              className="w-full rounded-md border border-zinc-300 px-3 py-2"
              onChange={(event) => updateField("name", event.target.value)}
              required
              value={values.name}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-zinc-700">
              Brand
            </span>
            <input
              className="w-full rounded-md border border-zinc-300 px-3 py-2"
              list="product-brands"
              onChange={(event) => updateField("brand", event.target.value)}
              required
              value={values.brand}
            />
            <datalist id="product-brands">
              {brands.map((brand) => (
                <option key={brand} value={brand} />
              ))}
            </datalist>
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-zinc-700">
              Category
            </span>
            <input
              className="w-full rounded-md border border-zinc-300 px-3 py-2"
              list="product-categories"
              onChange={(event) => updateField("category", event.target.value)}
              required
              value={values.category}
            />
            <datalist id="product-categories">
              {categories.map((category) => (
                <option key={category} value={category} />
              ))}
            </datalist>
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-zinc-700">
              Pack size
            </span>
            <input
              className="w-full rounded-md border border-zinc-300 px-3 py-2"
              onChange={(event) => updateField("packSize", event.target.value)}
              value={values.packSize}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-zinc-700">
              Potency
            </span>
            <input
              className="w-full rounded-md border border-zinc-300 px-3 py-2"
              onChange={(event) => updateField("potency", event.target.value)}
              value={values.potency}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-zinc-700">
              Stock quantity
            </span>
            <input
              className="w-full rounded-md border border-zinc-300 px-3 py-2"
              min="0"
              onChange={(event) =>
                updateField("stockQuantity", event.target.value)
              }
              step="1"
              type="number"
              value={values.stockQuantity}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-zinc-700">
              Marg item code
            </span>
            <input
              className="w-full rounded-md border border-zinc-300 px-3 py-2"
              onChange={(event) =>
                updateField("margItemCode", event.target.value)
              }
              value={values.margItemCode}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-zinc-700">
              Regular price
            </span>
            <input
              className="w-full rounded-md border border-zinc-300 px-3 py-2"
              min="0"
              onChange={(event) =>
                updateField("regularPrice", event.target.value)
              }
              required
              step="0.01"
              type="number"
              value={values.regularPrice}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-zinc-700">
              Sale price
            </span>
            <input
              className="w-full rounded-md border border-zinc-300 px-3 py-2"
              min="0"
              onChange={(event) => updateField("salePrice", event.target.value)}
              step="0.01"
              type="number"
              value={values.salePrice}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-zinc-700">
              Sale ends at
            </span>
            <input
              className="w-full rounded-md border border-zinc-300 px-3 py-2"
              onChange={(event) =>
                updateField("saleEndsAt", event.target.value)
              }
              required={Boolean(values.salePrice)}
              type="datetime-local"
              value={values.saleEndsAt}
            />
          </label>
          <label className="block sm:col-span-2">
            <span className="mb-1 block text-sm font-medium text-zinc-700">
              Image URL
            </span>
            <input
              className="w-full rounded-md border border-zinc-300 px-3 py-2"
              onChange={(event) => updateField("imageUrl", event.target.value)}
              type="url"
              value={values.imageUrl}
            />
          </label>
        </div>
        <label className="flex items-center gap-2 text-sm text-zinc-700">
          <input
            checked={values.inStock}
            onChange={(event) => updateField("inStock", event.target.checked)}
            type="checkbox"
          />
          In stock
        </label>

        {errorMessage && (
          <p className="text-sm text-rose-700" role="alert">
            {errorMessage}
          </p>
        )}

        <button
          className="rounded-md bg-zinc-900 px-4 py-2 font-medium text-white hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-50"
          disabled={isSaving}
          type="submit"
        >
          {isSaving ? "Saving..." : productId ? "Save changes" : "Add product"}
        </button>
      </form>
    </section>
  );
}
