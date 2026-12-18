import { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import ProductDetailClient, {
  type ProductDetailItem,
} from "../../../components/ProductDetailClient";
import {
  getCachedProductById,
  getCachedProductSiblings,
  getCachedSettings,
} from "../../../lib/catalogCache";
import { shop } from "../../../lib/shop";

export const instant = false;

function parseId(raw: string): number | null {
  if (!/^\d+$/.test(raw)) return null;
  const n = Number(raw);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}

const getProduct = cache(async (rawId: string) => {
  const id = parseId(rawId);
  if (id === null) return null;
  const product = await getCachedProductById(id);
  return product as ProductDetailItem | null;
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
      robots: { index: false, follow: false },
    };
  }

  const spec = product.pack_size;
  const title = spec ? `${product.name} (${spec})` : product.name;
  const details = [
    product.name,
    product.pack_size,
    product.brand ? `by ${product.brand}` : null,
    product.category ? `in ${product.category}` : null,
  ]
    .filter(Boolean)
    .join(" ");

  const description = `${details}. Order on WhatsApp from ${shop.name}.`;
  const canonical = `/products/${product.id}`;
  const image = product.image_url
    ? [{ url: product.image_url, alt: title }]
    : undefined;

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title,
      description,
      url: canonical,
      type: "website",
      images: image,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: image?.map(({ url }) => url),
    },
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

  const [settings, siblingRowsFromCache] = await Promise.all([
    getCachedSettings(),
    getCachedProductSiblings(product.id, product.brand, product.name),
  ]);
  const siblingRows =
    siblingRowsFromCache && siblingRowsFromCache.length > 1
      ? (siblingRowsFromCache as unknown as ProductDetailItem[])
      : [product];

  const variants = siblingRows.some((r) => r.id === product.id)
    ? siblingRows
    : [product];

  return (
    <ProductDetailClient
      key={product.id}
      initialId={product.id}
      variants={variants}
      showPrices={settings.show_prices}
      whatsappNumber={settings.whatsapp_number}
      saleBanner={settings.sale_banner}
      saleBannerOn={settings.sale_banner_on}
      nowMs={nowMs}
    />
  );
}
