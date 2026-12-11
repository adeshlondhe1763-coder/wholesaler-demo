export type StockStatus = "in_stock" | "low_stock" | "out_of_stock";

export const STOCK_LOW_SENTINEL = 5;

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
  salePrice: number | null,
  saleEndsAt: string | null,
) {
  return (
    salePrice !== null &&
    saleEndsAt !== null &&
    new Date(saleEndsAt).getTime() > Date.now()
  );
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
