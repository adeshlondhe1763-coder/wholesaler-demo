import { cacheLife, cacheTag } from "next/cache";
import { bestSellerSpecs } from "./bestSellerProducts";
import {
  PRODUCT_DETAIL_COLS,
  PRODUCT_DETAIL_COLS_LEGACY,
  PRODUCT_CARD_COLS,
  PRODUCT_CARD_COLS_LEGACY,
  isMissingStockStatusError,
} from "./productColumns";
import { buildCandidateOrClauses } from "./productSearch";
import { supabase } from "./supabase";

type CachedProductQueryKind =
  | "catalog"
  | "best-sellers"
  | "posters-newest"
  | "posters-sale"
  | "search-candidates"
  | "search-fallback"
  | "similar";

type CachedProductQueryOptions = {
  kind: CachedProductQueryKind;
  columns: string;
  query?: string;
  brand?: string;
  category?: string;
  view?: string;
  sort?: "name" | "created_at" | "in_stock";
  page?: number;
  pageSize?: number;
  offset?: number;
  limit?: number;
  nowIso?: string;
  excludeIds?: (number | string)[];
  similarClauses?: string[];
};

type CachedCatalogCountOptions = {
  query?: string;
  brand?: string;
  category?: string;
  view?: string;
  nowIso?: string;
};

export type CachedProductQueryResult = {
  data: unknown[] | null;
  error: { message: string; code: string | null } | null;
  count: number | null;
};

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

export async function getCachedProductById(id: number) {
  "use cache";
  cacheLife("minutes");
  cacheTag(`product-${id}`, "products");

  let { data, error } = await supabase
    .from("products")
    .select(PRODUCT_DETAIL_COLS)
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();

  if (isMissingStockStatusError(error?.message)) {
    ({ data, error } = await supabase
      .from("products")
      .select(PRODUCT_DETAIL_COLS_LEGACY)
      .eq("id", id)
      .is("deleted_at", null)
      .maybeSingle());
  }

  if (error) {
    throw new Error(`Unable to load product ${id}: ${error.message}`);
  }
  return data;
}

export async function getCachedProductSiblings(
  id: number,
  brand: string | null,
  name: string,
) {
  "use cache";
  cacheLife("minutes");
  cacheTag(`product-${id}`, "products");

  if (!brand) return null;

  const initial = await supabase
    .from("products")
    .select(PRODUCT_DETAIL_COLS)
    .eq("name", name)
    .eq("brand", brand)
    .is("deleted_at", null)
    .order("id", { ascending: true });
  let data: unknown[] | null = initial.data;
  let error = initial.error;

  if (isMissingStockStatusError(error?.message)) {
    ({ data, error } = await supabase
      .from("products")
      .select(PRODUCT_DETAIL_COLS_LEGACY)
      .eq("name", name)
      .eq("brand", brand)
      .is("deleted_at", null)
      .order("id", { ascending: true }));
  }

  if (error) {
    throw new Error(`Unable to load product variants: ${error.message}`);
  }
  return data;
}

export async function getCachedProductQuery(
  options: CachedProductQueryOptions,
): Promise<CachedProductQueryResult> {
  "use cache";
  cacheLife("minutes");
  cacheTag("products");

  const { kind } = options;
  let query = supabase.from("products").select(options.columns);
  query = query.is("deleted_at", null);

  if (kind === "best-sellers") {
    const bestSellerNames = [...new Set(bestSellerSpecs.map(({ name }) => name))];
    const bestSellerBrands = [
      ...new Set(bestSellerSpecs.map(({ brand }) => brand)),
    ];
    query = query.in("brand", bestSellerBrands).in("name", bestSellerNames);
  } else if (kind === "posters-newest") {
    query = query
      .eq("in_stock", true)
      .order("created_at", { ascending: false })
      .limit(options.limit ?? 12);
  } else if (kind === "posters-sale") {
    query = query
      .eq("in_stock", true)
      .not("sale_price", "is", null)
      .gt("sale_ends_at", options.nowIso ?? new Date().toISOString())
      .limit(options.limit ?? 40);
  } else if (kind === "similar") {
    if (options.similarClauses?.length) {
      query = query.or(options.similarClauses.join(","));
    }
    query = query
      .order("in_stock", { ascending: false })
      .order("name")
      .limit(options.limit ?? 10);
  } else if (kind === "search-candidates") {
    const clauses = buildCandidateOrClauses(options.query ?? "");
    if (clauses.length) query = query.or(clauses.join(","));
    if (options.brand) query = query.eq("brand", options.brand);
    if (options.category) query = query.eq("category", options.category);
    query = query.order("name").limit(options.limit ?? 160);
  } else if (kind === "search-fallback") {
    if (options.brand) query = query.eq("brand", options.brand);
    if (options.category) query = query.eq("category", options.category);
    if (options.view === "sale") {
      query = query
        .not("sale_price", "is", null)
        .gt("sale_ends_at", options.nowIso ?? new Date().toISOString());
    }
    query = query.order("name").limit(options.limit ?? 200);
  } else {
    if (options.view === "sale") {
      query = query
        .not("sale_price", "is", null)
        .gt("sale_ends_at", options.nowIso ?? new Date().toISOString());
    }
    if (options.query) {
      const clauses = buildCandidateOrClauses(options.query);
      if (clauses.length) query = query.or(clauses.join(","));
    }
    if (options.brand) query = query.eq("brand", options.brand);
    if (options.category) query = query.eq("category", options.category);
    query =
      options.sort === "created_at"
        ? query.order("created_at", { ascending: false })
        : query.order("name");
    if (options.excludeIds?.length) {
      const ids = options.excludeIds
        .map((id) =>
          typeof id === "number"
            ? String(id)
            : `"${id.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`,
        )
        .join(",");
      query = query.not("id", "in", `(${ids})`);
    }
    if (options.query) {
      query = query.limit(options.limit ?? 240);
    } else {
      const offset = options.offset ?? 0;
      const limit = options.limit ?? options.pageSize ?? 24;
      query = query.range(offset, offset + limit - 1);
    }
  }

  const { data, error } = await query;
  return {
    data: data as unknown[] | null,
    error: error
      ? { message: error.message, code: error.code ?? null }
      : null,
    count: null,
  };
}

export async function getCachedCatalogCount(
  options: CachedCatalogCountOptions,
): Promise<{
  count: number | null;
  error: { message: string; code: string | null } | null;
}> {
  "use cache";
  cacheLife("minutes");
  cacheTag("products");

  let query = supabase
    .from("products")
    .select("id", { count: "exact", head: true })
    .is("deleted_at", null);
  if (options.view === "sale") {
    query = query
      .not("sale_price", "is", null)
      .gt("sale_ends_at", options.nowIso ?? new Date().toISOString());
  }
  if (options.query) {
    const clauses = buildCandidateOrClauses(options.query);
    if (clauses.length) query = query.or(clauses.join(","));
  }
  if (options.brand) query = query.eq("brand", options.brand);
  if (options.category) query = query.eq("category", options.category);

  const { count, error } = await query;
  return {
    count: count ?? null,
    error: error
      ? { message: error.message, code: error.code ?? null }
      : null,
  };
}

export async function getCachedSitemapProductIds(): Promise<number[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog-products");

  const pageSize = 1000;
  const ids: number[] = [];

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

    const page = data ?? [];
    ids.push(...page.map(({ id }) => Number(id)));
    if (page.length < pageSize) break;
  }

  return ids;
}
