import { cacheLife, cacheTag } from "next/cache";
import { supabase } from "./supabase";

export type ShopSettings = {
  show_prices: boolean;
  whatsapp_number: string | null;
  sale_banner: string | null;
  sale_banner_on: boolean;
};

export async function getCachedSettings(): Promise<ShopSettings> {
  "use cache";
  cacheLife("minutes");
  cacheTag("settings");

  const { data, error } = await supabase
    .from("settings")
    .select("show_prices, whatsapp_number, sale_banner, sale_banner_on")
    .eq("id", 1)
    .single();

  if (error || !data) {
    throw new Error(`Unable to load settings: ${error?.message ?? "no row"}`);
  }

  return {
    show_prices: data.show_prices as boolean,
    whatsapp_number: (data.whatsapp_number as string | null) ?? null,
    sale_banner: (data.sale_banner as string | null) ?? null,
    sale_banner_on: Boolean(data.sale_banner_on),
  };
}

export async function getCachedBrands(): Promise<string[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog-brands");

  const { data, error } = await supabase
    .from("product_brands")
    .select("brand")
    .order("brand");

  if (error) {
    throw new Error(`Unable to load product brands: ${error.message}`);
  }

  return (data ?? [])
    .map((r) => r.brand)
    .filter((b): b is string => typeof b === "string" && b.length > 0);
}

export async function getCachedCategories(): Promise<string[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog-categories");

  const { data, error } = await supabase
    .from("product_categories")
    .select("category")
    .order("category");

  if (error) {
    throw new Error(`Unable to load product categories: ${error.message}`);
  }

  return (data ?? [])
    .map((r) => r.category)
    .filter((c): c is string => typeof c === "string" && c.length > 0);
}
