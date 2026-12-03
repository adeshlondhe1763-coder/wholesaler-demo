"use client";

import { useCart } from "./CartProvider";

type AddToCartButtonProps = {
  id: number | string;
  name: string;
  brand: string | null;
  packSize: string | null;
  potency: string | null;
  unitPrice: number;
};

export default function AddToCartButton({
  id,
  name,
  brand,
  packSize,
  potency,
  unitPrice,
}: AddToCartButtonProps) {
  const { addItem } = useCart();

  return (
    <button
      className="rounded-md bg-zinc-900 px-3 py-2 text-sm font-medium text-white hover:bg-zinc-700"
      onClick={() => addItem({ id, name, brand, packSize, potency, unitPrice })}
      type="button"
    >
      Add
    </button>
  );
}
