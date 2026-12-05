"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { isSaleActive, rupees } from "../lib/pricing";
import { MAX_CART_ITEMS, useCart, type CartItem } from "./CartProvider";
import { Illustration, looks } from "./ProductThumb";
import { CartIcon } from "./Icons";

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
        aria-label="Decrease quantity"
      >
        −
      </button>
      <input
        className="h-9 w-12 bg-white text-center text-sm font-semibold text-stone-900 outline-none"
        inputMode="numeric"
        aria-label="Quantity"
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
        aria-label="Increase quantity"
      >
        +
      </button>
    </div>
  );
}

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
    "New order enquiry",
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
  const { items, setQty, removeItem, clear, updatePrices } = useCart();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [unavailable, setUnavailable] = useState<Set<string>>(new Set());
  const [notice, setNotice] = useState<string | null>(null);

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
        setNotice(
          priceChanged ? "Some prices were updated to today’s prices." : null,
        );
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

  if (items.length === 0) {
    return (
      <main className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-brand-50 text-brand-700">
          <CartIcon className="size-10" />
        </div>
        <h1 className="mt-6 text-2xl font-semibold text-stone-900">
          Your cart is empty
        </h1>
        <p className="mt-2 text-stone-600">
          Browse our medicines and add what you need.
        </p>
        <Link
          href="/products"
          className="mt-6 inline-block rounded-full bg-brand-700 px-7 py-3 text-sm font-semibold text-white hover:bg-brand-800"
        >
          Browse medicines
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="rounded-xl border border-brand-100 bg-brand-50 px-4 py-3 text-sm text-brand-900">
        Prices shown are today’s prices. We confirm availability and delivery
        with you on WhatsApp.
      </div>
      {notice && (
        <div
          className="mt-3 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900"
          role="status"
        >
          {notice}
        </div>
      )}

      <div className="mt-5 grid gap-6 lg:grid-cols-[1fr_22rem] lg:items-start">
        <div className="space-y-6">
          <section className="overflow-hidden rounded-xl border border-stone-200 bg-white">
            <div className="flex items-center justify-between bg-brand-50 px-4 py-3">
              <h1 className="font-semibold text-stone-900">
                Total {items.length} {items.length === 1 ? "item" : "items"}
              </h1>
              <button
                type="button"
                onClick={() => {
                  if (window.confirm("Remove everything from your cart?"))
                    clear();
                }}
                className="text-sm font-medium text-brand-700 hover:underline"
              >
                Remove all items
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
                          {it.name}
                        </h2>
                        {details && (
                          <p className="mt-0.5 text-sm text-stone-500">
                            {details}
                          </p>
                        )}

                        {gone ? (
                          <p className="mt-2 text-sm font-medium text-rose-700">
                            No longer available. This item is left out of your
                            order.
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
                                <span className="rounded bg-coral-600/10 px-2 py-0.5 text-xs font-semibold text-coral-700">
                                  {off}% OFF
                                </span>
                              )}
                            </p>
                          )
                        )}

                        {!gone &&
                          it.stockQty != null &&
                          it.qty > it.stockQty && (
                            <p className="mt-1 text-xs font-medium text-amber-700">
                              Only {it.stockQty} in stock. We’ll confirm what we
                              can supply on WhatsApp.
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
                            Sub total:{" "}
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
                          Remove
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
              Your cart holds up to {MAX_CART_ITEMS} different medicines. Send
              this order first, then start a new one.
            </p>
          )}

          <section className="rounded-xl border border-stone-200 bg-white p-5">
            <h2 className="font-semibold text-stone-900">Your details</h2>
            <p className="mt-1 text-sm text-stone-500">
              So we know who to reply to on WhatsApp.
            </p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium text-stone-700">
                Your name
                <input
                  className={field}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={80}
                  autoComplete="name"
                />
              </label>
              <label className="block text-sm font-medium text-stone-700">
                Phone number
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
            Payment details
          </h2>
          <dl className="space-y-3 px-4 py-4 text-sm">
            <div className="flex justify-between text-stone-600">
              <dt>
                Items ({units} {units === 1 ? "unit" : "units"})
              </dt>
              <dd>{available.length}</dd>
            </div>
            {showPrices && (
              <>
                <div className="flex justify-between text-stone-700">
                  <dt>Total at regular price</dt>
                  <dd>{rupees(regularTotal)}</dd>
                </div>
                {saved > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <dt>Item discount</dt>
                    <dd>− {rupees(saved)}</dd>
                  </div>
                )}
                <div className="flex justify-between text-stone-700">
                  <dt>Delivery</dt>
                  <dd className="text-right">Confirmed on WhatsApp</dd>
                </div>
              </>
            )}
          </dl>

          {showPrices && saved > 0 && (
            <div className="flex justify-between bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
              <span>You saved</span>
              <span>{rupees(saved)}</span>
            </div>
          )}

          {showPrices && (
            <div className="flex items-baseline justify-between border-t border-stone-100 px-4 py-4">
              <span className="font-semibold text-stone-900">
                Estimated total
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
              Send order on WhatsApp
            </button>

            {!number && (
              <p className="mt-3 text-xs text-rose-700">
                Ordering is temporarily unavailable. Please contact the shop
                directly.
              </p>
            )}
            {number && !canSend && (
              <p className="mt-3 text-xs text-stone-500">
                {available.length === 0
                  ? "Add an available item to place an order."
                  : !nameOk
                    ? "Enter your name to send your order."
                    : !phoneOk
                      ? "Enter a valid phone number to send your order."
                      : ""}
              </p>
            )}

            <p className="mt-4 text-xs leading-relaxed text-stone-500">
              No payment is taken on this website. Totals are estimates and the
              final price is confirmed with you on WhatsApp.
            </p>
            <Link
              href="/products"
              className="mt-3 inline-block text-sm font-medium text-brand-700 underline"
            >
              Continue shopping
            </Link>
          </div>
        </aside>
      </div>
    </main>
  );
}
