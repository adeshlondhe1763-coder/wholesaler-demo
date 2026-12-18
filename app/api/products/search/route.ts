import { NextResponse } from "next/server";
import {
  getCachedProductQuery,
  getCachedSettings,
} from "../../../../lib/catalogCache";
import {
  buildCandidateOrClauses,
  rankSearchMatches,
} from "../../../../lib/productSearch";

type ApiRow = {
  id: number;
  name: string;
  image_url: string | null;
  price: number | null;
};

const SUGGESTION_COLS = "id,name,image_url,price:regular_price";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") ?? "").trim();
  const brand = (searchParams.get("brand") ?? "").trim();
  const category = (searchParams.get("category") ?? "").trim();

  if (q.length < 2) {
    return NextResponse.json(
      { error: "Search query must contain at least 2 characters." },
      { status: 400 },
    );
  }

  const settings = await getCachedSettings().catch(() => null);
  const showPrices = settings?.show_prices ?? true;

  const clauses = buildCandidateOrClauses(q);
  const { data, error } = await getCachedProductQuery({
    kind: "search-candidates",
    columns: SUGGESTION_COLS,
    query: q,
    brand,
    category,
    limit: 160,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  let rows = (data ?? []) as unknown as ApiRow[];
  let usedBroadFallback = false;

  // If the OR clause returned zero rows (for example, heavy misspelling), pull
  // a bounded slice so fuzzy ranking can still suggest similar medicines.
  if (rows.length === 0 && clauses.length > 0) {
    const fallback = await getCachedProductQuery({
      kind: "search-candidates",
      columns: SUGGESTION_COLS,
      brand,
      category,
      limit: 160,
    });
    if (!fallback.error) {
      rows = (fallback.data ?? []) as unknown as ApiRow[];
      usedBroadFallback = true;
    }
  }

  const searchableRows = rows.map((row) => ({
    ...row,
    brand: null,
    category: null,
    potency: null,
    pack_size: null,
  }));
  const ranked = rankSearchMatches(searchableRows, q);
  const rankedIds = new Set(ranked.map(({ product }) => product.id));
  const suggestions = [
    ...ranked.map(({ product }) => product),
    ...(!usedBroadFallback
      ? rows.filter((row) => !rankedIds.has(row.id))
      : []),
  ]
    .slice(0, 8)
    .map(({ id, name, image_url, price }) => ({
      id,
      name,
      image_url,
      price: showPrices ? price : null,
    }));

  return NextResponse.json(
    {
      query: q,
      showPrices,
      suggestions,
      similar: [],
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
      },
    },
  );
}
