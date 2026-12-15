"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import {
  parsePackPrices,
  resolveStockStatus,
  splitPackLabels,
  type PackPriceEntry,
  type StockStatus,
} from "../../lib/pricing";
import {
  isMissingPackPricesError,
  isMissingStockStatusError,
} from "../../lib/productColumns";
import {
  compressProductImage,
  deleteProductImageByPath,
  deleteProductImageByUrl,
  uploadProductImage,
  validateImageFile,
  type CompressedImage,
} from "../../lib/productImage";
import { refreshCatalogFacets } from "../../lib/revalidate";
import { supabase } from "../../lib/supabase";
import Confirm from "./Confirm";
import { Alert, Card, Field, Icon, PageHeader, btn, field } from "./ui";

type PackDraft = {
  pack: string;
  price: string;
  sale_price: string;
};

function normalizePackDrafts(rows: PackDraft[]): PackPriceEntry[] {
  return rows
    .map((r) => ({
      pack: r.pack.trim(),
      price: r.price.trim() === "" ? 0 : Number(r.price),
      sale_price: r.sale_price.trim() ? Number(r.sale_price) : null,
    }))
    .filter((r) => r.pack !== "");
}
type Form = {
  name: string;
  brand: string;
  category: string;
  pack_size: string;
  potency: string;
  regular_price: string;
  sale_price: string;
  sale_ends_at: string;
  marg_code: string;
  stock_status: StockStatus;
  image_url: string;
  description_en: string;
  description_mr: string;
};

const blank: Form = {
  name: "",
  brand: "",
  category: "",
  pack_size: "",
  potency: "",
  regular_price: "",
  sale_price: "",
  sale_ends_at: "",
  marg_code: "",
  stock_status: "in_stock",
  image_url: "",
  description_en: "",
  description_mr: "",
};

type Orig = { sale_price: number | null; sale_ends_at: string | null };

type PendingPhoto = {
  compressed: CompressedImage;
  previewUrl: string;
  sizeKb: number;
};

const pad = (n: number) => String(n).padStart(2, "0");
const time = (s: string | null) => (s ? new Date(s).getTime() : null);

function toLocalInput(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function friendly(message: string) {
  if (message.includes("products_marg_code_key"))
    return "That Marg item code is already used by another product.";
  if (message.includes("products_sale_pair"))
    return "Add both a sale price and an end time, or neither.";
  if (message.includes("products_sale_lower"))
    return "The sale price must be lower than the regular price.";
  if (message.includes("products_name_not_blank"))
    return "The product name cannot be empty.";
  if (
    message.includes("description_en") ||
    message.includes("description_mr")
  )
    return "Run the product_descriptions migration first.";
  if (message.includes("pack_prices"))
    return "Run the 20261217_pack_prices.sql migration first.";
  return message;
}

function isMissingDescColumn(message: string) {
  return (
    message.includes("description_en") || message.includes("description_mr")
  );
}

export default function ProductEditor({ productId }: { productId?: number }) {
  const router = useRouter();
  const isNew = productId === undefined;
  const [f, setF] = useState<Form>(blank);
  const [orig, setOrig] = useState<Orig | null>(null);
  const [origImageUrl, setOrigImageUrl] = useState<string | null>(null);
  const [pendingPhoto, setPendingPhoto] = useState<PendingPhoto | null>(null);
  const [hasDescCols, setHasDescCols] = useState(true);
  const [hasPackPricesCol, setHasPackPricesCol] = useState(true);
  const [packRows, setPackRows] = useState<PackDraft[]>([]);
  const [loaded, setLoaded] = useState(isNew);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [brands, setBrands] = useState<string[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preparingPhoto, setPreparingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [showLink, setShowLink] = useState(false);
  const [binOpen, setBinOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const previewUrlRef = useRef<string | null>(null);

  useEffect(() => {
    previewUrlRef.current = pendingPhoto?.previewUrl ?? null;
  }, [pendingPhoto]);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    };
  }, []);

  const set = <K extends keyof Form>(key: K, value: Form[K]) =>
    setF((p) => ({ ...p, [key]: value }));

  useEffect(() => {
    supabase
      .from("product_brands")
      .select("brand")
      .order("brand")
      .then(({ data }) =>
        setBrands((data ?? []).map((r) => r.brand as string)),
      );
    supabase
      .from("product_categories")
      .select("category")
      .order("category")
      .then(({ data }) =>
        setCategories((data ?? []).map((r) => r.category as string)),
      );
  }, []);

  useEffect(() => {
    if (productId === undefined) return;
    if (!Number.isFinite(productId)) {
      queueMicrotask(() => setLoadError("Product not found."));
      return;
    }
    let cancelled = false;
    supabase
      .from("products")
      .select("*")
      .eq("id", productId)
      .single()
      .then(({ data, error: err }) => {
        if (cancelled) return;
        if (err || !data) {
          setLoadError("Product not found.");
          return;
        }
        setOrig({
          sale_price: data.sale_price,
          sale_ends_at: data.sale_ends_at,
        });
        setOrigImageUrl(data.image_url ?? null);
        setHasDescCols("description_en" in data && "description_mr" in data);
        setHasPackPricesCol("pack_prices" in data);
        const existingPacks = parsePackPrices(
          (data as Record<string, unknown>).pack_prices,
        );
        if (existingPacks.length > 0) {
          setPackRows(
            existingPacks.map((p) => ({
              pack: p.pack,
              price: String(p.price),
              sale_price: p.sale_price == null ? "" : String(p.sale_price),
            })),
          );
        } else {
          const splitLabels = splitPackLabels(data.pack_size);
          if (splitLabels.length > 1) {
            const basePriceStr =
              data.regular_price && Number(data.regular_price) > 0
                ? String(data.regular_price)
                : "";
            setPackRows(
              splitLabels.map((label) => ({
                pack: label,
                price: basePriceStr,
                sale_price: "",
              })),
            );
          } else {
            setPackRows([]);
          }
        }
        setF({
          name: data.name ?? "",
          brand: data.brand ?? "",
          category: data.category ?? "",
          pack_size: data.pack_size ?? "",
          potency: data.potency ?? "",
          regular_price:
            data.regular_price === null ? "" : String(data.regular_price),
          sale_price: data.sale_price === null ? "" : String(data.sale_price),
          sale_ends_at: toLocalInput(data.sale_ends_at),
          marg_code: data.marg_code ?? "",
          stock_status: resolveStockStatus(
            data.in_stock,
            data.stock_status,
            data.stock_qty,
          ),
          image_url: data.image_url ?? "",
          description_en: data.description_en ?? "",
          description_mr: data.description_mr ?? "",
        });
        setLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, [productId]);

  function clearPendingPhoto() {
    setPendingPhoto((cur) => {
      if (cur) URL.revokeObjectURL(cur.previewUrl);
      return null;
    });
  }

  async function onPick(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const problem = validateImageFile(file);
    if (problem) {
      setPhotoError(problem);
      return;
    }
    setPreparingPhoto(true);
    setPhotoError(null);
    try {
      const compressed = await compressProductImage(file);
      const previewUrl = URL.createObjectURL(compressed.blob);
      setPendingPhoto((prev) => {
        if (prev) URL.revokeObjectURL(prev.previewUrl);
        return {
          compressed,
          previewUrl,
          sizeKb: Math.max(1, Math.round(compressed.blob.size / 1024)),
        };
      });
    } catch (err) {
      setPhotoError(
        err instanceof Error
          ? err.message
          : "Could not process the image. Please try another file.",
      );
    } finally {
      setPreparingPhoto(false);
    }
  }

  function addPackRow() {
    if (packRows.length === 0) {
      setPackRows([
        {
          pack: f.pack_size.trim() || "Pack 1",
          price: f.regular_price.trim() || "",
          sale_price: f.sale_price.trim() || "",
        },
        { pack: "", price: "", sale_price: "" },
      ]);
      return;
    }
    setPackRows((prev) => [...prev, { pack: "", price: "", sale_price: "" }]);
  }

  function updatePackRow(index: number, patch: Partial<PackDraft>) {
    setPackRows((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, ...patch } : row)),
    );
  }

  function removePackRow(index: number) {
    setPackRows((prev) => {
      const next = prev.filter((_, idx) => idx !== index);
      if (next.length <= 1) {
        const lone = next[0];
        if (lone) {
          setF((p) => ({
            ...p,
            pack_size: lone.pack,
            regular_price: lone.price || "0",
            sale_price: lone.sale_price,
          }));
        }
        return [];
      }
      return next;
    });
  }

  function validate(): string | null {
    if (!f.name.trim()) return "Enter the product name.";
    if (!f.brand.trim()) return "Enter the brand.";
    if (!f.category.trim()) return "Enter the category.";

    if (packRows.length > 0) {
      const seenPacks = new Set<string>();
      let hasAnySale = false;
      let anySaleChanged = false;
      for (let i = 0; i < packRows.length; i += 1) {
        const row = packRows[i];
        const label = row.pack.trim();
        if (!label) return `Enter the pack size name on row ${i + 1}.`;
        const lower = label.toLowerCase();
        if (seenPacks.has(lower)) {
          return `Duplicate pack size "${label}". Each pack must be unique.`;
        }
        seenPacks.add(lower);

        const pVal = row.price.trim() === "" ? 0 : Number(row.price);
        if (!Number.isFinite(pVal) || pVal < 0) {
          return `Enter a valid regular price for ${label}.`;
        }
        if (row.sale_price.trim()) {
          hasAnySale = true;
          const sp = Number(row.sale_price);
          if (!Number.isFinite(sp) || sp < 0) {
            return `Enter a valid sale price for ${label}.`;
          }
          if (sp >= pVal) {
            return `Sale price for ${label} must be lower than its regular price.`;
          }
          anySaleChanged = true;
        }
      }
      if (hasAnySale) {
        if (!f.sale_ends_at) return "Choose when the sale ends.";
        const end = new Date(f.sale_ends_at).getTime();
        const endChanged = end !== time(orig?.sale_ends_at ?? null);
        if ((isNew || anySaleChanged || endChanged) && end <= Date.now()) {
          return "The sale end time must be in the future.";
        }
      }
      return null;
    }

    const price = Number(f.regular_price);
    if (f.regular_price.trim() === "" || !Number.isFinite(price) || price < 0)
      return "Enter a valid regular price.";
    if (f.sale_price.trim()) {
      const sp = Number(f.sale_price);
      if (!Number.isFinite(sp) || sp < 0) return "Enter a valid sale price.";
      if (sp >= price)
        return "The sale price must be lower than the regular price.";
      if (!f.sale_ends_at) return "Choose when the sale ends.";
      const end = new Date(f.sale_ends_at).getTime();
      const changed =
        isNew ||
        sp !== orig?.sale_price ||
        end !== time(orig?.sale_ends_at ?? null);
      if (changed && end <= Date.now())
        return "The sale end time must be in the future.";
    }
    return null;
  }

  async function save() {
    setError(null);
    setSaved(false);
    const problem = validate();
    if (problem) {
      setError(problem);
      return;
    }
    setSaving(true);
    setPhotoError(null);

    let uploadedPath: string | null = null;
    let uploadedUrl: string | null = null;
    if (pendingPhoto) {
      try {
        const res = await uploadProductImage(
          supabase,
          productId,
          pendingPhoto.compressed,
        );
        uploadedPath = res.path;
        uploadedUrl = res.publicUrl;
      } catch (err) {
        setSaving(false);
        setError(
          err instanceof Error
            ? `Photo upload failed: ${err.message}`
            : "Photo upload failed. Please try again.",
        );
        return;
      }
    }

    const finalImageUrl = uploadedUrl ?? (f.image_url.trim() || null);
    const useMultiPack = packRows.length > 0;
    const normalizedPacks = useMultiPack ? normalizePackDrafts(packRows) : [];
    const positivePackPrices = normalizedPacks
      .map((p) => p.price)
      .filter((n) => n > 0);
    const derivedRegularPrice = useMultiPack
      ? positivePackPrices.length > 0
        ? Math.min(...positivePackPrices)
        : 0
      : Number(f.regular_price);
    const firstPackWithSale = useMultiPack
      ? normalizedPacks.find(
          (p) => p.sale_price !== null && p.sale_price !== undefined,
        )
      : undefined;
    const salePrice = useMultiPack
      ? (firstPackWithSale?.sale_price ?? null)
      : f.sale_price.trim()
        ? Number(f.sale_price)
        : null;
    const derivedPackSize = useMultiPack
      ? normalizedPacks.map((p) => p.pack).join(" / ") || null
      : f.pack_size.trim() || null;
    const hasSale = useMultiPack
      ? normalizedPacks.some(
          (p) => p.sale_price !== null && p.sale_price !== undefined,
        )
      : salePrice !== null;
    const saleEnd =
      hasSale && f.sale_ends_at ? new Date(f.sale_ends_at).toISOString() : null;
    const descEn = f.description_en.trim() || null;
    const descMr = f.description_mr.trim() || null;
    const hasDescInput = descEn !== null || descMr !== null;

    const payload: Record<string, unknown> = {
      name: f.name.trim(),
      brand: f.brand.trim(),
      category: f.category.trim(),
      pack_size: derivedPackSize,
      potency: f.potency.trim() || null,
      regular_price: derivedRegularPrice,
      sale_price: salePrice,
      sale_ends_at: saleEnd,
      stock_status: f.stock_status,
      stock_qty:
        f.stock_status === "out_of_stock"
          ? 0
          : f.stock_status === "low_stock"
            ? 1
            : null,
      marg_code: f.marg_code.trim() || null,
      in_stock: f.stock_status !== "out_of_stock",
      image_url: finalImageUrl,
    };

    if (hasPackPricesCol || useMultiPack) {
      payload.pack_prices = normalizedPacks;
    }

    if (hasDescCols || hasDescInput) {
      payload.description_en = descEn;
      payload.description_mr = descMr;
    }

    if (isNew) {
      let { error: err } = await supabase.from("products").insert(payload);
      if (err && isMissingStockStatusError(err.message)) {
        if (!useMultiPack && isMissingPackPricesError(err.message)) {
          delete payload.pack_prices;
        }
        if (err.message.includes("stock_status")) {
          delete payload.stock_status;
        }
        ({ error: err } = await supabase.from("products").insert(payload));
      }
      if (err && isMissingDescColumn(err.message) && !hasDescInput) {
        delete payload.description_en;
        delete payload.description_mr;
        ({ error: err } = await supabase.from("products").insert(payload));
      }
      if (err) {
        if (uploadedPath) await deleteProductImageByPath(supabase, uploadedPath);
        setSaving(false);
        setError(friendly(err.message));
        return;
      }
      clearPendingPhoto();
      await refreshCatalogFacets().catch(() => {});
      setSaving(false);
      router.push("/admin/products");
      return;
    }

    // A hand-edited sale no longer belongs to a named offer
    if (
      salePrice !== (orig?.sale_price ?? null) ||
      time(saleEnd) !== time(orig?.sale_ends_at ?? null)
    ) {
      payload.sale_id = null;
    }
    let { error: err } = await supabase
      .from("products")
      .update(payload)
      .eq("id", productId);
    if (err && isMissingStockStatusError(err.message)) {
      if (!useMultiPack && isMissingPackPricesError(err.message)) {
        delete payload.pack_prices;
      }
      if (err.message.includes("stock_status")) {
        delete payload.stock_status;
      }
      ({ error: err } = await supabase
        .from("products")
        .update(payload)
        .eq("id", productId));
    }
    if (err && isMissingDescColumn(err.message) && !hasDescInput) {
      delete payload.description_en;
      delete payload.description_mr;
      ({ error: err } = await supabase
        .from("products")
        .update(payload)
        .eq("id", productId));
    }
    if (err) {
      if (uploadedPath) await deleteProductImageByPath(supabase, uploadedPath);
      setSaving(false);
      setError(friendly(err.message));
      return;
    }

    // Only delete the old Storage file after the database update succeeds
    if (origImageUrl && origImageUrl !== finalImageUrl) {
      await deleteProductImageByUrl(supabase, origImageUrl);
    }

    clearPendingPhoto();
    await refreshCatalogFacets().catch(() => {});
    setOrigImageUrl(finalImageUrl);
    set("image_url", finalImageUrl ?? "");
    setOrig({ sale_price: salePrice, sale_ends_at: saleEnd });
    setSaving(false);
    setSaved(true);
  }

  async function moveToBin() {
    setSaving(true);
    const { error: err } = await supabase
      .from("products")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", productId);
    setSaving(false);
    setBinOpen(false);
    if (err) {
      setError(err.message);
      return;
    }
    await refreshCatalogFacets().catch(() => {});
    router.push("/admin/products");
  }

  if (loadError) {
    return (
      <>
        <PageHeader
          title="Product"
          back={{ href: "/admin/products", label: "All products" }}
        />
        <Alert tone="error">{loadError}</Alert>
      </>
    );
  }

  if (!loaded) {
    return (
      <>
        <PageHeader
          title="Edit product"
          back={{ href: "/admin/products", label: "All products" }}
        />
        <div className="h-96 animate-pulse rounded-xl bg-stone-200" />
      </>
    );
  }

  return (
    <>
      <PageHeader
        title={isNew ? "Add product" : "Edit product"}
        subtitle={isNew ? "Create a new item in the catalogue" : f.name}
        back={{ href: "/admin/products", label: "All products" }}
        actions={
          !isNew && (
            <button
              type="button"
              className={btn.dangerOutline}
              onClick={() => setBinOpen(true)}
            >
              <Icon name="trash" className="size-3.5" /> Move to bin
            </button>
          )
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-6">
          <Card title="Product details">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Field label="Name" required>
                  <input
                    className={field}
                    value={f.name}
                    onChange={(e) => set("name", e.target.value)}
                    maxLength={120}
                  />
                </Field>
              </div>
              <Field label="Brand" required>
                <input
                  className={field}
                  list="brand-options"
                  value={f.brand}
                  onChange={(e) => set("brand", e.target.value)}
                  maxLength={60}
                />
                <datalist id="brand-options">
                  {brands.map((b) => (
                    <option key={b} value={b} />
                  ))}
                </datalist>
              </Field>
              <Field label="Category" required>
                <input
                  className={field}
                  list="category-options"
                  value={f.category}
                  onChange={(e) => set("category", e.target.value)}
                  maxLength={60}
                />
                <datalist id="category-options">
                  {categories.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </Field>
              <Field label="Potency" hint="For example 30C, 200C, Q, 6X">
                <input
                  className={field}
                  value={f.potency}
                  onChange={(e) => set("potency", e.target.value)}
                  maxLength={20}
                />
              </Field>
              <Field
                label="Pack size"
                hint={
                  packRows.length > 0
                    ? "Auto-synced from pack prices below"
                    : "For example 30 ml, 25 g"
                }
              >
                <input
                  className={field}
                  value={
                    packRows.length > 0
                      ? packRows
                          .map((r) => r.pack.trim())
                          .filter(Boolean)
                          .join(" / ")
                      : f.pack_size
                  }
                  onChange={(e) => set("pack_size", e.target.value)}
                  disabled={packRows.length > 0}
                  maxLength={80}
                />
              </Field>
            </div>
          </Card>

          <Card
            title="Descriptions"
            description="Optional factual summary shown on the product page (source substance, form, pack and brand — no disease or treatment claims)"
          >
            <div className="space-y-4">
              <Field label="Description (English)">
                <textarea
                  className={field}
                  rows={3}
                  value={f.description_en}
                  onChange={(e) => set("description_en", e.target.value)}
                  maxLength={600}
                  placeholder="Factual description of source substance, preparation form, pack size and brand."
                />
              </Field>
              <Field label="Description (Marathi)">
                <textarea
                  className={field}
                  rows={3}
                  value={f.description_mr}
                  onChange={(e) => set("description_mr", e.target.value)}
                  maxLength={600}
                  placeholder="मूळ घटक, स्वरूप, पॅक आकार आणि कंपनीबद्दल वस्तुनिष्ठ माहिती."
                />
              </Field>
            </div>
          </Card>

          <Card
            title="Pricing, pack sizes and offer"
            description="Set one price for a single pack, or add separate prices for each pack size (e.g. 60 ml, 115 ml, 500 ml)"
          >
            {packRows.length > 0 ? (
              <div className="space-y-4">
                <div className="space-y-2.5">
                  {packRows.map((row, index) => (
                    <div
                      key={index}
                      className="grid gap-3 rounded-lg border border-stone-200 bg-stone-50/70 p-3 sm:grid-cols-[1.2fr_1fr_1fr_auto] sm:items-end"
                    >
                      <Field label={index === 0 ? "Pack size *" : "Pack size"}>
                        <input
                          className={field}
                          placeholder="e.g. 60 ml"
                          value={row.pack}
                          onChange={(e) =>
                            updatePackRow(index, { pack: e.target.value })
                          }
                          maxLength={40}
                        />
                      </Field>
                      <Field label="Regular price (₹)">
                        <input
                          className={field}
                          inputMode="decimal"
                          placeholder="0"
                          value={row.price}
                          onChange={(e) =>
                            updatePackRow(index, {
                              price: e.target.value.replace(/[^\d.]/g, ""),
                            })
                          }
                        />
                      </Field>
                      <Field label="Sale price (₹)">
                        <input
                          className={field}
                          inputMode="decimal"
                          placeholder="Optional"
                          value={row.sale_price}
                          onChange={(e) =>
                            updatePackRow(index, {
                              sale_price: e.target.value.replace(/[^\d.]/g, ""),
                            })
                          }
                        />
                      </Field>
                      <button
                        type="button"
                        onClick={() => removePackRow(index)}
                        className={btn.dangerOutline}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={addPackRow}
                    className={btn.secondary}
                  >
                    + Add another pack size
                  </button>
                  <div className="w-full sm:w-64">
                    <Field label="Sale ends (if any pack is on sale)">
                      <input
                        className={field}
                        type="datetime-local"
                        value={f.sale_ends_at}
                        onChange={(e) => set("sale_ends_at", e.target.value)}
                        disabled={!packRows.some((r) => r.sale_price.trim())}
                      />
                    </Field>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-3">
                  <Field label="Regular price (₹)" required>
                    <input
                      className={field}
                      inputMode="decimal"
                      value={f.regular_price}
                      onChange={(e) =>
                        set(
                          "regular_price",
                          e.target.value.replace(/[^\d.]/g, ""),
                        )
                      }
                    />
                  </Field>
                  <Field label="Sale price (₹)">
                    <input
                      className={field}
                      inputMode="decimal"
                      value={f.sale_price}
                      onChange={(e) =>
                        set(
                          "sale_price",
                          e.target.value.replace(/[^\d.]/g, ""),
                        )
                      }
                    />
                  </Field>
                  <Field label="Sale ends">
                    <input
                      className={field}
                      type="datetime-local"
                      value={f.sale_ends_at}
                      onChange={(e) => set("sale_ends_at", e.target.value)}
                      disabled={!f.sale_price.trim()}
                    />
                  </Field>
                </div>
                <div>
                  <button
                    type="button"
                    onClick={addPackRow}
                    className={btn.secondary}
                  >
                    + Add different prices for multiple pack sizes
                  </button>
                </div>
              </div>
            )}
          </Card>

          <Card
            title="Inventory"
            description="Choose one of three availability states shown to customers"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Stock status">
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      ["in_stock", "In stock", "border-emerald-600 bg-emerald-50 text-emerald-800"],
                      ["low_stock", "Low stock", "border-amber-500 bg-amber-50 text-amber-800"],
                      ["out_of_stock", "Out of stock", "border-rose-500 bg-rose-50 text-rose-800"],
                    ] as const
                  ).map(([val, label, activeCls]) => {
                    const active = f.stock_status === val;
                    return (
                      <button
                        key={val}
                        type="button"
                        onClick={() => set("stock_status", val)}
                        aria-pressed={active}
                        className={`rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                          active
                            ? activeCls
                            : "border-stone-300 bg-white text-stone-700 hover:bg-stone-50"
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </Field>
              <Field
                label="Marg item code"
                hint="Used later to match this product with Marg"
              >
                <input
                  className={field}
                  value={f.marg_code}
                  onChange={(e) => set("marg_code", e.target.value)}
                  maxLength={60}
                />
              </Field>
            </div>
          </Card>
        </div>

        <div className="space-y-6 lg:sticky lg:top-6 lg:self-start">
          <Card
            title="Photo"
            description="JPG, PNG, or WebP up to 10 MB. Resized to max 800 px and compressed under 150 KB before upload."
          >
            <div className="flex aspect-square items-center justify-center overflow-hidden rounded-lg border border-dashed border-stone-300 bg-stone-50">
              {pendingPhoto?.previewUrl || f.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={pendingPhoto?.previewUrl || f.image_url}
                  alt={f.name || "Product photo preview"}
                  className="size-full object-contain p-2"
                />
              ) : (
                <div className="text-center text-stone-400">
                  <Icon name="image" className="mx-auto size-8" />
                  <p className="mt-1 text-xs">No photo yet</p>
                </div>
              )}
            </div>
            {pendingPhoto && (
              <p className="mt-2 text-xs font-medium text-brand-700">
                Compressed ({pendingPhoto.sizeKb} KB). Save changes to upload.
              </p>
            )}
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
              className="hidden"
              onChange={onPick}
            />
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                className={btn.secondary}
                onClick={() => fileRef.current?.click()}
                disabled={preparingPhoto || saving}
              >
                <Icon name="upload" className="size-4" />{" "}
                {preparingPhoto
                  ? "Compressing…"
                  : pendingPhoto || f.image_url
                    ? "Replace photo"
                    : "Upload photo"}
              </button>
              {(pendingPhoto || f.image_url) && (
                <button
                  type="button"
                  className={btn.small}
                  onClick={() => {
                    clearPendingPhoto();
                    set("image_url", "");
                    setPhotoError(null);
                  }}
                  disabled={preparingPhoto || saving}
                >
                  Remove
                </button>
              )}
            </div>
            {photoError && (
              <div className="mt-3">
                <Alert tone="error">{photoError}</Alert>
              </div>
            )}
            <button
              type="button"
              className="mt-3 text-xs font-medium text-stone-500 underline"
              onClick={() => setShowLink((s) => !s)}
            >
              {showLink ? "Hide image link" : "Use an image link instead"}
            </button>
            {showLink && (
              <div className="mt-2">
                <input
                  className={field}
                  placeholder="https://…"
                  value={f.image_url}
                  onChange={(e) => {
                    clearPendingPhoto();
                    set("image_url", e.target.value);
                  }}
                />
              </div>
            )}
          </Card>

          <Card>
            {error && (
              <div className="mb-4">
                <Alert tone="error">{error}</Alert>
              </div>
            )}
            {saved && (
              <div className="mb-4">
                <Alert tone="success">
                  Saved. The website now shows these details.
                </Alert>
              </div>
            )}
            <div className="flex gap-3">
              <button
                type="button"
                className={`${btn.primary} flex-1`}
                onClick={save}
                disabled={saving || preparingPhoto}
              >
                {saving ? "Saving…" : isNew ? "Add product" : "Save changes"}
              </button>
              <button
                type="button"
                className={btn.secondary}
                onClick={() => router.push("/admin/products")}
              >
                {saved ? "Back" : "Cancel"}
              </button>
            </div>
          </Card>
        </div>
      </div>

      <Confirm
        open={binOpen}
        title="Move to the recycle bin?"
        message={
          <>
            The product will disappear from the website. You can restore it
            later.
          </>
        }
        confirmLabel="Move to bin"
        tone="danger"
        busy={saving}
        onConfirm={moveToBin}
        onCancel={() => setBinOpen(false)}
      />
    </>
  );
}
