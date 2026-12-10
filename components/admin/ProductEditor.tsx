"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";
import Confirm from "./Confirm";
import { Alert, Card, Field, Icon, PageHeader, Toggle, btn, field } from "./ui";

type Form = {
  name: string;
  brand: string;
  category: string;
  pack_size: string;
  potency: string;
  regular_price: string;
  sale_price: string;
  sale_ends_at: string;
  stock_qty: string;
  marg_code: string;
  in_stock: boolean;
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
  stock_qty: "",
  marg_code: "",
  in_stock: true,
  image_url: "",
  description_en: "",
  description_mr: "",
};

type Orig = { sale_price: number | null; sale_ends_at: string | null };

const pad = (n: number) => String(n).padStart(2, "0");
const time = (s: string | null) => (s ? new Date(s).getTime() : null);

function toLocalInput(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

async function resizeToWebp(file: File, maxWidth = 900): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxWidth / bitmap.width);
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("This browser cannot process images.");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(bitmap, 0, 0, w, h);
  const blob: Blob | null = await new Promise((resolve) =>
    canvas.toBlob(resolve, "image/webp", 0.82),
  );
  if (!blob) throw new Error("Could not convert the image.");
  return blob;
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
  const [hasDescCols, setHasDescCols] = useState(true);
  const [loaded, setLoaded] = useState(isNew);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [brands, setBrands] = useState<string[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [showLink, setShowLink] = useState(false);
  const [binOpen, setBinOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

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
        setHasDescCols("description_en" in data && "description_mr" in data);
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
          stock_qty:
            data.stock_qty === null || data.stock_qty === undefined
              ? ""
              : String(data.stock_qty),
          marg_code: data.marg_code ?? "",
          in_stock: data.in_stock !== false,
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

  async function onPick(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setPhotoError("Please choose an image file.");
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      setPhotoError("That file is larger than 12 MB.");
      return;
    }
    setUploading(true);
    setPhotoError(null);
    try {
      const blob = await resizeToWebp(file);
      const path = `products/${crypto.randomUUID()}.webp`;
      const { error: upErr } = await supabase.storage
        .from("product-images")
        .upload(path, blob, {
          contentType: "image/webp",
          cacheControl: "31536000",
        });
      if (upErr) throw upErr;
      const { data } = supabase.storage
        .from("product-images")
        .getPublicUrl(path);
      set("image_url", data.publicUrl);
    } catch (err) {
      setPhotoError(
        err instanceof Error
          ? err.message
          : "The upload failed. Please try again.",
      );
    } finally {
      setUploading(false);
    }
  }

  function validate(): string | null {
    if (!f.name.trim()) return "Enter the product name.";
    if (!f.brand.trim()) return "Enter the brand.";
    if (!f.category.trim()) return "Enter the category.";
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
    if (f.stock_qty.trim()) {
      const q = Number(f.stock_qty);
      if (!Number.isInteger(q) || q < 0)
        return "Stock must be a whole number, 0 or more.";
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
    const salePrice = f.sale_price.trim() ? Number(f.sale_price) : null;
    const saleEnd =
      salePrice !== null && f.sale_ends_at
        ? new Date(f.sale_ends_at).toISOString()
        : null;
    const descEn = f.description_en.trim() || null;
    const descMr = f.description_mr.trim() || null;
    const hasDescInput = descEn !== null || descMr !== null;

    const payload: Record<string, unknown> = {
      name: f.name.trim(),
      brand: f.brand.trim(),
      category: f.category.trim(),
      pack_size: f.pack_size.trim() || null,
      potency: f.potency.trim() || null,
      regular_price: Number(f.regular_price),
      sale_price: salePrice,
      sale_ends_at: saleEnd,
      stock_qty: f.stock_qty.trim() ? Math.floor(Number(f.stock_qty)) : null,
      marg_code: f.marg_code.trim() || null,
      in_stock: f.in_stock,
      image_url: f.image_url.trim() || null,
    };

    if (hasDescCols || hasDescInput) {
      payload.description_en = descEn;
      payload.description_mr = descMr;
    }

    if (isNew) {
      let { error: err } = await supabase.from("products").insert(payload);
      if (err && isMissingDescColumn(err.message) && !hasDescInput) {
        delete payload.description_en;
        delete payload.description_mr;
        ({ error: err } = await supabase.from("products").insert(payload));
      }
      setSaving(false);
      if (err) {
        setError(friendly(err.message));
        return;
      }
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
    if (err && isMissingDescColumn(err.message) && !hasDescInput) {
      delete payload.description_en;
      delete payload.description_mr;
      ({ error: err } = await supabase
        .from("products")
        .update(payload)
        .eq("id", productId));
    }
    setSaving(false);
    if (err) {
      setError(friendly(err.message));
      return;
    }
    setOrig({ sale_price: salePrice, sale_ends_at: saleEnd });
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
              <Field label="Pack size" hint="For example 30 ml, 25 g">
                <input
                  className={field}
                  value={f.pack_size}
                  onChange={(e) => set("pack_size", e.target.value)}
                  maxLength={30}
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
            title="Pricing and offer"
            description="Leave the sale fields empty when there is no offer on this product"
          >
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Regular price (₹)" required>
                <input
                  className={field}
                  inputMode="decimal"
                  value={f.regular_price}
                  onChange={(e) =>
                    set("regular_price", e.target.value.replace(/[^\d.]/g, ""))
                  }
                />
              </Field>
              <Field label="Sale price (₹)">
                <input
                  className={field}
                  inputMode="decimal"
                  value={f.sale_price}
                  onChange={(e) =>
                    set("sale_price", e.target.value.replace(/[^\d.]/g, ""))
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
          </Card>

          <Card
            title="Inventory"
            description="When a stock number is entered, availability follows it automatically"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Stock quantity"
                hint="Leave empty if you do not track stock for this item"
              >
                <input
                  className={field}
                  inputMode="numeric"
                  value={f.stock_qty}
                  onChange={(e) =>
                    set(
                      "stock_qty",
                      e.target.value.replace(/\D/g, "").slice(0, 6),
                    )
                  }
                />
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
            <div className="mt-5 flex items-center justify-between rounded-lg bg-stone-50 px-4 py-3">
              <div>
                <p className="text-sm font-medium text-stone-900">
                  Available to order
                </p>
                <p className="text-xs text-stone-500">
                  Turn off to show the product as out of stock
                </p>
              </div>
              <Toggle
                checked={f.in_stock}
                onChange={(v) => set("in_stock", v)}
                label="Available to order"
              />
            </div>
          </Card>
        </div>

        <div className="space-y-6 lg:sticky lg:top-6 lg:self-start">
          <Card
            title="Photo"
            description="A plain background works best. It is resized automatically."
          >
            <div className="flex aspect-4/3 items-center justify-center overflow-hidden rounded-lg border border-dashed border-stone-300 bg-stone-50">
              {f.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={f.image_url}
                  alt=""
                  className="size-full object-contain p-2"
                />
              ) : (
                <div className="text-center text-stone-400">
                  <Icon name="image" className="mx-auto size-8" />
                  <p className="mt-1 text-xs">No photo yet</p>
                </div>
              )}
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={onPick}
            />
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                className={btn.secondary}
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
              >
                <Icon name="upload" className="size-4" />{" "}
                {uploading
                  ? "Uploading…"
                  : f.image_url
                    ? "Replace photo"
                    : "Upload photo"}
              </button>
              {f.image_url && (
                <button
                  type="button"
                  className={btn.small}
                  onClick={() => set("image_url", "")}
                  disabled={uploading}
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
                  onChange={(e) => set("image_url", e.target.value)}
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
                disabled={saving || uploading}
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
