import { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import ProductDetailClient, {
  type ProductDetailItem,
} from "../../../components/ProductDetailClient";
import {
  normalizeMedicineKey,
  type MedicineInfoRow,
} from "../../../lib/medicineInfo";
import { shop } from "../../../lib/shop";
import { supabase } from "../../../lib/supabase";

export const instant = false;

const cols =
  "id, name, brand, category, pack_size, potency, regular_price, sale_price, sale_ends_at, in_stock, image_url, stock_qty, stock_updated_at";

function parseId(raw: string): number | null {
  if (!/^\d+$/.test(raw)) return null;
  const n = Number(raw);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}

const getProduct = cache(async (rawId: string) => {
  const id = parseId(rawId);
  if (id === null) return null;
  const { data, error } = await supabase
    .from("products")
    .select(cols)
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();
  if (error || !data) return null;
  return data as ProductDetailItem;
});

const getMedicineInfo = cache(async (name: string) => {
  const key = normalizeMedicineKey(name);
  if (!key) return null;
  try {
    const { data, error } = await supabase
      .from("medicine_info")
      .select(
        "id, name_key, source_substance_en, source_substance_mr, form_en, form_mr, about_en, about_mr, status",
      )
      .eq("name_key", key)
      .eq("status", "approved")
      .maybeSingle();
    if (error || !data) return null;
    return data as MedicineInfoRow;
  } catch {
    return null;
  }
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const product = await getProduct(id);

  if (!product) {
    return {
      title: "Product not found",
      description: `This medicine could not be found at ${shop.name}.`,
    };
  }

  const spec = [product.potency, product.pack_size].filter(Boolean).join(" · ");
  const title = spec ? `${product.name} (${spec})` : product.name;
  const details = [
    product.name,
    product.potency,
    product.pack_size,
    product.brand ? `by ${product.brand}` : null,
    product.category ? `in ${product.category}` : null,
  ]
    .filter(Boolean)
    .join(" ");

  return {
    title,
    description: `${details}. Order on WhatsApp from ${shop.name}.`,
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const nowMs = new Date().getTime();
  const { id } = await params;
  const product = await getProduct(id);
  if (!product) notFound();

  const [settingsRes, siblingsRes, medicineInfo] = await Promise.all([
    supabase
      .from("settings")
      .select("show_prices, sale_banner, sale_banner_on, whatsapp_number")
      .eq("id", 1)
      .single(),
    product.brand
      ? supabase
          .from("products")
          .select(cols)
          .eq("name", product.name)
          .eq("brand", product.brand)
          .is("deleted_at", null)
          .order("id", { ascending: true })
      : Promise.resolve({ data: null, error: null }),
    getMedicineInfo(product.name),
  ]);

  if (settingsRes.error) {
    throw new Error(`Unable to load settings: ${settingsRes.error.message}`);
  }

  const siblingRows =
    !siblingsRes.error && siblingsRes.data && siblingsRes.data.length > 1
      ? (siblingsRes.data as ProductDetailItem[])
      : [product];

  const variants = siblingRows.some((r) => r.id === product.id)
    ? siblingRows
    : [product];

  return (
    <ProductDetailClient
      key={product.id}
      initialId={product.id}
      variants={variants}
      medicineInfo={medicineInfo}
      showPrices={settingsRes.data.show_prices as boolean}
      whatsappNumber={settingsRes.data.whatsapp_number as string | null}
      saleBanner={settingsRes.data.sale_banner as string | null}
      saleBannerOn={Boolean(settingsRes.data.sale_banner_on)}
      nowMs={nowMs}
    />
  );
}
