import AddToCartButton from "./AddToCartButton";
import ProductThumb from "./ProductThumb";
import { isSaleActive, rupees, timeLeftLabel } from "../lib/pricing";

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

  return (
    <div
      className={`product-card flex h-full flex-col overflow-hidden rounded-xl border border-stone-200 bg-white ${
        outOfStock ? "opacity-70" : ""
      }`}
    >
      <div className="relative">
        <ProductThumb
          category={product.category}
          imageUrl={product.image_url}
          name={product.name}
          brand={product.brand}
          potency={product.potency}
        />
        {onSale && showPrices && (
          <span className="absolute left-2 top-2 rounded-md bg-coral-600 px-2 py-0.5 text-[10px] font-bold tracking-wide text-white">
            {percentOff}% OFF
          </span>
        )}
        {outOfStock && (
          <span className="absolute right-2 top-2 rounded-full bg-stone-800 px-2 py-0.5 text-[10px] font-medium text-white">
            Out of stock
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-3">
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-brand-700">
          {product.brand}
        </p>
        <h3 className="mt-0.5 line-clamp-2 min-h-9 text-[13px] font-semibold leading-snug text-stone-900">
          {product.name}
        </h3>
        {details && (
          <p className="mt-0.5 text-[11px] text-stone-500">{details}</p>
        )}

        <div className="mt-auto pt-3">
          {showPrices ? (
            <div className="mb-2">
              <p className="flex flex-wrap items-baseline gap-x-1.5">
                {onSale ? (
                  <>
                    <span className="text-base font-semibold text-coral-600">
                      {rupees(product.sale_price as number)}
                    </span>
                    <span className="text-xs text-stone-400 line-through">
                      {rupees(product.regular_price)}
                    </span>
                  </>
                ) : (
                  <span className="text-base font-semibold text-stone-900">
                    {rupees(product.regular_price)}
                  </span>
                )}
              </p>
              {endsLabel && (
                <p className="mt-0.5 flex items-center gap-1.5 text-[11px] font-semibold text-coral-600">
                  <span className="size-1.5 animate-pulse rounded-full bg-coral-500" />
                  {endsLabel}
                </p>
              )}
            </div>
          ) : (
            <p className="mb-2 text-xs text-stone-500">Price on request</p>
          )}

          {outOfStock ? (
            <button
              className="w-full cursor-not-allowed rounded-lg bg-stone-200 px-3 py-1.5 text-xs font-medium text-stone-500"
              disabled
              type="button"
            >
              Unavailable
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
            />
          )}
        </div>
      </div>
    </div>
  );
}
