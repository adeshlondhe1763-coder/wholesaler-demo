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

export const LOW_STOCK_AT = 5; // show "Only N left" at or below this number
export const STOCK_FRESH_DAYS = 7; // ignore stock numbers older than this
