export type SearchableProduct = {
  id: string | number;
  name: string;
  brand: string | null;
  category: string | null;
  potency: string | null;
  pack_size: string | null;
  regular_price?: number;
  sale_price?: number | null;
  sale_ends_at?: string | null;
  in_stock?: boolean | null;
  stock_status?: string | null;
  image_url?: string | null;
};

export type ScoredProduct<T extends SearchableProduct> = {
  product: T;
  score: number;
  matchKind: "exact" | "partial" | "fuzzy";
};

export function normalizeSearchText(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[+,./\\()[\]_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function tokenizeSearchQuery(raw: string): string[] {
  const norm = normalizeSearchText(raw);
  if (!norm) return [];
  return Array.from(new Set(norm.split(" ").filter(Boolean)));
}

function sanitizePostgrestTerm(term: string): string {
  return term.replace(/[,()%*\\"]/g, "").trim();
}

/**
 * Builds a broad Supabase `.or(...)` filter using token prefixes/suffixes so
 * existing pg_trgm GIN indexes fetch partial, multi-word, potency, and typo
 * candidates in one query (even at 5,000+ products).
 */
export function buildCandidateOrClauses(rawQuery: string): string[] {
  const tokens = tokenizeSearchQuery(rawQuery).slice(0, 3);
  if (tokens.length === 0) return [];

  const clauses = new Set<string>();
  const addFieldClauses = (
    frag: string,
    fields: readonly ("name" | "brand" | "category" | "potency" | "pack_size")[],
  ) => {
    const clean = sanitizePostgrestTerm(frag);
    if (!clean) return;
    for (const f of fields) {
      clauses.add(`${f}.ilike.%${clean}%`);
    }
  };

  for (const token of tokens) {
    if (token.length <= 2) {
      addFieldClauses(token, ["name", "brand", "category", "potency"]);
      continue;
    }

    addFieldClauses(token, ["name", "brand", "category", "potency", "pack_size"]);

    // Short prefix & suffix catches typos like "arnka" -> "arn" / "nka", "nyxocid" -> "cid"
    const prefix = token.slice(0, 3);
    addFieldClauses(prefix, ["name", "brand"]);

    if (token.length >= 4) {
      const suffix = token.slice(-3);
      if (suffix !== prefix) {
        addFieldClauses(suffix, ["name", "brand"]);
      }
    }

    if (token.length >= 6) {
      const mid = token.slice(1, 4);
      addFieldClauses(mid, ["name"]);
    }

    if (clauses.size >= 24) break;
  }

  return Array.from(clauses).slice(0, 24);
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i += 1) {
    const curr = new Array<number>(n + 1);
    curr[0] = i;
    const ca = a.charCodeAt(i - 1);
    for (let j = 1; j <= n; j += 1) {
      const cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    prev = curr;
  }
  return prev[n];
}

function diceSimilarity(a: string, b: string): number {
  if (a === b) return 1;
  if (a.length < 2 || b.length < 2) return 0;

  const bigramsA = new Map<string, number>();
  for (let i = 0; i < a.length - 1; i += 1) {
    const bg = a.slice(i, i + 2);
    bigramsA.set(bg, (bigramsA.get(bg) ?? 0) + 1);
  }

  let matches = 0;
  for (let i = 0; i < b.length - 1; i += 1) {
    const bg = b.slice(i, i + 2);
    const count = bigramsA.get(bg) ?? 0;
    if (count > 0) {
      bigramsA.set(bg, count - 1);
      matches += 1;
    }
  }

  return (2 * matches) / (a.length - 1 + (b.length - 1));
}

function wordFuzzySimilarity(token: string, word: string): number {
  if (token === word) return 1;
  if (word.startsWith(token)) return 0.95;
  if (word.includes(token) && token.length >= 3) return 0.85;

  const target =
    word.length > token.length + 2
      ? word.slice(0, token.length + 1)
      : word;
  const maxLen = Math.max(token.length, target.length);
  const editSim = maxLen > 0 ? 1 - levenshtein(token, target) / maxLen : 0;
  const fullMax = Math.max(token.length, word.length);
  const fullEditSim = fullMax > 0 ? 1 - levenshtein(token, word) / fullMax : 0;
  const diceSim = diceSimilarity(token, word);

  return Math.max(editSim, fullEditSim, diceSim);
}

export function scoreProductMatch<T extends SearchableProduct>(
  product: T,
  rawQuery: string,
): ScoredProduct<T> | null {
  const normQuery = normalizeSearchText(rawQuery);
  const tokens = tokenizeSearchQuery(rawQuery);
  if (!normQuery || tokens.length === 0) return null;

  const normName = normalizeSearchText(product.name);
  const normBrand = normalizeSearchText(product.brand ?? "");
  const normCategory = normalizeSearchText(product.category ?? "");
  const normPotency = normalizeSearchText(product.potency ?? "");
  const normPack = normalizeSearchText(product.pack_size ?? "");
  const normHaystack = [normName, normBrand, normCategory, normPotency, normPack]
    .filter(Boolean)
    .join(" ");

  const nameWords = normName.split(" ").filter(Boolean);
  const allWords = normHaystack.split(" ").filter(Boolean);

  let score = 0;
  let exactOrPrefixHits = 0;
  let fuzzyHits = 0;

  if (normName === normQuery) {
    score += 220;
  } else if (normName.startsWith(normQuery)) {
    score += 150;
  } else if (nameWords.some((w) => w.startsWith(normQuery))) {
    score += 115;
  } else if (normName.includes(normQuery)) {
    score += 95;
  } else if (normHaystack.includes(normQuery)) {
    score += 65;
  }

  for (const token of tokens) {
    if (nameWords.some((w) => w === token)) {
      score += 55;
      exactOrPrefixHits += 1;
      continue;
    }
    if (nameWords.some((w) => w.startsWith(token))) {
      score += 45;
      exactOrPrefixHits += 1;
      continue;
    }
    if (normName.includes(token)) {
      score += 34;
      exactOrPrefixHits += 1;
      continue;
    }
    if (
      normBrand.includes(token) ||
      normCategory.includes(token) ||
      normPotency.includes(token) ||
      normPack.includes(token)
    ) {
      score += 24;
      exactOrPrefixHits += 1;
      continue;
    }

    if (token.length >= 3) {
      let bestSim = 0;
      let bestIsName = false;
      for (const word of nameWords) {
        const sim = wordFuzzySimilarity(token, word);
        if (sim > bestSim) {
          bestSim = sim;
          bestIsName = true;
        }
      }
      for (const word of allWords) {
        const sim = wordFuzzySimilarity(token, word);
        if (sim > bestSim) {
          bestSim = sim;
          bestIsName = false;
        }
      }

      if (bestSim >= 0.56) {
        score += Math.round(bestSim * (bestIsName ? 34 : 24));
        fuzzyHits += 1;
      }
    }
  }

  const matchedTokens = exactOrPrefixHits + fuzzyHits;
  const requiredTokens =
    tokens.length === 1 ? 1 : Math.ceil(tokens.length * 0.6);

  if (matchedTokens < requiredTokens || score < 20) {
    return null;
  }

  if (matchedTokens === tokens.length && tokens.length > 1) {
    score += 35;
  }

  if (product.in_stock !== false) {
    score += 4;
  }

  const matchKind: ScoredProduct<T>["matchKind"] =
    exactOrPrefixHits === tokens.length
      ? normName.includes(normQuery)
        ? "exact"
        : "partial"
      : "fuzzy";

  return { product, score, matchKind };
}

export function rankSearchMatches<T extends SearchableProduct>(
  candidates: T[],
  rawQuery: string,
): ScoredProduct<T>[] {
  const scored: ScoredProduct<T>[] = [];
  for (const item of candidates) {
    const match = scoreProductMatch(item, rawQuery);
    if (match) scored.push(match);
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.product.name.localeCompare(b.product.name);
  });

  return scored;
}
