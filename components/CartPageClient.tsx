"use client";

import Link from "next/link";
import { useState } from "react";
import { MAX_CART_ITEMS, useCart, type CartItem } from "./CartProvider";

type Props = { whatsappNumber: string | null; showPrices: boolean };

function rupees(value: number) {
  return `₹${value.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

function BottleTile() {
  return (
    <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.7}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-9 w-9"
        aria-hidden="true"
      >
        <path d="M9 3h6v3l2 3v10a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V9l2-3V3z" />
        <path d="M7 13h10" />
      </svg>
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
    "flex h-9 w-9 items-center justify-center text-lg text-stone-700 hover:bg-stone-100 disabled:cursor-not-allowed disabled:text-stone-300";

  return (
    <div className="inline-flex items-center overflow-hidden rounded-full border border-stone-300 bg-white">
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
        className="h-9 w-12 border-x border-stone-200 text-center text-sm font-semibold text-stone-900 outline-none"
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
  const { items, setQty, removeItem, clear, totalCount } = useCart();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");

  const number = (whatsappNumber ?? "").replace(/\D/g, "");
  const total = items.reduce((sum, it) => sum + it.unitPrice * it.qty, 0);
  const nameOk = name.trim().length > 0;
  const phoneDigits = phone.replace(/\D/g, "");
  const phoneOk = phoneDigits.length >= 10 && phoneDigits.length <= 15;
  const canSend = items.length > 0 && nameOk && phoneOk && number.length > 0;

  function send() {
    if (!canSend) return;
    const text = buildMessage(items, name, phone, showPrices, total);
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
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.7}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-10 w-10"
            aria-hidden="true"
          >
            <path d="M5 8h14l1 13H4L5 8Z" />
            <path d="M9 8V6a3 3 0 0 1 6 0v2" />
          </svg>
        </div>
        <h1 className="mt-6 text-2xl font-semibold text-stone-900">
          Your cart is empty
        </h1>
        <p className="mt-2 text-stone-600">
          Browse our medicines and add what you need.
        </p>
        <Link
          href="/products"
          className="mt-6 inline-block rounded-full bg-emerald-700 px-7 py-3 text-sm font-semibold text-white hover:bg-emerald-800"
        >
          Browse medicines
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold text-stone-900">Your cart</h1>
          <p className="mt-1 text-sm text-stone-600">
            {items.length} {items.length === 1 ? "medicine" : "medicines"},{" "}
            {totalCount} {totalCount === 1 ? "unit" : "units"} in total
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            if (window.confirm("Remove everything from your cart?")) clear();
          }}
          className="text-sm font-medium text-stone-500 underline hover:text-rose-700"
        >
          Clear cart
        </button>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_22rem] lg:items-start">
        <div className="space-y-6">
          <ul className="space-y-3">
            {items.map((it) => {
              const details = [it.potency, it.packSize]
                .filter(Boolean)
                .join(" · ");
              return (
                <li
                  key={it.id}
                  className="rounded-2xl border border-stone-200 bg-white p-4"
                >
                  <div className="flex gap-4">
                    <BottleTile />
                    <div className="min-w-0 flex-1">
                      {it.brand && (
                        <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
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
                      {showPrices && (
                        <p className="mt-1 text-sm text-stone-600">
                          {rupees(it.unitPrice)} each
                        </p>
                      )}
                    </div>
                    {showPrices && (
                      <p className="hidden shrink-0 text-lg font-semibold text-stone-900 sm:block">
                        {rupees(it.unitPrice * it.qty)}
                      </p>
                    )}
                  </div>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-3">
                    <QtyControl
                      qty={it.qty}
                      onChange={(n) => setQty(it.id, n)}
                    />
                    <div className="flex items-center gap-4">
                      {showPrices && (
                        <p className="font-semibold text-stone-900 sm:hidden">
                          {rupees(it.unitPrice * it.qty)}
                        </p>
                      )}
                      <button
                        type="button"
                        onClick={() => removeItem(it.id)}
                        className="text-sm font-medium text-stone-500 hover:text-rose-700"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>

          {items.length >= MAX_CART_ITEMS && (
            <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
              Your cart holds up to {MAX_CART_ITEMS} different medicines. Send
              this order first, then start a new one.
            </p>
          )}

          <section className="rounded-2xl border border-stone-200 bg-white p-5">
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

        <aside className="rounded-2xl border border-stone-200 bg-white p-5 lg:sticky lg:top-24">
          <h2 className="font-semibold text-stone-900">Order summary</h2>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between text-stone-600">
              <dt>Medicines</dt>
              <dd>{items.length}</dd>
            </div>
            <div className="flex justify-between text-stone-600">
              <dt>Units</dt>
              <dd>{totalCount}</dd>
            </div>
            {showPrices && (
              <div className="flex items-baseline justify-between border-t border-stone-100 pt-3">
                <dt className="font-semibold text-stone-900">
                  Estimated total
                </dt>
                <dd className="text-xl font-semibold text-stone-900">
                  {rupees(total)}
                </dd>
              </div>
            )}
          </dl>

          <button
            type="button"
            onClick={send}
            disabled={!canSend}
            className="mt-5 w-full rounded-full bg-[#25D366] px-6 py-3 text-sm font-semibold text-white hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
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
              {!nameOk
                ? "Enter your name"
                : !phoneOk
                  ? "Enter a valid phone number"
                  : ""}{" "}
              to send your order.
            </p>
          )}

          <p className="mt-4 text-xs leading-relaxed text-stone-500">
            No payment is taken on this website. We confirm availability, price
            and delivery with you on WhatsApp.
          </p>
          <Link
            href="/products"
            className="mt-4 inline-block text-sm font-medium text-emerald-800 underline"
          >
            Continue shopping
          </Link>
        </aside>
      </div>
    </main>
  );
}
