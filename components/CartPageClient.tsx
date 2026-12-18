"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  buildOrderInsertPayload,
  buildOrderWhatsAppMessage,
  digitsOnly,
  emptyOrderForm,
  loadSavedCustomerForm,
  saveCustomerForm,
  validateOrderForm,
  type CustomerType,
  type DeliveryMethod,
  type OrderCustomerForm,
  type OutOfStockPref,
  type PaymentMethod,
} from "../lib/orderForm";
import { supabase } from "../lib/supabase";
import {
  resolvePackPricing,
  resolveStockStatus,
  rupees,
} from "../lib/pricing";
import { FREE_DELIVERY_THRESHOLD } from "../lib/shop";
import { isMissingStockStatusError } from "../lib/productColumns";
import {
  cartLineKey,
  MAX_CART_ITEMS,
  useCart,
  useHydrated,
  type CartItem,
} from "./CartProvider";
import ConfirmDialog from "./ConfirmDialog";
import ProductThumb from "./ProductThumb";
import { CartIcon } from "./Icons";
import T from "./T";
import { pick, useLang } from "./useLang";

type Props = { whatsappNumber: string | null; showPrices: boolean };

const r2 = (n: number) => Math.round(n * 100) / 100;

function CartThumb({ item }: { item: CartItem }) {
  return (
    <ProductThumb
      category={item.category ?? null}
      imageUrl={item.imageUrl ?? null}
      name={item.name}
      brand={item.brand}
      potency={item.potency}
      size={160}
      backdrop={false}
      className="size-16 shrink-0 overflow-hidden rounded-xl bg-[radial-gradient(circle_at_50%_35%,#ffffff_0%,#e1e9e4_100%)] sm:size-20"
      imgPadding="p-1"
    />
  );
}

function QtyControl({
  qty,
  onChange,
}: {
  qty: number;
  onChange: (n: number) => void;
}) {
  const lang = useLang();
  const [draft, setDraft] = useState<string | null>(null);

  function commit() {
    if (draft === null) return;
    const n = parseInt(draft, 10);
    if (Number.isFinite(n) && n >= 1) onChange(Math.min(n, 999));
    setDraft(null);
  }

  const btn =
    "flex h-9 w-9 items-center justify-center text-lg text-white hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-50";

  return (
    <div className="inline-flex items-center overflow-hidden rounded-md bg-brand-700">
      <button
        type="button"
        className={btn}
        onClick={() => onChange(Math.max(1, qty - 1))}
        disabled={qty <= 1}
        aria-label={pick(lang, "Decrease quantity", "संख्या कमी करा")}
      >
        −
      </button>
      <input
        className="h-9 w-12 bg-white text-center text-sm font-semibold text-stone-900 outline-none"
        inputMode="numeric"
        aria-label={pick(lang, "Quantity", "संख्या")}
        value={draft ?? String(qty)}
        onChange={(e) =>
          setDraft(e.target.value.replace(/\D/g, "").slice(0, 3))
        }
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") (e.target as HTMLInputElement).blur();
        }}
      />
      <button
        type="button"
        className={btn}
        onClick={() => onChange(Math.min(999, qty + 1))}
        aria-label={pick(lang, "Increase quantity", "संख्या वाढवा")}
      >
        +
      </button>
    </div>
  );
}

export default function CartPageClient({ whatsappNumber, showPrices }: Props) {
  const lang = useLang();
  const router = useRouter();
  const hydrated = useHydrated();
  const { items: cartItems, setQty, removeItem, clear, updatePrices } =
    useCart();
  const items = useMemo(
    () => (hydrated ? cartItems : []),
    [hydrated, cartItems],
  );
  const [form, setForm] = useState<OrderCustomerForm>(emptyOrderForm);
  const [touched, setTouched] = useState<
    Partial<Record<keyof OrderCustomerForm, boolean>>
  >({});
  const [unavailable, setUnavailable] = useState<Set<string>>(new Set());
  const [showPriceNotice, setShowPriceNotice] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<ReactNode>(null);
  const [sentOrderWaUrl, setSentOrderWaUrl] = useState<string | null>(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [freeDeliveryNoticeOpen, setFreeDeliveryNoticeOpen] = useState(false);

  useEffect(() => {
    if (items.length === 0 || !sentOrderWaUrl) return;
    let active = true;
    queueMicrotask(() => {
      if (active) setSentOrderWaUrl(null);
    });
    return () => {
      active = false;
    };
  }, [items.length, sentOrderWaUrl]);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      const saved = loadSavedCustomerForm();
      if (active && Object.keys(saved).length > 0) {
        setForm((prev) => ({ ...prev, ...saved }));
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const idKey = [...new Set(items.map((i) => String(i.id)))].join(",");

  // Re-check live prices, stock and availability whenever the set of items changes
  useEffect(() => {
    if (!idKey) return;
    let cancelled = false;
    const ids = idKey.split(",");

    const fetchCartProducts = async () => {
      type CartCheckRow = {
        id: number | string;
        pack_size?: string | null;
        pack_prices?: unknown;
        regular_price: number;
        sale_price: number | null;
        sale_ends_at: string | null;
        in_stock: boolean | null;
        stock_status?: string | null;
        stock_qty?: number | null;
      };
      const primary = await supabase
        .from("products")
        .select(
          "id, pack_size, pack_prices, regular_price, sale_price, sale_ends_at, in_stock, stock_status, stock_qty",
        )
        .in("id", ids);
      let data = primary.data as CartCheckRow[] | null;
      let error = primary.error;
      if (isMissingStockStatusError(error?.message)) {
        const legacy = await supabase
          .from("products")
          .select(
            "id, pack_size, regular_price, sale_price, sale_ends_at, in_stock, stock_qty",
          )
          .in("id", ids);
        data = legacy.data as CartCheckRow[] | null;
        error = legacy.error;
      }
      if (cancelled || error || !data) return;

      const byId = new Map(data.map((row) => [String(row.id), row]));
      const gone = new Set<string>();
      const updates: {
        id: CartItem["id"];
        packSize: string | null;
        unitPrice: number;
        regularPrice: number;
        stockQty: number | null;
      }[] = [];
      let priceChanged = false;

      for (const item of items) {
        const row = byId.get(String(item.id));
        if (
          !row ||
          resolveStockStatus(row.in_stock, row.stock_status, row.stock_qty) ===
          "out_of_stock"
        ) {
          gone.add(String(item.id));
          continue;
        }
        const resolved = resolvePackPricing(row, item.packSize);
        const regularPrice = resolved.regularPrice;
        const unitPrice = resolved.unitPrice;
        if (unitPrice !== item.unitPrice) priceChanged = true;
        if (
          unitPrice !== item.unitPrice ||
          regularPrice !== item.regularPrice ||
          item.stockQty !== null
        ) {
          updates.push({
            id: item.id,
            packSize: item.packSize,
            unitPrice,
            regularPrice,
            stockQty: null,
          });
        }
      }

      setUnavailable(gone);
      if (updates.length > 0) updatePrices(updates);
      setShowPriceNotice(priceChanged);
    };

    void fetchCartProducts();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idKey, updatePrices]);

  const available = items.filter((i) => !unavailable.has(String(i.id)));
  const hasStockIssue = unavailable.size > 0;
  const units = available.reduce((s, i) => s + i.qty, 0);
  const total = r2(available.reduce((s, i) => s + i.unitPrice * i.qty, 0));
  const regularTotal = r2(
    available.reduce(
      (s, i) => s + Math.max(i.regularPrice, i.unitPrice) * i.qty,
      0,
    ),
  );
  const saved = r2(Math.max(0, regularTotal - total));

  const number = (whatsappNumber ?? "").replace(/\D/g, "");
  const errors = validateOrderForm(form);
  const formValid = Object.keys(errors).length === 0;
  const canSend =
    available.length > 0 && formValid && number.length > 0 && !submitting;

  function patchForm(patch: Partial<OrderCustomerForm>) {
    setForm((prev) => {
      const next = { ...prev, ...patch };
      saveCustomerForm(next);
      return next;
    });
    setSubmitError(null);
  }

  function touch<K extends keyof OrderCustomerForm>(k: K) {
    setTouched((prev) => (prev[k] ? prev : { ...prev, [k]: true }));
  }

  function selectDelivery(method: Exclude<DeliveryMethod, "">) {
    let nextPayment = form.paymentMethod;
    if (method === "pickup" && (nextPayment === "cod" || nextPayment === "upi_delivery")) {
      nextPayment = "";
    }
    if (method === "delivery" && nextPayment === "pay_at_shop") {
      nextPayment = "";
    }
    touch("deliveryMethod");
    patchForm({ deliveryMethod: method, paymentMethod: nextPayment });
  }

  async function send() {
    if (!canSend) return;
    setSubmitting(true);
    setSubmitError(null);
    saveCustomerForm(form);

    try {
      const payload = buildOrderInsertPayload({
        items: available,
        hasStockIssue,
        lang,
        form,
      });

      const { error } = await supabase.rpc("create_order", {
        p_order: payload,
      });
      if (error) {
        const errorMessage = error.message.toLowerCase();
        if (error.code === "PGRST202" || error.message.includes("create_order")) {
          setSubmitError(
            <T
              en="Could not save order: the secure order migration has not been run yet."
              mr="ऑर्डर सेव्ह होऊ शकली नाही: सुरक्षित ऑर्डर माइग्रेशन चालवलेले नाही."
            />,
          );
        } else if (
          errorMessage.includes("unavailable") ||
          errorMessage.includes("pack")
        ) {
          setSubmitError(
            <T
              en="A product or pack in your cart has changed. Please review your cart and try again."
              mr="तुमच्या कार्टमधील उत्पादन किंवा पॅक बदलला आहे. कृपया कार्ट तपासून पुन्हा प्रयत्न करा."
            />,
          );
        } else {
          setSubmitError(
            <T
              en="Could not save your order. Please try again."
              mr="ऑर्डर सेव्ह होऊ शकली नाही. कृपया पुन्हा प्रयत्न करा."
            />,
          );
        }
        setSubmitting(false);
        return;
      }

      const text = buildOrderWhatsAppMessage({
        items: available,
        form,
        showPrices,
        total,
        hasStockIssue,
      });
      const waUrl = `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
      setSubmitting(false);
      window.open(waUrl, "_blank", "noopener");
      setSentOrderWaUrl(waUrl);
      setForm((prev) => ({ ...prev, orderNote: "" }));
      clear();
    } catch {
      setSubmitError(
        <T
          en="Could not save your order. Check your connection and try again."
          mr="ऑर्डर सेव्ह होऊ शकली नाही. इंटरनेट तपासून पुन्हा प्रयत्न करा."
        />,
      );
      setSubmitting(false);
    }
  }

  function handleSendClick() {
    if (!canSend) return;
    if (total < FREE_DELIVERY_THRESHOLD) {
      setFreeDeliveryNoticeOpen(true);
      return;
    }
    void send();
  }

  const fieldCls = (hasErr?: boolean) =>
    `mt-1 w-full rounded-lg border bg-white px-3 py-2 text-sm text-stone-900 outline-none focus:ring-2 focus:ring-brand-600/20 ${hasErr
      ? "border-rose-400 focus:border-rose-500"
      : "border-stone-300 focus:border-brand-600"
    }`;

  const firstError = Object.values(errors)[0];
  let hint: ReactNode = null;
  if (number && !formValid) {
    if (available.length === 0) {
      hint = (
        <T
          en="Add an available item to place an order."
          mr="ऑर्डर देण्यासाठी उपलब्ध औषध टाका."
        />
      );
    } else if (firstError) {
      hint = <T en={firstError.en} mr={firstError.mr} />;
    }
  } else if (number && available.length === 0) {
    hint = (
      <T
        en="Add an available item to place an order."
        mr="ऑर्डर देण्यासाठी उपलब्ध औषध टाका."
      />
    );
  }

  if (items.length === 0) {
    if (sentOrderWaUrl) {
      return (
        <main className="mx-auto max-w-xl px-4 py-20 text-center">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
            <svg
              aria-hidden="true"
              className="size-10"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              viewBox="0 0 24 24"
            >
              <path d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h1 className="mt-6 text-2xl font-semibold text-stone-900">
            <T en="Order ready on WhatsApp!" mr="ऑर्डर WhatsApp वर तयार आहे!" />
          </h1>
          <p className="mt-2 text-stone-600">
            <T
              en="Your cart has been cleared. Press Send in WhatsApp to finish placing your order."
              mr="तुमचे कार्ट रिकामे झाले आहे. ऑर्डर पूर्ण करण्यासाठी WhatsApp मध्ये Send दाबा."
            />
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <a
              href={sentOrderWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block rounded-full bg-[#25D366] px-6 py-3 text-sm font-semibold text-white hover:brightness-95"
            >
              <T en="Open WhatsApp" mr="WhatsApp उघडा" />
            </a>
            <Link
              href="/products"
              className="inline-block rounded-full border border-stone-300 bg-white px-6 py-3 text-sm font-semibold text-stone-800 hover:border-brand-600"
            >
              <T en="Browse medicines" mr="औषधे पाहा" />
            </Link>
          </div>
        </main>
      );
    }
    return (
      <main className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-brand-50 text-brand-700">
          <CartIcon className="size-10" />
        </div>
        <h1 className="mt-6 text-2xl font-semibold text-stone-900">
          <T en="Your cart is empty" mr="तुमचे कार्ट रिकामे आहे" />
        </h1>
        <p className="mt-2 text-stone-600">
          <T
            en="Browse our medicines and add what you need."
            mr="आमची औषधे पाहा आणि हवी ती कार्टमध्ये टाका."
          />
        </p>
        <Link
          href="/products"
          className="mt-6 inline-block rounded-full bg-brand-700 px-7 py-3 text-sm font-semibold text-white hover:bg-brand-800"
        >
          <T en="Browse medicines" mr="औषधे पाहा" />
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="rounded-xl border border-brand-100 bg-brand-50 px-4 py-3 text-sm text-brand-900">
        <T
          en="Prices shown are today’s prices. We confirm availability and delivery with you on WhatsApp."
          mr="दाखवलेल्या किमती आजच्या आहेत. उपलब्धता आणि डिलिव्हरी आम्ही WhatsApp वर तुमच्याशी निश्चित करतो."
        />
      </div>
      {showPriceNotice && (
        <div
          className="mt-3 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900"
          role="status"
        >
          <T
            en="Some prices were updated to today’s prices."
            mr="काही किमती आजच्या किमतींनुसार बदलल्या आहेत."
          />
        </div>
      )}

      <div className="mt-5 grid gap-6 lg:grid-cols-[1fr_22rem] lg:items-start">
        <div className="space-y-6">
          <section className="overflow-hidden rounded-xl border border-stone-200 bg-white">
            <div className="flex items-center justify-between bg-brand-50 px-4 py-3">
              <h1 className="font-semibold text-stone-900">
                <T
                  en={`Total ${items.length} ${items.length === 1 ? "item" : "items"}`}
                  mr={`एकूण ${items.length} औषधे`}
                />
              </h1>
              <button
                type="button"
                onClick={() => setConfirmClearOpen(true)}
                className="text-sm font-medium text-brand-700 hover:underline"
              >
                <T en="Remove all items" mr="सर्व काढा" />
              </button>
            </div>

            <ul className="divide-y divide-stone-100">
              {items.map((it) => {
                const gone = unavailable.has(String(it.id));
                const details = it.packSize ?? "";
                const off =
                  it.regularPrice > it.unitPrice
                    ? Math.round((1 - it.unitPrice / it.regularPrice) * 100)
                    : 0;
                return (
                  <li
                    key={cartLineKey(it.id, it.packSize)}
                    className={`p-4 ${gone ? "bg-stone-50" : ""}`}
                  >
                    <div className="flex gap-4">
                      <div className={gone ? "opacity-50" : ""}>
                        <CartThumb item={it} />
                      </div>
                      <div className="min-w-0 flex-1">
                        {it.brand && (
                          <p className="text-xs font-semibold uppercase tracking-wide text-brand-700">
                            {it.brand}
                          </p>
                        )}
                        <h2 className="font-semibold leading-snug text-stone-900">
                          {gone ? (
                            it.name
                          ) : (
                            <Link
                              href={`/products/${it.id}`}
                              className="hover:text-brand-700 hover:underline"
                            >
                              {it.name}
                            </Link>
                          )}
                        </h2>
                        {details && (
                          <p className="mt-0.5 text-sm text-stone-500">
                            {details}
                          </p>
                        )}

                        {gone ? (
                          <p className="mt-2 text-sm font-medium text-rose-700">
                            <T
                              en="No longer available. This item is left out of your order."
                              mr="आता उपलब्ध नाही. हे औषध तुमच्या ऑर्डरमध्ये धरलेले नाही."
                            />
                          </p>
                        ) : showPrices && it.unitPrice > 0 ? (
                          <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
                            {off > 0 && (
                              <span className="text-sm font-medium text-rose-600 line-through">
                                {rupees(it.regularPrice)}
                              </span>
                            )}
                            <span
                              className={`font-semibold ${off > 0 ? "text-emerald-700" : "text-stone-900"}`}
                            >
                              {rupees(it.unitPrice)}
                            </span>
                            {off > 0 && (
                              <span className="rounded bg-rose-600/10 px-2 py-0.5 text-xs font-semibold text-rose-700">
                                <T en={`${off}% OFF`} mr={`${off}% सूट`} />
                              </span>
                            )}
                          </p>
                        ) : (
                          <p className="mt-2 text-xs text-stone-500">
                            <T
                              en="Price confirmed on WhatsApp"
                              mr="किंमत WhatsApp वर निश्चित होईल"
                            />
                          </p>
                        )
                        }

                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                      {gone ? (
                        <span />
                      ) : (
                        <QtyControl
                          qty={it.qty}
                          onChange={(n) => setQty(it.id, n, it.packSize)}
                        />
                      )}
                      <div className="flex items-center gap-5">
                        {!gone && showPrices && it.unitPrice > 0 && (
                          <p className="text-sm text-stone-600">
                            <T en="Sub total:" mr="एकूण:" />{" "}
                            <span className="font-semibold text-stone-900">
                              {rupees(r2(it.unitPrice * it.qty))}
                            </span>
                          </p>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setSentOrderWaUrl(null);
                            removeItem(it.id, it.packSize);
                          }}
                          className="text-sm font-medium text-rose-700 hover:underline"
                        >
                          <T en="Remove" mr="काढा" />
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          {items.length >= MAX_CART_ITEMS && (
            <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
              <T
                en={`Your cart holds up to ${MAX_CART_ITEMS} different medicines. Send this order first, then start a new one.`}
                mr={`तुमच्या कार्टमध्ये जास्तीत जास्त ${MAX_CART_ITEMS} वेगवेगळी औषधे राहू शकतात. आधी ही ऑर्डर पाठवा, मग नवीन सुरू करा.`}
              />
            </p>
          )}

          <section className="rounded-xl border border-stone-200 bg-white p-5">
            <h2 className="font-semibold text-stone-900">
              <T en="Your details" mr="तुमची माहिती" />
            </h2>
            <p className="mt-1 text-sm text-stone-500">
              <T
                en="We remember these details on this device for your next order."
                mr="पुढच्या ऑर्डरसाठी ही माहिती या डिव्हाइसवर लक्षात ठेवली जाते."
              />
            </p>

            <div className="mt-5 space-y-5">
              {/* Name, Phone, Alternate phone */}
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-medium text-stone-700">
                  <T en="Your name *" mr="तुमचे नाव *" />
                  <input
                    className={fieldCls(touched.name && !!errors.name)}
                    value={form.name}
                    onChange={(e) => patchForm({ name: e.target.value })}
                    onBlur={() => touch("name")}
                    aria-invalid={touched.name && !!errors.name}
                    maxLength={80}
                    autoComplete="name"
                    required
                  />
                  {touched.name && errors.name && (
                    <span
                      role="alert"
                      className="mt-1 block text-xs text-rose-700"
                    >
                      <T en={errors.name.en} mr={errors.name.mr} />
                    </span>
                  )}
                </label>

                <label className="block text-sm font-medium text-stone-700">
                  <T en="Phone number (10 digits) *" mr="फोन नंबर (10 अंकी) *" />
                  <input
                    className={fieldCls(touched.phone && !!errors.phone)}
                    value={form.phone}
                    onChange={(e) =>
                      patchForm({ phone: digitsOnly(e.target.value, 10) })
                    }
                    onBlur={() => touch("phone")}
                    aria-invalid={touched.phone && !!errors.phone}
                    maxLength={10}
                    inputMode="numeric"
                    autoComplete="tel"
                    placeholder="9876543210"
                    required
                  />
                  {touched.phone && errors.phone && (
                    <span
                      role="alert"
                      className="mt-1 block text-xs text-rose-700"
                    >
                      <T en={errors.phone.en} mr={errors.phone.mr} />
                    </span>
                  )}
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-medium text-stone-700">
                  <T
                    en="Alternate phone (optional)"
                    mr="पर्यायी फोन नंबर (ऐच्छिक)"
                  />
                  <input
                    className={fieldCls(touched.altPhone && !!errors.altPhone)}
                    value={form.altPhone}
                    onChange={(e) =>
                      patchForm({ altPhone: digitsOnly(e.target.value, 10) })
                    }
                    onBlur={() => touch("altPhone")}
                    aria-invalid={touched.altPhone && !!errors.altPhone}
                    maxLength={10}
                    inputMode="numeric"
                    placeholder="9876543210"
                  />
                  {touched.altPhone && errors.altPhone && (
                    <span
                      role="alert"
                      className="mt-1 block text-xs text-rose-700"
                    >
                      <T en={errors.altPhone.en} mr={errors.altPhone.mr} />
                    </span>
                  )}
                </label>

                {/* Customer type (optional) */}
                <fieldset>
                  <legend className="text-sm font-medium text-stone-700">
                    <T en="Customer type (optional)" mr="ग्राहक प्रकार (ऐच्छिक)" />
                  </legend>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {(
                      [
                        ["customer", "Customer", "ग्राहक"],
                        ["doctor", "Doctor", "डॉक्टर"],
                        ["retailer", "Medical retailer", "मेडिकल दुकानदार"],
                      ] as [Exclude<CustomerType, "">, string, string][]
                    ).map(([val, en, mr]) => {
                      const active = form.customerType === val;
                      return (
                        <button
                          key={val}
                          type="button"
                          aria-pressed={active}
                          onClick={() =>
                            patchForm({
                              customerType: active ? "" : val,
                              ...(active || val === "customer"
                                ? { gstNumber: "" }
                                : {}),
                            })
                          }
                          className={`rounded-full border px-3.5 py-1.5 text-xs font-medium ${active
                            ? "border-brand-700 bg-brand-700 text-white"
                            : "border-stone-300 bg-white text-stone-700 hover:border-brand-600"
                            }`}
                        >
                          <T en={en} mr={mr} />
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              </div>

              {(form.customerType === "doctor" ||
                form.customerType === "retailer") && (
                  <label className="block max-w-sm text-sm font-medium text-stone-700">
                    <T en="GST number (optional)" mr="GST नंबर (ऐच्छिक)" />
                    <input
                      className={fieldCls(
                        touched.gstNumber && !!errors.gstNumber,
                      )}
                      value={form.gstNumber}
                      onChange={(e) =>
                        patchForm({
                          gstNumber: e.target.value
                            .toUpperCase()
                            .replace(/[^0-9A-Z]/g, "")
                            .slice(0, 15),
                        })
                      }
                      onBlur={() => touch("gstNumber")}
                      aria-invalid={touched.gstNumber && !!errors.gstNumber}
                      maxLength={15}
                      placeholder="27ABCDE1234F1Z5"
                    />
                    {touched.gstNumber && errors.gstNumber && (
                      <span
                        role="alert"
                        className="mt-1 block text-xs text-rose-700"
                      >
                        <T en={errors.gstNumber.en} mr={errors.gstNumber.mr} />
                      </span>
                    )}
                  </label>
                )}

              {/* Delivery method (required radio) */}
              <fieldset>
                <legend className="text-sm font-medium text-stone-700">
                  <T en="Delivery method *" mr="डिलिव्हरी पद्धत *" />
                </legend>
                <div className="mt-2 grid gap-3 sm:grid-cols-2">
                  {(
                    [
                      [
                        "pickup",
                        "Pickup from shop",
                        "दुकानातून घेणार",
                        "Collect directly from Suman Homoeo Pharmacy",
                        "थेट फार्मसीमधून गोळा करा",
                      ],
                      [
                        "delivery",
                        "Home delivery",
                        "घरपोच डिलिव्हरी",
                        "Enter your delivery address below",
                        "खाली डिलिव्हरीचा पत्ता लिहा",
                      ],
                    ] as [
                      Exclude<DeliveryMethod, "">,
                      string,
                      string,
                      string,
                      string,
                    ][]
                  ).map(([val, en, mr, subEn, subMr]) => {
                    const active = form.deliveryMethod === val;
                    return (
                      <label
                        key={val}
                        className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 text-sm ${active
                          ? "border-brand-700 bg-brand-50/70"
                          : "border-stone-300 bg-white hover:border-brand-600"
                          }`}
                      >
                        <input
                          type="radio"
                          name="deliveryMethod"
                          value={val}
                          checked={active}
                          onChange={() => selectDelivery(val)}
                          className="mt-0.5 accent-brand-700"
                        />
                        <span>
                          <span className="block font-semibold text-stone-900">
                            <T en={en} mr={mr} />
                          </span>
                          <span className="block text-xs text-stone-500">
                            <T en={subEn} mr={subMr} />
                          </span>
                        </span>
                      </label>
                    );
                  })}
                </div>
                {touched.deliveryMethod && errors.deliveryMethod && (
                  <p role="alert" className="mt-1 text-xs text-rose-700">
                    <T
                      en={errors.deliveryMethod.en}
                      mr={errors.deliveryMethod.mr}
                    />
                  </p>
                )}
              </fieldset>

              {/* Home delivery address */}
              {form.deliveryMethod === "delivery" && (
                <div className="space-y-4 rounded-xl border border-stone-200 bg-stone-50/60 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-stone-600">
                    <T en="Delivery address" mr="डिलिव्हरीचा पत्ता" />
                  </p>
                  <label className="block text-sm font-medium text-stone-700">
                    <T
                      en="Address line (house / shop / street) *"
                      mr="पत्ता (घर / दुकान / रस्ता) *"
                    />
                    <input
                      className={fieldCls(
                        touched.addressLine && !!errors.addressLine,
                      )}
                      value={form.addressLine}
                      onChange={(e) =>
                        patchForm({ addressLine: e.target.value })
                      }
                      onBlur={() => touch("addressLine")}
                      aria-invalid={touched.addressLine && !!errors.addressLine}
                      maxLength={160}
                      autoComplete="street-address"
                      required
                    />
                    {touched.addressLine && errors.addressLine && (
                      <span
                        role="alert"
                        className="mt-1 block text-xs text-rose-700"
                      >
                        <T en={errors.addressLine.en} mr={errors.addressLine.mr} />
                      </span>
                    )}
                  </label>

                  <div className="grid gap-4 sm:grid-cols-3">
                    <label className="block text-sm font-medium text-stone-700">
                      <T en="Village / Area *" mr="गाव / परिसर *" />
                      <input
                        className={fieldCls(
                          touched.villageArea && !!errors.villageArea,
                        )}
                        value={form.villageArea}
                        onChange={(e) =>
                          patchForm({ villageArea: e.target.value })
                        }
                        onBlur={() => touch("villageArea")}
                        aria-invalid={
                          touched.villageArea && !!errors.villageArea
                        }
                        maxLength={80}
                        required
                      />
                      {touched.villageArea && errors.villageArea && (
                        <span
                          role="alert"
                          className="mt-1 block text-xs text-rose-700"
                        >
                          <T
                            en={errors.villageArea.en}
                            mr={errors.villageArea.mr}
                          />
                        </span>
                      )}
                    </label>

                    <label className="block text-sm font-medium text-stone-700">
                      <T en="City / Town *" mr="शहर / तालुका *" />
                      <input
                        className={fieldCls(touched.city && !!errors.city)}
                        value={form.city}
                        onChange={(e) => patchForm({ city: e.target.value })}
                        onBlur={() => touch("city")}
                        aria-invalid={touched.city && !!errors.city}
                        maxLength={80}
                        autoComplete="address-level2"
                        required
                      />
                      {touched.city && errors.city && (
                        <span
                          role="alert"
                          className="mt-1 block text-xs text-rose-700"
                        >
                          <T en={errors.city.en} mr={errors.city.mr} />
                        </span>
                      )}
                    </label>

                    <label className="block text-sm font-medium text-stone-700">
                      <T en="PIN code (6 digits) *" mr="पिन कोड (6 अंकी) *" />
                      <input
                        className={fieldCls(
                          touched.pinCode && !!errors.pinCode,
                        )}
                        value={form.pinCode}
                        onChange={(e) =>
                          patchForm({ pinCode: digitsOnly(e.target.value, 6) })
                        }
                        onBlur={() => touch("pinCode")}
                        aria-invalid={touched.pinCode && !!errors.pinCode}
                        maxLength={6}
                        inputMode="numeric"
                        autoComplete="postal-code"
                        placeholder="413001"
                        required
                      />
                      {touched.pinCode && errors.pinCode && (
                        <span
                          role="alert"
                          className="mt-1 block text-xs text-rose-700"
                        >
                          <T en={errors.pinCode.en} mr={errors.pinCode.mr} />
                        </span>
                      )}
                    </label>
                  </div>

                  <label className="block text-sm font-medium text-stone-700">
                    <T en="Landmark (optional)" mr="जवळची खूण / लँडमार्क (ऐच्छिक)" />
                    <input
                      className={fieldCls(false)}
                      value={form.landmark}
                      onChange={(e) => patchForm({ landmark: e.target.value })}
                      maxLength={100}
                    />
                  </label>
                </div>
              )}

              {/* Preferred payment method (required) */}
              <fieldset>
                <legend className="text-sm font-medium text-stone-700">
                  <T en="Preferred payment method *" mr="पेमेंटची पसंती *" />
                </legend>
                <div className="mt-2 grid gap-2.5 sm:grid-cols-2">
                  {(
                    [
                      ...(form.deliveryMethod !== "pickup"
                        ? [
                          ["cod", "Cash on delivery (COD)", "डिलिव्हरीवर रोख (COD)"],
                          ["upi_delivery", "UPI on delivery", "डिलिव्हरीवर UPI"],
                        ]
                        : []),
                      [
                        "upi_advance",
                        "UPI / bank transfer in advance",
                        "आगाऊ UPI / बँक ट्रान्सफर",
                      ],
                      ...(form.deliveryMethod === "pickup"
                        ? [["pay_at_shop", "Pay at shop", "दुकानात पैसे द्या"]]
                        : []),
                    ] as [Exclude<PaymentMethod, "">, string, string][]
                  ).map(([val, en, mr]) => {
                    const active = form.paymentMethod === val;
                    return (
                      <label
                        key={val}
                        className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm ${active
                          ? "border-brand-700 bg-brand-50/70 font-medium text-stone-900"
                          : "border-stone-300 bg-white text-stone-700 hover:border-brand-600"
                          }`}
                      >
                        <input
                          type="radio"
                          name="paymentMethod"
                          value={val}
                          checked={active}
                          onChange={() => {
                            touch("paymentMethod");
                            patchForm({ paymentMethod: val });
                          }}
                          className="accent-brand-700"
                        />
                        <T en={en} mr={mr} />
                      </label>
                    );
                  })}
                </div>
                {touched.paymentMethod && errors.paymentMethod && (
                  <p role="alert" className="mt-1 text-xs text-rose-700">
                    <T
                      en={errors.paymentMethod.en}
                      mr={errors.paymentMethod.mr}
                    />
                  </p>
                )}
              </fieldset>

              {/* If item out of stock (only shown when cart has unavailable or low-stock excess items) */}
              {hasStockIssue && (
                <fieldset>
                  <legend className="text-sm font-medium text-stone-700">
                    <T
                      en="If any item is out of stock (optional)"
                      mr="एखादे औषध उपलब्ध नसल्यास (ऐच्छिक)"
                    />
                  </legend>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {(
                      [
                        ["call_me", "Call me", "मला फोन करा"],
                        ["send_similar", "Send similar", "सारखेच दुसरे पाठवा"],
                      ] as [Exclude<OutOfStockPref, "">, string, string][]
                    ).map(([val, en, mr]) => {
                      const active = form.outOfStockPref === val;
                      return (
                        <button
                          key={val}
                          type="button"
                          aria-pressed={active}
                          onClick={() =>
                            patchForm({ outOfStockPref: active ? "" : val })
                          }
                          className={`rounded-full border px-3.5 py-1.5 text-xs font-medium ${active
                            ? "border-brand-700 bg-brand-700 text-white"
                            : "border-stone-300 bg-white text-stone-700 hover:border-brand-600"
                            }`}
                        >
                          <T en={en} mr={mr} />
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              )}

              {/* Order note (optional) */}
              <label className="block text-sm font-medium text-stone-700">
                <T en="Order note (optional)" mr="ऑर्डरबद्दल सूचना (ऐच्छिक)" />
                <textarea
                  className={fieldCls(false)}
                  rows={2}
                  value={form.orderNote}
                  onChange={(e) => patchForm({ orderNote: e.target.value })}
                  maxLength={500}
                  placeholder={pick(
                    lang,
                    "Any delivery timing or packing note…",
                    "वेळेबद्दल किंवा पॅकिंगबद्दल काही खास सूचना असल्यास लिहा…",
                  )}
                />
              </label>
            </div>
          </section>
        </div>

        <aside className="overflow-hidden rounded-xl border border-stone-200 bg-white lg:sticky lg:top-40">
          <h2 className="bg-brand-50 px-4 py-3 font-semibold text-stone-900">
            <T en="Payment details" mr="बिलाचा तपशील" />
          </h2>
          <dl className="space-y-3 px-4 py-4 text-sm">
            <div className="flex justify-between text-stone-600">
              <dt>
                <T
                  en={`Items (${units} ${units === 1 ? "unit" : "units"})`}
                  mr={`औषधे (${units} नग)`}
                />
              </dt>
              <dd>{available.length}</dd>
            </div>
            {showPrices && total > 0 && (
              <>
                <div className="flex justify-between text-stone-700">
                  <dt>
                    <T en="Total at regular price" mr="मूळ किमतीनुसार एकूण" />
                  </dt>
                  <dd>{rupees(regularTotal)}</dd>
                </div>
                {saved > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <dt>
                      <T en="Item discount" mr="सूट" />
                    </dt>
                    <dd>− {rupees(saved)}</dd>
                  </div>
                )}
              </>
            )}
            <div className="flex justify-between text-stone-700">
              <dt>
                <T en="Delivery" mr="डिलिव्हरी" />
              </dt>
              <dd className="text-right">
                {form.deliveryMethod === "pickup" ? (
                  <T en="Pickup from shop" mr="दुकानातून घेणार" />
                ) : form.deliveryMethod === "delivery" ? (
                  <T en="Home delivery" mr="घरपोच डिलिव्हरी" />
                ) : (
                  <T en="Confirmed on WhatsApp" mr="WhatsApp वर ठरवू" />
                )}
              </dd>
            </div>
          </dl>

          {showPrices && saved > 0 && (
            <div className="flex justify-between bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
              <span>
                <T en="You saved" mr="तुमची बचत" />
              </span>
              <span>{rupees(saved)}</span>
            </div>
          )}

          {showPrices && total > 0 && (
            <div className="flex items-baseline justify-between border-t border-stone-100 px-4 py-4">
              <span className="font-semibold text-stone-900">
                <T en="Estimated total" mr="अंदाजे एकूण" />
              </span>
              <span className="text-xl font-semibold text-stone-900">
                {rupees(total)}
              </span>
            </div>
          )}

          <div className="px-4 pb-4">
            <p className="mb-4 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900">
              <T
                en="Please note: We do not accept returns."
                mr="कृपया नोंद घ्या: खरेदी केलेल्या वस्तू परत स्वीकारल्या जात नाहीत."
              />
            </p>
            <button
              type="button"
              onClick={handleSendClick}
              disabled={!canSend}
              className="w-full rounded-md bg-[#25D366] px-6 py-3 text-sm font-semibold text-white hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? (
                <T en="Saving order…" mr="ऑर्डर सेव्ह होत आहे…" />
              ) : (
                <T en="Send order on WhatsApp" mr="ऑर्डर WhatsApp वर पाठवा" />
              )}
            </button>

            {submitError && (
              <p role="alert" className="mt-3 text-xs font-medium text-rose-700">
                {submitError}
              </p>
            )}

            {!number && (
              <p className="mt-3 text-xs text-rose-700">
                <T
                  en="Ordering is temporarily unavailable. Please contact the shop directly."
                  mr="ऑर्डर सध्या उपलब्ध नाही. कृपया दुकानात थेट संपर्क करा."
                />
              </p>
            )}
            {hint && (
              <p className="mt-3 text-xs font-medium text-rose-700">{hint}</p>
            )}

            <p className="mt-4 text-xs leading-relaxed text-stone-500">
              <T
                en="No payment is taken on this website. Totals are estimates and the final price is confirmed with you on WhatsApp."
                mr="या वेबसाईटवर पैसे घेतले जात नाहीत. एकूण रक्कम अंदाजे आहे; अंतिम किंमत आम्ही WhatsApp वर तुम्हाला सांगू."
              />
            </p>
            <Link
              href="/products"
              className="mt-3 inline-block text-sm font-medium text-brand-700 underline"
            >
              <T en="Continue shopping" mr="खरेदी सुरू ठेवा" />
            </Link>
          </div>
        </aside>
      </div>

      <ConfirmDialog
        open={confirmClearOpen}
        tone="danger"
        title={
          <T
            en="Remove everything from your cart?"
            mr="कार्टमधील सर्व औषधे काढायची का?"
          />
        }
        message={
          <T
            en="All medicines currently in your cart will be removed. Your saved address and contact details will remain saved."
            mr="तुमच्या कार्टमधील सर्व औषधे काढली जातील. तुमचा पत्ता आणि संपर्क माहिती मात्र सेव्ह राहील."
          />
        }
        confirmLabel={<T en="Remove all" mr="सर्व काढा" />}
        cancelLabel={<T en="Keep items" mr="कार्टमध्ये ठेवा" />}
        onCancel={() => setConfirmClearOpen(false)}
        onConfirm={() => {
          setConfirmClearOpen(false);
          setSentOrderWaUrl(null);
          clear();
        }}
      />
      <ConfirmDialog
        open={freeDeliveryNoticeOpen}
        title={
          <T
            en={`Free delivery on orders above ${rupees(FREE_DELIVERY_THRESHOLD)}`}
            mr={`${rupees(FREE_DELIVERY_THRESHOLD)} पेक्षा जास्त ऑर्डरवर मोफत डिलिव्हरी`}
          />
        }
        message={
          <T
            en={`Your current total is ${rupees(total)}. Orders below ${rupees(FREE_DELIVERY_THRESHOLD)} don't qualify for free delivery. Continue to WhatsApp to confirm your order, or keep shopping to add more medicines.`}
            mr={`तुमची सध्याची एकूण रक्कम ${rupees(total)} आहे. ${rupees(FREE_DELIVERY_THRESHOLD)} पेक्षा कमी ऑर्डरवर मोफत डिलिव्हरी मिळणार नाही. ऑर्डर निश्चित करण्यासाठी WhatsApp वर पुढे जा किंवा आणखी औषधे जोडा.`}
          />
        }
        confirmLabel={<T en="Continue to WhatsApp" mr="WhatsApp वर पुढे जा" />}
        cancelLabel={<T en="Keep shopping" mr="खरेदी सुरू ठेवा" />}
        confirmStyle="secondary"
        cancelStyle="primary"
        onCancel={() => {
          setFreeDeliveryNoticeOpen(false);
          router.push("/products");
        }}
        onConfirm={() => {
          setFreeDeliveryNoticeOpen(false);
          void send();
        }}
      />
    </main>
  );
}
