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
  category?: string | null;
  imageUrl?: string | null;
};

export default function AddToCartButton({
  id,
  name,
  brand,
  packSize,
  potency,
  unitPrice,
  regularPrice,
  category,
  imageUrl,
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
    addItem({
      id,
      name,
      brand,
      packSize,
      potency,
      unitPrice,
      regularPrice,
      category: category ?? null,
      imageUrl: imageUrl ?? null,
    });
    setAdded(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setAdded(false), 1200);
  }

  return (
    <button
      className={`w-full rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
        added
          ? "bg-brand-100 text-brand-900"
          : "bg-brand-700 text-white hover:bg-brand-800"
      }`}
      onClick={handleClick}
      aria-live="polite"
      type="button"
    >
      {added ? "Added ✓" : "Add to cart"}
    </button>
  );
}
