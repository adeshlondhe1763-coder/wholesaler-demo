import { NextResponse } from "next/server";
import { getCachedSettings } from "../../../../lib/catalogCache";
import { resolveProductPacks } from "../../../../lib/pricing";
import {
  PRODUCT_CARD_COLS,
  PRODUCT_CARD_COLS_LEGACY,
  isMissingStockStatusError,
} from "../../../../lib/productColumns";
import {
  buildCandidateOrClauses,
  rankSearchMatches,
  type SearchableProduct,
} from "../../../../lib/productSearch";
import { supabase } from "../../../../lib/supabase";

type ApiRow = SearchableProduct & {
  pack_prices?: unknown;
  regular_price: number;
  sale_price: number | null;
  sale_ends_at: string | null;
  in_stock: boolean;
  stock_status?: string | null;
  image_url: string | null;
};

async function fetchCandidates(
  clauses: string[],
  brand: string,
  category: string,
  cols: string,
) {
  let query = supabase
    .from("products")
    .select(cols)
    .is("deleted_at", null)
    .order("name")
    .limit(160);

  if (brand) query = query.eq("brand", brand);
  if (category) query = query.eq("category", category);
  if (clauses.length > 0) {
    query = query.or(clauses.join(","));
  }
  return query;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") ?? "").trim();
  const brand = (searchParams.get("brand") ?? "").trim();
  const category = (searchParams.get("category") ?? "").trim();

  if (!q) {
    return NextResponse.json({
      query: "",
      showPrices: true,
      suggestions: [],
      similar: [],
    });
  }

  const settings = await getCachedSettings().catch(() => null);
  const showPrices = settings?.show_prices ?? true;

  const clauses = buildCandidateOrClauses(q);
  let cols = PRODUCT_CARD_COLS;
  let { data, error } = await fetchCandidates(clauses, brand, category, cols);

  if (isMissingStockStatusError(error?.message)) {
    cols = PRODUCT_CARD_COLS_LEGACY;
    ({ data, error } = await fetchCandidates(clauses, brand, category, cols));
  }

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  let rows = (data ?? []) as unknown as ApiRow[];

  // If the OR clause returned zero rows (for example, heavy misspelling), pull
  // a bounded slice so fuzzy ranking can still suggest similar medicines.
  if (rows.length === 0 && clauses.length > 0) {
    const fallback = await fetchCandidates([], brand, category, cols);
    if (!fallback.error) {
      rows = (fallback.data ?? []) as unknown as ApiRow[];
    }
  }

  const ranked = rankSearchMatches(rows, q);
  const suggestions = ranked.slice(0, 8);
  const suggestionIds = new Set(suggestions.map((s) => s.product.id));

  let similar: ApiRow[] = [];
  if (suggestions.length > 0 && suggestions.length < 4) {
    const top = suggestions[0].product;
    const similarFilters: string[] = [];
    if (top.category) {
      similarFilters.push(`category.eq.${top.category.replace(/[,()]/g, "")}`);
    }
    if (top.brand) {
      similarFilters.push(`brand.eq.${top.brand.replace(/[,()]/g, "")}`);
    }
    if (similarFilters.length > 0) {
      const { data: simRows } = await supabase
        .from("products")
        .select(cols)
        .is("deleted_at", null)
        .or(similarFilters.join(","))
        .order("in_stock", { ascending: false })
        .order("name")
        .limit(8);

      const candidateSim = (simRows ?? []) as unknown as ApiRow[];
      similar = candidateSim
        .filter((item) => !suggestionIds.has(item.id))
        .slice(0, 4 - suggestions.length);
    }
  }

  const serialize = (
    item: ApiRow,
    matchKind: "exact" | "partial" | "fuzzy" | "similar",
  ) => {
    const resolved = resolveProductPacks(item);
    const defaultPack = resolved.packs[0];
    const startingPrice = resolved.hasDistinctPrices
      ? resolved.minUnitPrice
      : defaultPack.unitPrice;
    return {
      id: item.id,
      name: item.name,
      brand: item.brand,
      category: item.category,
      potency: item.potency,
      pack_size: item.pack_size,
      in_stock: item.in_stock,
      stock_status: item.stock_status ?? null,
      image_url: item.image_url,
      matchKind,
      hasPriceRange: resolved.hasDistinctPrices,
      price: showPrices ? startingPrice : null,
    };
  };

  return NextResponse.json({
    query: q,
    showPrices,
    suggestions: suggestions.map((s) => serialize(s.product, s.matchKind)),
    similar: similar.map((item) => serialize(item, "similar")),
  });
}
