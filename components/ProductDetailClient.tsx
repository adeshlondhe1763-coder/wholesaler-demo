"use client";

import Link from "next/link";
import { useState } from "react";
import {
  LOW_STOCK_AT,
  STOCK_FRESH_DAYS,
  rupees,
  timeLeftLabel,
} from "../lib/pricing";
import {
  hasMedicineInfoContent,
  type MedicineInfoRow,
} from "../lib/medicineInfo";
import AddToCartButton from "./AddToCartButton";
import CategoryLabel from "./CategoryLabel";
import { CartIcon, ChatIcon } from "./Icons";
import PotencyGuide from "./PotencyGuide";
import { Illustration, looks } from "./ProductThumb";
import T from "./T";
import { pick, useLang } from "./useLang";

export type ProductDetailItem = {
  id: number;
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
  stock_qty: number | null;
  stock_updated_at: string | null;
};

type Props = {
  initialId: number;
  variants: ProductDetailItem[];
  medicineInfo?: MedicineInfoRow | null;
  showPrices: boolean;
  whatsappNumber: string | null;
  saleBanner: string | null;
  saleBannerOn: boolean;
  nowMs: number;
};

function variantLabel(v: ProductDetailItem) {
  const parts = [v.potency, v.pack_size].filter(Boolean);
  return parts.length > 0 ? parts.join(" · ") : `#${v.id}`;
}

export default function ProductDetailClient({
  initialId,
  variants,
  medicineInfo,
  showPrices,
  whatsappNumber,
  saleBanner,
  saleBannerOn,
  nowMs,
}: Props) {
  const lang = useLang();
  const [qty, setQty] = useState(1);
  const [draft, setDraft] = useState<string | null>(null);

  const product = variants.find((v) => v.id === initialId) ?? variants[0];
  const outOfStock = product.in_stock === false;

  const onSale =
    product.sale_price !== null &&
    product.sale_ends_at !== null &&
    new Date(product.sale_ends_at).getTime() > nowMs;

  const unitPrice = onSale
    ? Number(product.sale_price)
    : Number(product.regular_price);

  const percentOff = onSale
    ? Math.round(
        (1 - Number(product.sale_price) / Number(product.regular_price)) * 100,
      )
    : 0;

  const endsLabel =
    onSale && showPrices ? timeLeftLabel(product.sale_ends_at) : null;

  const fresh =
    product.stock_updated_at != null &&
    nowMs - new Date(product.stock_updated_at).getTime() <
      STOCK_FRESH_DAYS * 86400000;

  const isLowStock =
    !outOfStock &&
    fresh &&
    product.stock_qty != null &&
    product.stock_qty > 0 &&
    product.stock_qty <= LOW_STOCK_AT;

  const look =
    (product.category && looks[product.category]) || looks.Dilutions;

  const waDigits = (whatsappNumber ?? "").replace(/\D/g, "");
  const waText = encodeURIComponent(
    pick(
      lang,
      `Hello, I would like to ask about ${product.name}${product.potency ? ` (${product.potency})` : ""}${product.pack_size ? `, ${product.pack_size}` : ""}.`,
      `नमस्कार, मला ${product.name}${product.potency ? ` (${product.potency})` : ""}${product.pack_size ? `, ${product.pack_size}` : ""} या औषधाबद्दल विचारायचे आहे.`,
    ),
  );

  function commitQty() {
    if (draft === null) return;
    const n = parseInt(draft, 10);
    if (Number.isFinite(n) && n >= 1) setQty(Math.min(999, n));
    setDraft(null);
  }

  const stepBtn =
    "flex h-11 w-11 items-center justify-center text-lg font-medium text-white hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-50";

  return (
    <main className="mx-auto flex w-full max-w-360 flex-col gap-6 px-4 py-6 sm:px-6">
      {saleBannerOn && saleBanner?.trim() && (
        <div className="rounded-xl bg-amber-100 px-4 py-3 text-center text-sm font-medium text-amber-900">
          {saleBanner}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Breadcrumb" className="text-xs text-stone-500">
          <Link href="/" className="link-u">
            <T en="Home" mr="मुख्यपृष्ठ" />
          </Link>{" "}
          /{" "}
          <Link href="/products" className="link-u">
            <T en="Our medicines" mr="आमची औषधे" />
          </Link>{" "}
          / <span className="text-stone-700">{product.name}</span>
        </nav>

        <Link
          href="/products"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline"
        >
          ← <T en="Back to products" mr="सर्व औषधांकडे परत" />
        </Link>
      </div>

      <section className="grid gap-6 rounded-2xl border border-stone-200 bg-white p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:items-start lg:gap-10 lg:p-8">
        <div className="relative overflow-hidden rounded-2xl border border-stone-200/80 bg-[radial-gradient(circle_at_50%_35%,#ffffff_0%,#e1e9e4_100%)]">
          <div className="aspect-4/3 w-full">
            {product.image_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={product.image_url}
                alt={product.name}
                className="size-full object-contain p-6 mix-blend-multiply"
              />
            ) : (
              <Illustration
                look={look}
                name={product.name}
                brand={product.brand ?? ""}
                potency={product.potency ?? ""}
              />
            )}
          </div>

          {onSale && showPrices && (
            <span className="absolute left-3 top-3 rounded-md bg-rose-600 px-2.5 py-1 text-xs font-bold tracking-wide text-white shadow-sm">
              <T en={`${percentOff}% OFF`} mr={`${percentOff}% सूट`} />
            </span>
          )}
          {outOfStock && (
            <span className="absolute right-3 top-3 rounded-full bg-stone-800 px-3 py-1 text-xs font-medium text-white">
              <T en="Out of stock" mr="संपले आहे" />
            </span>
          )}
        </div>

        <div className="flex flex-col">
          <div className="flex flex-wrap items-center gap-2">
            {product.brand && (
              <Link
                href={`/products?brand=${encodeURIComponent(product.brand)}`}
                className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-700 hover:underline"
              >
                {product.brand}
              </Link>
            )}
            {product.brand && product.category && (
              <span aria-hidden="true" className="text-stone-300">
                ·
              </span>
            )}
            {product.category && (
              <Link
                href={`/products?category=${encodeURIComponent(product.category)}`}
                className="rounded-full bg-stone-100 px-3 py-0.5 text-xs font-medium text-stone-700 hover:bg-brand-50 hover:text-brand-800"
              >
                <CategoryLabel name={product.category} />
              </Link>
            )}
          </div>

          <h1 className="mt-2 font-display text-2xl font-semibold leading-tight text-stone-900 sm:text-3xl lg:text-4xl">
            {product.name}
          </h1>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            {outOfStock ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700 ring-1 ring-rose-200">
                <span className="size-2 rounded-full bg-rose-500" />
                <T en="Out of stock" mr="संपले आहे" />
              </span>
            ) : isLowStock ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">
                <span className="size-2 animate-pulse rounded-full bg-amber-500" />
                <T en="Low stock" mr="मर्यादित साठा" />
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200">
                <span className="size-2 rounded-full bg-emerald-500" />
                <T en="In stock" mr="उपलब्ध" />
              </span>
            )}

            {variants.length <= 1 && product.potency && (
              <span className="rounded-full border border-stone-200 bg-stone-50 px-3 py-1 text-xs font-medium text-stone-700">
                <T en="Potency:" mr="पोटेन्सी:" /> {product.potency}
              </span>
            )}
            {variants.length <= 1 && product.pack_size && (
              <span className="rounded-full border border-stone-200 bg-stone-50 px-3 py-1 text-xs font-medium text-stone-700">
                <T en="Pack:" mr="पॅक:" /> {product.pack_size}
              </span>
            )}
          </div>

          <div className="mt-5 rounded-xl border border-stone-200 bg-stone-50/70 p-4">
            {showPrices ? (
              <>
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  {onSale ? (
                    <>
                      <span className="text-2xl font-bold text-emerald-700 sm:text-3xl">
                        {rupees(product.sale_price as number)}
                      </span>
                      <span className="text-base font-medium text-rose-600 line-through">
                        {rupees(product.regular_price)}
                      </span>
                      <span className="rounded bg-rose-600/10 px-2 py-0.5 text-xs font-semibold text-rose-700">
                        <T en={`${percentOff}% OFF`} mr={`${percentOff}% सूट`} />
                      </span>
                    </>
                  ) : (
                    <span className="text-2xl font-semibold text-stone-900 sm:text-3xl">
                      {rupees(product.regular_price)}
                    </span>
                  )}
                </div>
                {endsLabel && (
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-rose-600">
                    <span className="size-1.5 animate-pulse rounded-full bg-rose-500" />
                    <T en={endsLabel.en} mr={endsLabel.mr} />
                  </p>
                )}
              </>
            ) : (
              <p className="text-base font-semibold text-stone-700">
                <T en="Price on request" mr="किंमत विचारा" />
              </p>
            )}
            <p className="mt-1 text-xs text-stone-500">
              <T
                en="Order confirmed on WhatsApp. No online payment required."
                mr="ऑर्डर WhatsApp वर निश्चित केली जाते. ऑनलाइन पेमेंटची गरज नाही."
              />
            </p>
          </div>

          {variants.length > 1 && (
            <div className="mt-5">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-stone-500">
                <T en="Potency / Pack size" mr="पोटेन्सी / पॅक आकार" />
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {variants.map((v) => {
                  const active = v.id === product.id;
                  const vOut = v.in_stock === false;
                  return (
                    <Link
                      key={v.id}
                      href={`/products/${v.id}`}
                      scroll={false}
                      aria-current={active ? "page" : undefined}
                      className={`rounded-lg border px-3.5 py-2 text-sm font-medium transition ${
                        active
                          ? "border-brand-700 bg-brand-700 text-white shadow-sm"
                          : "border-stone-300 bg-white text-stone-800 hover:border-brand-600 hover:text-brand-700"
                      } ${vOut && !active ? "opacity-60" : ""}`}
                    >
                      {variantLabel(v)}
                    </Link>
                  );
                })}
              </div>
            </div>
          )}

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            {!outOfStock && (
              <div className="inline-flex w-fit items-center overflow-hidden rounded-lg bg-brand-700">
                <button
                  type="button"
                  className={stepBtn}
                  onClick={() => {
                    setDraft(null);
                    setQty((q) => Math.max(1, q - 1));
                  }}
                  disabled={qty <= 1}
                  aria-label={pick(
                    lang,
                    "Decrease quantity",
                    "संख्या कमी करा",
                  )}
                >
                  −
                </button>
                <input
                  className="h-11 w-14 bg-white text-center text-sm font-semibold text-stone-900 outline-none"
                  inputMode="numeric"
                  aria-label={pick(lang, "Quantity", "संख्या")}
                  value={draft ?? String(qty)}
                  onChange={(e) =>
                    setDraft(e.target.value.replace(/\D/g, "").slice(0, 3))
                  }
                  onBlur={commitQty}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                  }}
                />
                <button
                  type="button"
                  className={stepBtn}
                  onClick={() => {
                    setDraft(null);
                    setQty((q) => Math.min(999, q + 1));
                  }}
                  aria-label={pick(lang, "Increase quantity", "संख्या वाढवा")}
                >
                  +
                </button>
              </div>
            )}

            <div className="flex-1">
              {outOfStock ? (
                <button
                  type="button"
                  disabled
                  className="w-full cursor-not-allowed rounded-lg bg-stone-200 px-6 py-3 text-sm font-semibold text-stone-500"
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
                  unitPrice={unitPrice}
                  regularPrice={Number(product.regular_price)}
                  category={product.category}
                  imageUrl={product.image_url}
                  stockQty={product.stock_qty}
                  qty={qty}
                  className="w-full rounded-lg bg-brand-700 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-800 data-[added=true]:bg-brand-100 data-[added=true]:text-brand-900"
                />
              )}
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-stone-200 pt-4 text-sm">
            <Link
              href="/cart"
              className="inline-flex items-center gap-2 font-semibold text-brand-700 hover:underline"
            >
              <CartIcon className="size-4" />
              <T en="Go to cart" mr="कार्टवर जा" />
            </Link>

            {waDigits && (
              <a
                href={`https://wa.me/${waDigits}?text=${waText}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 font-medium text-stone-600 hover:text-brand-700 hover:underline"
              >
                <ChatIcon className="size-4" />
                <T
                  en="Ask about this medicine on WhatsApp"
                  mr="WhatsApp वर या औषधाबद्दल विचारा"
                />
              </a>
            )}
          </div>
        </div>
      </section>

      {hasMedicineInfoContent(medicineInfo) && medicineInfo && (
        <section
          aria-labelledby="about-medicine-title"
          className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-7"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-700">
            <T en="Medicine reference" mr="औषधाची संदर्भ माहिती" />
          </p>
          <h2
            id="about-medicine-title"
            className="mt-1 font-display text-xl font-semibold text-stone-900 sm:text-2xl"
          >
            <T en="About this medicine" mr="या औषधाविषयी" />
          </h2>

          {(medicineInfo.source_substance_en?.trim() ||
            medicineInfo.source_substance_mr?.trim() ||
            medicineInfo.form_en?.trim() ||
            medicineInfo.form_mr?.trim() ||
            product.brand ||
            product.pack_size) && (
            <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {(medicineInfo.source_substance_en?.trim() ||
                medicineInfo.source_substance_mr?.trim()) && (
                <div className="rounded-xl border border-stone-200 bg-stone-50/70 p-3.5">
                  <dt className="text-xs font-semibold uppercase tracking-wide text-stone-500">
                    <T en="Source substance" mr="मूळ घटक" />
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-stone-900">
                    <T
                      en={
                        medicineInfo.source_substance_en?.trim() ||
                        medicineInfo.source_substance_mr?.trim()
                      }
                      mr={
                        medicineInfo.source_substance_mr?.trim() ||
                        medicineInfo.source_substance_en?.trim()
                      }
                    />
                  </dd>
                </div>
              )}

              {(medicineInfo.form_en?.trim() ||
                medicineInfo.form_mr?.trim()) && (
                <div className="rounded-xl border border-stone-200 bg-stone-50/70 p-3.5">
                  <dt className="text-xs font-semibold uppercase tracking-wide text-stone-500">
                    <T en="Form" mr="स्वरूप" />
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-stone-900">
                    <T
                      en={
                        medicineInfo.form_en?.trim() ||
                        medicineInfo.form_mr?.trim()
                      }
                      mr={
                        medicineInfo.form_mr?.trim() ||
                        medicineInfo.form_en?.trim()
                      }
                    />
                  </dd>
                </div>
              )}

              {product.brand && (
                <div className="rounded-xl border border-stone-200 bg-stone-50/70 p-3.5">
                  <dt className="text-xs font-semibold uppercase tracking-wide text-stone-500">
                    <T en="Brand" mr="कंपनी" />
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-stone-900">
                    {product.brand}
                  </dd>
                </div>
              )}

              {product.pack_size && (
                <div className="rounded-xl border border-stone-200 bg-stone-50/70 p-3.5">
                  <dt className="text-xs font-semibold uppercase tracking-wide text-stone-500">
                    <T en="Pack size" mr="पॅक आकार" />
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-stone-900">
                    {product.pack_size}
                  </dd>
                </div>
              )}
            </dl>
          )}

          {(medicineInfo.about_en?.trim() || medicineInfo.about_mr?.trim()) && (
            <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-stone-700 sm:text-base">
              <T
                en={
                  medicineInfo.about_en?.trim() ||
                  medicineInfo.about_mr?.trim()
                }
                mr={
                  medicineInfo.about_mr?.trim() ||
                  medicineInfo.about_en?.trim()
                }
              />
            </p>
          )}
        </section>
      )}

      <PotencyGuide />
    </main>
  );
}
