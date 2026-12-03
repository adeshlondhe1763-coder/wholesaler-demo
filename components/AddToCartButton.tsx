"use client";

import { useEffect, useRef, useState } from "react";
import { useCart } from "./CartProvider";

type AddToCartButtonProps = {
  id: number | string;
  name: string;
  brand: string | null;
  packSize: string | null;
  potency: string | null;
  unitPrice: number;
  regularPrice: number;
};

export default function AddToCartButton({
  id,
  name,
  brand,
  packSize,
  potency,
  unitPrice,
  regularPrice,
}: AddToCartButtonProps) {
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  function handleClick() {
    addItem({ id, name, brand, packSize, potency, unitPrice, regularPrice });
    setAdded(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setAdded(false), 1200);
  }

  return (
    <button
      className={`w-full rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
        added
          ? "bg-emerald-100 text-emerald-900"
          : "bg-emerald-700 text-white hover:bg-emerald-800"
      }`}
      onClick={handleClick}
      aria-live="polite"
      type="button"
    >
      {added ? "Added ✓" : "Add to cart"}
    </button>
  );
}
