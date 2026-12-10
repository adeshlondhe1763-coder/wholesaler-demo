"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { supabase } from "../lib/supabase";
import { isSaleActive, rupees } from "../lib/pricing";
import { MAX_CART_ITEMS, useCart, type CartItem } from "./CartProvider";
import { Illustration, looks } from "./ProductThumb";
import { CartIcon } from "./Icons";
import T from "./T";
import { pick, useLang } from "./useLang";

type Props = { whatsappNumber: string | null; showPrices: boolean };

const r2 = (n: number) => Math.round(n * 100) / 100;

function CartThumb({ item }: { item: CartItem }) {
  const look = (item.category && looks[item.category]) || looks.Dilutions;
  return (
    <div className="size-16 shrink-0 overflow-hidden rounded-xl bg-[radial-gradient(circle_at_50%_35%,#ffffff_0%,#e1e9e4_100%)] sm:size-20">
      {item.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={item.imageUrl}
          alt={item.name}
          className="size-full object-contain p-1 mix-blend-multiply"
        />
      ) : (
        <Illustration
          look={look}
          name={item.name}
          brand={item.brand ?? ""}
          potency={item.potency ?? ""}
          backdrop={false}
          className="size-full"
        />
      )}
    </div>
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

// The message that arrives on the shop's WhatsApp stays in English
function buildMessage(
  items: CartItem[],
  name: string,
  phone: string,
  showPrices: boolean,
  total: number,
) {
  const lines = items.map((it, i) => {
    const title = [it.name, it.potency].filter(Boolean).join(" ");
    const meta = [it.packSize, it.brand].filter(Boolean).join(", ");
    const base = `${i + 1}. ${title}${meta ? ` (${meta})` : ""} x ${it.qty}`;
    return showPrices ? `${base} @ ${rupees(it.unitPrice)}` : base;
  });

  return [
    "New order enquiry — Suman Homeo Pharmacy",
    `Name: ${name.trim()}`,
    `Phone: ${phone.trim()}`,
    "",
    "Items:",
    ...lines,
    ...(showPrices
      ? [
          "",
          `Approx total: ${rupees(total)}`,
          "(Prices indicative, subject to confirmation)",
        ]
      : []),
  ].join("\n");
}

export default function CartPageClient({ whatsappNumber, showPrices }: Props) {
  const lang = useLang();
  const { items, setQty, removeItem, clear, updatePrices } = useCart();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [unavailable, setUnavailable] = useState<Set<string>>(new Set());
  const [showPriceNotice, setShowPriceNotice] = useState(false);

  const idKey = items.map((i) => String(i.id)).join(",");

  // Re-check live prices, stock and availability whenever the set of items changes
  useEffect(() => {
    if (!idKey) return;
    let cancelled = false;
    const ids = idKey.split(",");

    supabase
      .from("products")
      .select(
        "id, regular_price, sale_price, sale_ends_at, in_stock, stock_qty",
      )
      .in("id", ids)
      .then(({ data, error }) => {
        if (cancelled || error || !data) return;
        const byId = new Map(data.map((row) => [String(row.id), row]));
        const gone = new Set<string>();
        const updates: {
          id: CartItem["id"];
          unitPrice: number;
          regularPrice: number;
          stockQty: number | null;
        }[] = [];
        let priceChanged = false;

        for (const item of items) {
          const row = byId.get(String(item.id));
          if (!row || row.in_stock === false) {
            gone.add(String(item.id));
            continue;
          }
          const regularPrice = Number(row.regular_price);
          const unitPrice = isSaleActive(row.sale_price, row.sale_ends_at)
            ? Number(row.sale_price)
            : regularPrice;
          const stockQty = row.stock_qty ?? null;
          if (unitPrice !== item.unitPrice) priceChanged = true;
          if (
            unitPrice !== item.unitPrice ||
            regularPrice !== item.regularPrice ||
            stockQty !== (item.stockQty ?? null)
          ) {
            updates.push({ id: item.id, unitPrice, regularPrice, stockQty });
          }
        }

        setUnavailable(gone);
        if (updates.length > 0) updatePrices(updates);
        setShowPriceNotice(priceChanged);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idKey, updatePrices]);

  const available = items.filter((i) => !unavailable.has(String(i.id)));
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
  const nameOk = name.trim().length > 0;
  const phoneDigits = phone.replace(/\D/g, "");
  const phoneOk = phoneDigits.length >= 10 && phoneDigits.length <= 15;
  const canSend =
    available.length > 0 && nameOk && phoneOk && number.length > 0;

  function send() {
    if (!canSend) return;
    const text = buildMessage(available, name, phone, showPrices, total);
    window.open(
      `https://wa.me/${number}?text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener",
    );
  }

  const field =
    "mt-1 w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-stone-900";

  let hint: ReactNode = null;
  if (number && !canSend) {
    if (available.length === 0)
      hint = (
        <T
          en="Add an available item to place an order."
          mr="ऑर्डर देण्यासाठी उपलब्ध औषध टाका."
        />
      );
    else if (!nameOk)
      hint = (
        <T
          en="Enter your name to send your order."
          mr="ऑर्डर पाठवण्यासाठी तुमचे नाव लिहा."
        />
      );
    else if (!phoneOk)
      hint = (
        <T
          en="Enter a valid phone number to send your order."
          mr="ऑर्डर पाठवण्यासाठी योग्य फोन नंबर लिहा."
        />
      );
  }

  if (items.length === 0) {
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
                onClick={() => {
                  if (
                    window.confirm(
                      pick(
                        lang,
                        "Remove everything from your cart?",
                        "कार्टमधील सर्व काही काढायचे का?",
                      ),
                    )
                  )
                    clear();
                }}
                className="text-sm font-medium text-brand-700 hover:underline"
              >
                <T en="Remove all items" mr="सर्व काढा" />
              </button>
            </div>

            <ul className="divide-y divide-stone-100">
              {items.map((it) => {
                const gone = unavailable.has(String(it.id));
                const details = [it.potency, it.packSize]
                  .filter(Boolean)
                  .join(" · ");
                const off =
                  it.regularPrice > it.unitPrice
                    ? Math.round((1 - it.unitPrice / it.regularPrice) * 100)
                    : 0;
                return (
                  <li
                    key={it.id}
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
                        ) : (
                          showPrices && (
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
                          )
                        )}

                        {!gone &&
                          it.stockQty != null &&
                          it.qty > it.stockQty && (
                            <p className="mt-1 text-xs font-medium text-amber-700">
                              <T
                                en={`Only ${it.stockQty} in stock. We’ll confirm what we can supply on WhatsApp.`}
                                mr={`फक्त ${it.stockQty} उपलब्ध आहेत. किती देता येईल ते आम्ही WhatsApp वर कळवू.`}
                              />
                            </p>
                          )}
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                      {gone ? (
                        <span />
                      ) : (
                        <QtyControl
                          qty={it.qty}
                          onChange={(n) => setQty(it.id, n)}
                        />
                      )}
                      <div className="flex items-center gap-5">
                        {!gone && showPrices && (
                          <p className="text-sm text-stone-600">
                            <T en="Sub total:" mr="एकूण:" />{" "}
                            <span className="font-semibold text-stone-900">
                              {rupees(r2(it.unitPrice * it.qty))}
                            </span>
                          </p>
                        )}
                        <button
                          type="button"
                          onClick={() => removeItem(it.id)}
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
                en="So we know who to reply to on WhatsApp."
                mr="WhatsApp वर कोणाला उत्तर द्यायचे ते कळावे म्हणून."
              />
            </p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium text-stone-700">
                <T en="Your name" mr="तुमचे नाव" />
                <input
                  className={field}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={80}
                  autoComplete="name"
                />
              </label>
              <label className="block text-sm font-medium text-stone-700">
                <T en="Phone number" mr="फोन नंबर" />
                <input
                  className={field}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  maxLength={20}
                  inputMode="tel"
                  autoComplete="tel"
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
            {showPrices && (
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
                <div className="flex justify-between text-stone-700">
                  <dt>
                    <T en="Delivery" mr="डिलिव्हरी" />
                  </dt>
                  <dd className="text-right">
                    <T en="Confirmed on WhatsApp" mr="WhatsApp वर ठरवू" />
                  </dd>
                </div>
              </>
            )}
          </dl>

          {showPrices && saved > 0 && (
            <div className="flex justify-between bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
              <span>
                <T en="You saved" mr="तुमची बचत" />
              </span>
              <span>{rupees(saved)}</span>
            </div>
          )}

          {showPrices && (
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
            <button
              type="button"
              onClick={send}
              disabled={!canSend}
              className="w-full rounded-md bg-[#25D366] px-6 py-3 text-sm font-semibold text-white hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <T en="Send order on WhatsApp" mr="ऑर्डर WhatsApp वर पाठवा" />
            </button>

            {!number && (
              <p className="mt-3 text-xs text-rose-700">
                <T
                  en="Ordering is temporarily unavailable. Please contact the shop directly."
                  mr="ऑर्डर सध्या उपलब्ध नाही. कृपया दुकानात थेट संपर्क करा."
                />
              </p>
            )}
            {hint && <p className="mt-3 text-xs text-stone-500">{hint}</p>}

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
    </main>
  );
}
