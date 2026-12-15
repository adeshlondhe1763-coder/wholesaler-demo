export type StockStatus = "in_stock" | "low_stock" | "out_of_stock";

export const STOCK_LOW_SENTINEL = 5;

export type PackPriceEntry = {
  pack: string;
  price: number;
  sale_price?: number | null;
};

export type ResolvedPackPricing = {
  pack: string;
  regularPrice: number;
  salePrice: number | null;
  unitPrice: number;
  onSale: boolean;
  percentOff: number;
  hasPrice: boolean;
};

export type PackPricingProduct = {
  pack_size?: string | null;
  pack_prices?: unknown;
  regular_price: number | string;
  sale_price?: number | string | null;
  sale_ends_at?: string | null;
};

export function resolveStockStatus(
  inStock: boolean | null | undefined,
  stockStatus?: string | null,
  stockQty?: number | null,
): StockStatus {
  if (
    stockStatus === "in_stock" ||
    stockStatus === "low_stock" ||
    stockStatus === "out_of_stock"
  ) {
    return stockStatus;
  }
  if (inStock === false) return "out_of_stock";
  if (stockQty != null && stockQty <= 0) return "out_of_stock";
  if (stockQty != null && stockQty > 0 && stockQty <= STOCK_LOW_SENTINEL) {
    return "low_stock";
  }
  return "in_stock";
}

export function isSaleActive(
  salePrice: number | string | null | undefined,
  saleEndsAt: string | null | undefined,
  nowMs = Date.now(),
) {
  if (salePrice === null || salePrice === undefined || !saleEndsAt) {
    return false;
  }
  const n = Number(salePrice);
  return Number.isFinite(n) && n >= 0 && new Date(saleEndsAt).getTime() > nowMs;
}

export function parsePackPrices(raw: unknown): PackPriceEntry[] {
  let arr: unknown = raw;
  if (typeof arr === "string") {
    try {
      arr = JSON.parse(arr);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(arr)) return [];

  const seen = new Set<string>();
  const out: PackPriceEntry[] = [];
  for (const item of arr) {
    if (!item || typeof item !== "object") continue;
    const rec = item as Record<string, unknown>;
    const pack = typeof rec.pack === "string" ? rec.pack.trim() : "";
    if (!pack || seen.has(pack.toLowerCase())) continue;
    const priceNum = Number(rec.price ?? 0);
    if (!Number.isFinite(priceNum) || priceNum < 0) continue;
    let saleNum: number | null = null;
    if (rec.sale_price !== undefined && rec.sale_price !== null && rec.sale_price !== "") {
      const s = Number(rec.sale_price);
      if (Number.isFinite(s) && s >= 0 && s < priceNum) {
        saleNum = Math.round(s * 100) / 100;
      }
    }
    seen.add(pack.toLowerCase());
    out.push({
      pack,
      price: Math.round(priceNum * 100) / 100,
      sale_price: saleNum,
    });
  }
  return out;
}

export function splitPackLabels(packSize: string | null | undefined): string[] {
  if (!packSize) return [];
  const parts = packSize
    .split(/\s*\/\s*/)
    .map((s) => s.trim())
    .filter(Boolean);
  return Array.from(new Set(parts));
}

function buildResolvedPack(
  pack: string,
  reg: number,
  explicitSale: number | null,
  product: PackPricingProduct,
  saleEndsActive: boolean,
): ResolvedPackPricing {
  const hasPrice = Number.isFinite(reg) && reg > 0;
  const prodReg = Number(product.regular_price ?? 0);
  const prodSale =
    product.sale_price !== null && product.sale_price !== undefined
      ? Number(product.sale_price)
      : null;

  let salePrice: number | null = null;
  if (hasPrice && saleEndsActive) {
    if (explicitSale !== null && explicitSale > 0 && explicitSale < reg) {
      salePrice = explicitSale;
    } else if (
      prodSale !== null &&
      Number.isFinite(prodSale) &&
      prodReg > 0 &&
      prodSale < prodReg
    ) {
      const ratio = prodSale / prodReg;
      const scaled = Math.round(reg * ratio);
      if (scaled > 0 && scaled < reg) {
        salePrice = scaled;
      }
    }
  }

  const onSale = hasPrice && salePrice !== null && salePrice < reg;
  const unitPrice = onSale && salePrice !== null ? salePrice : Math.max(0, reg);
  const percentOff = onSale && salePrice !== null
    ? Math.round((1 - salePrice / reg) * 100)
    : 0;

  return {
    pack,
    regularPrice: Math.max(0, reg),
    salePrice: onSale ? salePrice : null,
    unitPrice,
    onSale,
    percentOff,
    hasPrice,
  };
}

export function resolveProductPacks(
  product: PackPricingProduct,
  nowMs = Date.now(),
): {
  packs: ResolvedPackPricing[];
  hasDistinctPrices: boolean;
  minUnitPrice: number;
  maxUnitPrice: number;
} {
  const prodReg = Number(product.regular_price ?? 0);
  const saleEndsActive = Boolean(
    product.sale_ends_at && new Date(product.sale_ends_at).getTime() > nowMs,
  );
  const prodExplicitSale =
    product.sale_price !== null && product.sale_price !== undefined
      ? Number(product.sale_price)
      : null;

  const explicit = parsePackPrices(product.pack_prices);
  let packs: ResolvedPackPricing[];

  if (explicit.length > 0) {
    packs = explicit.map((e) =>
      buildResolvedPack(
        e.pack,
        e.price,
        e.sale_price ?? null,
        product,
        saleEndsActive,
      ),
    );
  } else {
    const labels = splitPackLabels(product.pack_size);
    if (labels.length > 1) {
      packs = labels.map((label) =>
        buildResolvedPack(label, prodReg, prodExplicitSale, product, saleEndsActive),
      );
    } else {
      packs = [
        buildResolvedPack(
          labels[0] ?? "",
          prodReg,
          prodExplicitSale,
          product,
          saleEndsActive,
        ),
      ];
    }
  }

  const priced = packs.filter((p) => p.hasPrice);
  const unitPrices = priced.map((p) => p.unitPrice);
  const minUnitPrice = unitPrices.length > 0 ? Math.min(...unitPrices) : 0;
  const maxUnitPrice = unitPrices.length > 0 ? Math.max(...unitPrices) : 0;
  const distinctValues = new Set(priced.map((p) => `${p.regularPrice}:${p.unitPrice}`));

  return {
    packs,
    hasDistinctPrices: distinctValues.size > 1,
    minUnitPrice,
    maxUnitPrice,
  };
}

export function resolvePackPricing(
  product: PackPricingProduct,
  selectedPack: string | null | undefined,
  nowMs = Date.now(),
): ResolvedPackPricing {
  const { packs } = resolveProductPacks(product, nowMs);
  if (selectedPack) {
    const target = selectedPack.trim().toLowerCase();
    const match = packs.find((p) => p.pack.trim().toLowerCase() === target);
    if (match) return match;
  }
  return packs[0];
}

export function rupees(value: number | string) {
  return `₹${Number(value).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

export function timeLeftLabel(
  saleEndsAt: string | null,
): { en: string; mr: string } | null {
  if (!saleEndsAt) return null;
  const ms = new Date(saleEndsAt).getTime() - Date.now();
  if (ms <= 0) return null;
  const hours = ms / 36e5;
  if (hours < 24) return { en: "Ends today", mr: "आज संपते" };
  if (hours < 48) return { en: "Ends tomorrow", mr: "उद्या संपते" };
  const days = Math.ceil(hours / 24);
  return days <= 7
    ? { en: `Ends in ${days} days`, mr: `${days} दिवसांत संपते` }
    : null;
}
