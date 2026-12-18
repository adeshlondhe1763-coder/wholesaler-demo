import { cacheLife, cacheTag } from "next/cache";
import type { MetadataRoute } from "next";
import { getSiteUrl } from "../lib/siteUrl";
import { supabase } from "../lib/supabase";

const pageSize = 1000;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog-products");

  const siteUrl = getSiteUrl();
  const urls: MetadataRoute.Sitemap = [
    { url: siteUrl.toString() },
    { url: new URL("/products", siteUrl).toString() },
    { url: new URL("/contact", siteUrl).toString() },
  ];

  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await supabase
      .from("products")
      .select("id")
      .is("deleted_at", null)
      .order("id", { ascending: true })
      .range(offset, offset + pageSize - 1);

    if (error) {
      throw new Error(`Unable to build product sitemap: ${error.message}`);
    }

    const products = data ?? [];
    for (const product of products) {
      urls.push({
        url: new URL(`/products/${product.id}`, siteUrl).toString(),
      });
    }

    if (products.length < pageSize) break;
  }

  return urls;
}
