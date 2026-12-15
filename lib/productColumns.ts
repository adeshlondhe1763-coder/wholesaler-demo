export const PRODUCT_CARD_COLS_LEGACY =
  "id, name, brand, category, pack_size, potency, regular_price, sale_price, sale_ends_at, in_stock, image_url, stock_qty, stock_updated_at";

export const PRODUCT_CARD_COLS_WITH_STATUS = `${PRODUCT_CARD_COLS_LEGACY}, stock_status`;

export const PRODUCT_CARD_COLS = `${PRODUCT_CARD_COLS_WITH_STATUS}, pack_prices`;

export const PRODUCT_DETAIL_COLS_LEGACY = `${PRODUCT_CARD_COLS_LEGACY}, description_en, description_mr`;

export const PRODUCT_DETAIL_COLS = `${PRODUCT_CARD_COLS}, description_en, description_mr`;

export function isMissingStockStatusError(message: string | undefined | null) {
  return Boolean(
    message &&
      (message.includes("stock_status") || message.includes("pack_prices")),
  );
}

export function isMissingPackPricesError(message: string | undefined | null) {
  return Boolean(message && message.includes("pack_prices"));
}

export function isRangeNotSatisfiableError(
  error: { code?: string | null; message?: string | null } | undefined | null,
) {
  if (!error) return false;
  return (
    error.code === "PGRST103" ||
    Boolean(
      error.message?.toLowerCase().includes("requested range not satisfiable"),
    )
  );
}
