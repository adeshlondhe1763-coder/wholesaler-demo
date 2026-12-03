import AddToCartButton from "./AddToCartButton";
import ProductThumb from "./ProductThumb";
import { isSaleActive, rupees } from "../lib/pricing";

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
  const details = [product.potency, product.pack_size]
    .filter(Boolean)
    .join(" · ");

  return (
    <div
      className={`flex h-full flex-col overflow-hidden rounded-xl border border-stone-200 bg-white ${
        outOfStock ? "opacity-70" : ""
      }`}
    >
      <div className="relative">
        <ProductThumb
          category={product.category}
          imageUrl={product.image_url}
          name={product.name}
        />
        {onSale && showPrices && (
          <span className="absolute left-2 top-2 rounded-md bg-rose-600 px-2 py-1 text-xs font-semibold text-white">
            {percentOff}% OFF
          </span>
        )}
        {outOfStock && (
          <span className="absolute right-2 top-2 rounded-full bg-stone-800 px-2 py-1 text-xs font-medium text-white">
            Out of stock
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-brand-700">
          {product.brand}
        </p>
        <h3 className="mt-1 text-sm font-semibold leading-snug text-stone-900 sm:text-base">
          {product.name}
        </h3>
        {details && <p className="mt-1 text-xs text-stone-500">{details}</p>}

        <div className="mt-auto pt-3">
          {showPrices ? (
            <p className="mb-3 flex flex-wrap items-baseline gap-x-2">
              {onSale ? (
                <>
                  <span className="text-lg font-semibold text-rose-700">
                    {rupees(product.sale_price as number)}
                  </span>
                  <span className="text-sm text-stone-400 line-through">
                    {rupees(product.regular_price)}
                  </span>
                </>
              ) : (
                <span className="text-lg font-semibold text-stone-900">
                  {rupees(product.regular_price)}
                </span>
              )}
            </p>
          ) : (
            <p className="mb-3 text-sm text-stone-500">Price on request</p>
          )}

          {outOfStock ? (
            <button
              className="w-full cursor-not-allowed rounded-full bg-stone-200 px-4 py-2 text-sm font-medium text-stone-500"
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
            />
          )}
        </div>
      </div>
    </div>
  );
}
