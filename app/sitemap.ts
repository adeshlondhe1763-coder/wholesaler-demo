import { connection } from "next/server";
import type { MetadataRoute } from "next";
import { getSiteUrl } from "../lib/siteUrl";
import { getCachedSitemapProductIds } from "../lib/catalogCache";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();

  const siteUrl = getSiteUrl();
  const urls: MetadataRoute.Sitemap = [
    { url: siteUrl.toString() },
    { url: new URL("/products", siteUrl).toString() },
    { url: new URL("/contact", siteUrl).toString() },
  ];

  const productIds = await getCachedSitemapProductIds();
  for (const id of productIds) {
    urls.push({ url: new URL(`/products/${id}`, siteUrl).toString() });
  }

  return urls;
}
