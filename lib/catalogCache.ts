import { cacheLife, cacheTag } from "next/cache";
import { bestSellerSpecs } from "./bestSellerProducts";
import {
  PRODUCT_CARD_COLS,
  PRODUCT_CARD_COLS_LEGACY,
  isMissingStockStatusError,
} from "./productColumns";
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
  cacheLife("hours");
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
  cacheLife("hours");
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

export async function getCachedHomeProducts(
  saleCutoff: string,
): Promise<{ sale: unknown[]; newest: unknown[]; bestSellers: unknown[] }> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog-products");

  const bestSellerNames = [...new Set(bestSellerSpecs.map(({ name }) => name))];
  const bestSellerBrands = [
    ...new Set(bestSellerSpecs.map(({ brand }) => brand)),
  ];
  const fetchProducts = async (cols: string) =>
    Promise.all([
      supabase
        .from("products")
        .select(cols)
        .is("deleted_at", null)
        .not("sale_price", "is", null)
        .gt("sale_ends_at", saleCutoff)
        .eq("in_stock", true)
        .order("sale_ends_at", { ascending: true })
        .limit(40),
      supabase
        .from("products")
        .select(cols)
        .is("deleted_at", null)
        .eq("in_stock", true)
        .order("created_at", { ascending: false })
        .limit(12),
      supabase
        .from("products")
        .select(cols)
        .is("deleted_at", null)
        .eq("in_stock", true)
        .in("brand", bestSellerBrands)
        .in("name", bestSellerNames),
    ]);

  let [sale, newest, bestSellers] = await fetchProducts(PRODUCT_CARD_COLS);
  if (
    isMissingStockStatusError(sale.error?.message) ||
    isMissingStockStatusError(newest.error?.message) ||
    isMissingStockStatusError(bestSellers.error?.message)
  ) {
    [sale, newest, bestSellers] = await fetchProducts(PRODUCT_CARD_COLS_LEGACY);
  }

  if (sale.error) {
    throw new Error(`Unable to load sale products: ${sale.error.message}`);
  }
  if (newest.error) {
    throw new Error(`Unable to load new products: ${newest.error.message}`);
  }
  if (bestSellers.error) {
    throw new Error(
      `Unable to load best-selling products: ${bestSellers.error.message}`,
    );
  }

  return {
    sale: sale.data ?? [],
    newest: newest.data ?? [],
    bestSellers: bestSellers.data ?? [],
  };
}

export async function getCachedCategoryThumbs(
  categories: string[],
): Promise<Record<string, { image_url: string; name: string; brand: string }>> {
  "use cache";
  cacheLife("hours");
  cacheTag("categories");

  const entries = await Promise.all(
    categories.map(async (cat) => {
      const products = supabase
        .from("products")
        .select("image_url, name, brand")
        .eq("category", cat)
        .is("deleted_at", null)
        .not("image_url", "is", null);
      const candidates =
        cat === "Drops" ? products.eq("name", "Adaxil Drops") : products;
      const { data } = await candidates
        .order("id", { ascending: true })
        .limit(1)
        .maybeSingle();

      if (!data?.image_url) return null;
      return [
        cat,
        {
          image_url: data.image_url as string,
          name: (data.name as string) ?? cat,
          brand: (data.brand as string) ?? "Suman Homoeo Pharmacy",
        },
      ] as const;
    }),
  );

  const out: Record<string, { image_url: string; name: string; brand: string }> =
    {};
  for (const entry of entries) {
    if (entry) out[entry[0]] = entry[1];
  }
  return out;
}
