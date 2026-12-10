"use client";

import { useEffect, useRef, useState } from "react";
import { useCart } from "./CartProvider";
import T from "./T";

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
  stockQty?: number | null;
  qty?: number;
  className?: string;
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
  stockQty,
  qty = 1,
  className,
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
    addItem(
      {
        id,
        name,
        brand,
        packSize,
        potency,
        unitPrice,
        regularPrice,
        category: category ?? null,
        imageUrl: imageUrl ?? null,
        stockQty: stockQty ?? null,
      },
      qty,
    );
    setAdded(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setAdded(false), 1200);
  }

  return (
    <button
      className={
        className ??
        `w-full rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
          added
            ? "bg-brand-100 text-brand-900"
            : "bg-brand-700 text-white hover:bg-brand-800"
        }`
      }
      data-added={added ? "true" : undefined}
      onClick={handleClick}
      aria-live="polite"
      type="button"
    >
      {added ? (
        <T en="Added ✓" mr="टाकले ✓" />
      ) : (
        <T en="Add to cart" mr="कार्टमध्ये टाका" />
      )}
    </button>
  );
}
