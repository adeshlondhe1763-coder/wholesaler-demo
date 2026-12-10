import Link from "next/link";
import AddToCartButton from "./AddToCartButton";
import ProductThumb from "./ProductThumb";
import T from "./T";
import {
  isSaleActive,
  rupees,
  timeLeftLabel,
  LOW_STOCK_AT,
  STOCK_FRESH_DAYS,
} from "../lib/pricing";

export type ProductCardData = {
  id: number | string;
  name: string;
  brand: string | null;
  category: string | null;
  pack_size: string | null;
  potency: string | null;
  regular_price: number;
  sale_price: number | null;
  sale_ends_at: string | null;
  in_stock: boolean | null;
  image_url: string | null;
  stock_qty?: number | null;
  stock_updated_at?: string | null;
};

export default function ProductCard({
  product,
  showPrices,
}: {
  product: ProductCardData;
  showPrices: boolean;
}) {
  const onSale = isSaleActive(product.sale_price, product.sale_ends_at);
  const price = onSale
    ? Number(product.sale_price)
    : Number(product.regular_price);
  const outOfStock = product.in_stock === false;
  const percentOff = onSale
    ? Math.round(
        (1 - Number(product.sale_price) / Number(product.regular_price)) * 100,
      )
    : 0;
  const endsLabel =
    onSale && showPrices ? timeLeftLabel(product.sale_ends_at) : null;
  const details = [product.potency, product.pack_size]
    .filter(Boolean)
    .join(" · ");

  // "Only N left" appears only when the stock number is recent and low
  const fresh =
    product.stock_updated_at != null &&
    // eslint-disable-next-line react-hooks/purity
    Date.now() - new Date(product.stock_updated_at).getTime() <
      STOCK_FRESH_DAYS * 86400000;
  const left =
    !outOfStock &&
    fresh &&
    product.stock_qty != null &&
    product.stock_qty > 0 &&
    product.stock_qty <= LOW_STOCK_AT
      ? product.stock_qty
      : null;

  const detailHref = `/products/${product.id}`;

  return (
    <div
      className={`product-card flex h-full flex-col overflow-hidden rounded-xl border border-stone-200 bg-white ${
        outOfStock ? "opacity-70" : ""
      }`}
    >
      <Link href={detailHref} className="group block">
        <div className="relative">
          <ProductThumb
            category={product.category}
            imageUrl={product.image_url}
            name={product.name}
            brand={product.brand}
            potency={product.potency}
            compact
          />
          {onSale && showPrices && (
            <span className="absolute left-2 top-2 rounded-md bg-rose-600 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-white">
              <T en={`${percentOff}% OFF`} mr={`${percentOff}% सूट`} />
            </span>
          )}
          {outOfStock && (
            <span className="absolute right-2 top-2 rounded-full bg-stone-800 px-2 py-0.5 text-[10px] font-medium text-white">
              <T en="Out of stock" mr="संपले आहे" />
            </span>
          )}
        </div>

        <div className="px-2.5 pt-2.5 sm:px-3 sm:pt-3">
          <p className="truncate text-[10px] font-semibold uppercase tracking-[0.12em] text-brand-700">
            {product.brand}
          </p>
          <h3 className="mt-0.5 line-clamp-2 text-[13px] font-semibold leading-tight text-stone-900 group-hover:text-brand-700">
            {product.name}
          </h3>
          {details && (
            <p className="mt-0.5 truncate text-[11px] leading-tight text-stone-500">
              {details}
            </p>
          )}
        </div>
      </Link>

      <div className="mt-auto flex flex-col px-2.5 pb-2.5 pt-2 sm:px-3 sm:pb-3">
        {left !== null && (
          <p className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold leading-tight text-amber-700">
            <span className="size-1.5 shrink-0 animate-pulse rounded-full bg-amber-500" />
            <T
              en={left === 1 ? "Only 1 left" : `Only ${left} left`}
              mr={left === 1 ? "फक्त 1 उरले" : `फक्त ${left} उरले`}
            />
          </p>
        )}

        {showPrices ? (
          <div className="mb-2">
            <p className="flex flex-wrap items-baseline gap-x-1.5 leading-tight">
              {onSale ? (
                <>
                  <span className="text-[15px] font-bold text-emerald-700">
                    {rupees(product.sale_price as number)}
                  </span>
                  <span className="text-xs font-medium text-rose-600 line-through">
                    {rupees(product.regular_price)}
                  </span>
                </>
              ) : (
                <span className="text-[15px] font-semibold text-stone-900">
                  {rupees(product.regular_price)}
                </span>
              )}
            </p>
            {endsLabel && (
              <p className="mt-0.5 flex items-center gap-1.5 text-[11px] font-semibold leading-tight text-rose-600">
                <span className="size-1.5 shrink-0 animate-pulse rounded-full bg-rose-500" />
                <T en={endsLabel.en} mr={endsLabel.mr} />
              </p>
            )}
          </div>
        ) : (
          <p className="mb-2 text-xs leading-tight text-stone-500">
            <T en="Price on request" mr="किंमत विचारा" />
          </p>
        )}

        {outOfStock ? (
          <button
            className="h-9 w-full cursor-not-allowed rounded-lg bg-stone-200 px-3 text-xs font-medium whitespace-nowrap text-stone-500"
            disabled
            type="button"
          >
            <T en="Unavailable" mr="उपलब्ध नाही" />
          </button>
        ) : (
          <AddToCartButton
            id={product.id}
            name={product.name}
            brand={product.brand}
            packSize={product.pack_size}
            potency={product.potency}
            unitPrice={price}
            regularPrice={Number(product.regular_price)}
            category={product.category}
            imageUrl={product.image_url}
            stockQty={product.stock_qty ?? null}
            className="h-9 w-full rounded-lg bg-brand-700 px-3 text-xs font-semibold whitespace-nowrap text-white transition-colors hover:bg-brand-800 data-[added=true]:bg-brand-100 data-[added=true]:bg-none data-[added=true]:text-brand-900"
          />
        )}
      </div>
    </div>
  );
}
