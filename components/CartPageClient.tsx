"use client";

import { useState } from "react";
import { MAX_CART_ITEMS, useCart } from "./CartProvider";

type CartPageClientProps = {
  whatsappNumber: string;
  showPrices: boolean;
};

export default function CartPageClient({
  whatsappNumber,
  showPrices,
}: CartPageClientProps) {
  const { items, setQty, removeItem } = useCart();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const total = items.reduce(
    (sum, item) => sum + item.unitPrice * item.qty,
    0,
  );

  function sendOrder() {
    const message = [
      "New order enquiry",
      `Name: ${name.trim()}`,
      `Phone: ${phone.trim()}`,
      "",
      "Items:",
      ...items.map((item, index) => {
        const description = [item.name, item.potency]
          .filter(Boolean)
          .join(" ");
        const details = [item.packSize, item.brand]
          .filter(Boolean)
          .join(", ");
        const line = `${index + 1}. ${description} (${details}) x ${item.qty}`;
        return showPrices ? `${line} @ ₹${item.unitPrice}` : line;
      }),
      "",
      ...(showPrices ? [`Approx total: ₹${total}`] : []),
      "(Prices indicative, subject to confirmation)",
    ].join("\n");
    const number = whatsappNumber.replace(/\D/g, "");
    const url = `https://wa.me/${number}?text=${encodeURIComponent(message)}`;

    window.open(url, "_blank", "noopener,noreferrer");
  }

  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="mb-6 text-2xl font-semibold text-zinc-900">Your cart</h1>

      {items.length === 0 ? (
        <p className="rounded-lg border border-zinc-200 bg-white p-6 text-zinc-600">
          Your cart is empty.
        </p>
      ) : (
        <div className="space-y-4">
          {items.map((item) => (
            <section
              className="flex flex-col gap-4 rounded-lg border border-zinc-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
              key={item.id}
            >
              <div>
                <h2 className="font-medium text-zinc-900">{item.name}</h2>
                <p className="mt-1 text-sm text-zinc-600">
                  {[item.brand, item.packSize, item.potency]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                {showPrices && (
                  <p className="mt-1 text-sm text-zinc-700">
                    Unit price: ₹{item.unitPrice}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <button
                    aria-label={`Decrease quantity of ${item.name}`}
                    className="rounded border border-zinc-300 px-2 py-1 text-zinc-700 disabled:opacity-40"
                    disabled={item.qty <= 1}
                    onClick={() => setQty(item.id, item.qty - 1)}
                    type="button"
                  >
                    −
                  </button>
                  <input
                    aria-label={`Quantity of ${item.name}`}
                    className="w-16 rounded border border-zinc-300 px-2 py-1 text-center"
                    min={1}
                    onChange={(event) => {
                      const quantity = Number(event.target.value);
                      if (Number.isInteger(quantity) && quantity > 0) {
                        setQty(item.id, quantity);
                      }
                    }}
                    type="number"
                    value={item.qty}
                  />
                  <button
                    aria-label={`Increase quantity of ${item.name}`}
                    className="rounded border border-zinc-300 px-2 py-1 text-zinc-700"
                    onClick={() => setQty(item.id, item.qty + 1)}
                    type="button"
                  >
                    +
                  </button>
                </div>
                <button
                  className="text-sm font-medium text-rose-700 hover:text-rose-900"
                  onClick={() => removeItem(item.id)}
                  type="button"
                >
                  Remove
                </button>
              </div>
            </section>
          ))}
        </div>
      )}

      {items.length >= MAX_CART_ITEMS && (
        <p className="mt-4 text-sm text-amber-800">
          Your cart has reached the 30-item limit.
        </p>
      )}

      {showPrices && (
        <p className="mt-6 text-right text-lg font-semibold text-zinc-900">
          Approx total: ₹{total}
        </p>
      )}

      <form
        className="mt-8 space-y-4 rounded-lg border border-zinc-200 bg-white p-4"
        onSubmit={(event) => {
          event.preventDefault();
          sendOrder();
        }}
      >
        <div>
          <label
            className="mb-1 block text-sm font-medium text-zinc-700"
            htmlFor="customer-name"
          >
            Your name
          </label>
          <input
            className="w-full rounded-md border border-zinc-300 px-3 py-2"
            id="customer-name"
            onChange={(event) => setName(event.target.value)}
            required
            type="text"
            value={name}
          />
        </div>
        <div>
          <label
            className="mb-1 block text-sm font-medium text-zinc-700"
            htmlFor="customer-phone"
          >
            Phone number
          </label>
          <input
            className="w-full rounded-md border border-zinc-300 px-3 py-2"
            id="customer-phone"
            onChange={(event) => setPhone(event.target.value)}
            required
            type="tel"
            value={phone}
          />
        </div>
        <button
          className="rounded-md bg-green-700 px-4 py-2 font-medium text-white hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-50"
          disabled={!name.trim() || !phone.trim() || items.length === 0}
          type="submit"
        >
          Send order on WhatsApp
        </button>
      </form>
    </main>
  );
}
