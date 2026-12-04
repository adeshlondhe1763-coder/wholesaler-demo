"use client";

import Link from "next/link";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type CartItem = {
  id: number | string;
  name: string;
  brand: string | null;
  packSize: string | null;
  potency: string | null;
  unitPrice: number;
  regularPrice: number;
  qty: number;
};

type NewCartItem = Omit<CartItem, "qty">;
type SavedItem = Omit<CartItem, "regularPrice"> & { regularPrice?: number };
type PriceUpdate = {
  id: CartItem["id"];
  unitPrice: number;
  regularPrice: number;
};

type CartContextValue = {
  items: CartItem[];
  addItem: (item: NewCartItem) => void;
  setQty: (id: CartItem["id"], qty: number) => void;
  removeItem: (id: CartItem["id"]) => void;
  clear: () => void;
  updatePrices: (updates: PriceUpdate[]) => void;
  totalCount: number;
};

const storageKey = "shopping-cart";
const CartContext = createContext<CartContextValue | null>(null);
export const MAX_CART_ITEMS = 30;

function isSavedItem(value: unknown): value is SavedItem {
  if (typeof value !== "object" || value === null) return false;

  const item = value as Record<string, unknown>;
  return (
    (typeof item.id === "number" || typeof item.id === "string") &&
    typeof item.name === "string" &&
    (typeof item.brand === "string" || item.brand === null) &&
    (typeof item.packSize === "string" || item.packSize === null) &&
    (typeof item.potency === "string" || item.potency === null) &&
    typeof item.unitPrice === "number" &&
    (item.regularPrice === undefined ||
      typeof item.regularPrice === "number") &&
    typeof item.qty === "number" &&
    Number.isInteger(item.qty) &&
    item.qty > 0
  );
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;

    queueMicrotask(() => {
      let savedItems: CartItem[] = [];
      try {
        const savedCart = localStorage.getItem(storageKey);
        if (savedCart) {
          const parsed: unknown = JSON.parse(savedCart);
          if (Array.isArray(parsed)) {
            savedItems = parsed.filter(isSavedItem).map((item) => ({
              ...item,
              regularPrice: item.regularPrice ?? item.unitPrice,
            }));
          }
        }
      } catch {
        // Ignore unavailable storage or invalid saved JSON.
      }

      if (active) {
        setItems(savedItems);
        setLoaded(true);
      }
    });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!loaded) return;

    try {
      localStorage.setItem(storageKey, JSON.stringify(items));
    } catch {
      // Cart remains usable in memory if storage is unavailable.
    }
  }, [items, loaded]);

  const addItem = useCallback((newItem: NewCartItem) => {
    setItems((currentItems) => {
      const existing = currentItems.find((item) => item.id === newItem.id);
      if (existing) {
        return currentItems.map((item) =>
          item.id === newItem.id
            ? {
                ...item,
                ...newItem,
                qty: item.qty + 1,
              }
            : item,
        );
      }

      if (currentItems.length >= MAX_CART_ITEMS) return currentItems;

      return [...currentItems, { ...newItem, qty: 1 }];
    });
  }, []);

  const setQty = useCallback((id: CartItem["id"], qty: number) => {
    if (qty <= 0) {
      setItems((currentItems) => currentItems.filter((item) => item.id !== id));
      return;
    }

    setItems((currentItems) =>
      currentItems.map((item) => (item.id === id ? { ...item, qty } : item)),
    );
  }, []);

  const removeItem = useCallback((id: CartItem["id"]) => {
    setItems((currentItems) => currentItems.filter((item) => item.id !== id));
  }, []);

  const clear = useCallback(() => setItems([]), []);

  const updatePrices = useCallback((updates: PriceUpdate[]) => {
    if (updates.length === 0) return;
    setItems((currentItems) =>
      currentItems.map((item) => {
        const update = updates.find((u) => u.id === item.id);
        return update
          ? {
              ...item,
              unitPrice: update.unitPrice,
              regularPrice: update.regularPrice,
            }
          : item;
      }),
    );
  }, []);

  const totalCount = items.reduce((total, item) => total + item.qty, 0);
  const value = useMemo(
    () => ({
      items,
      addItem,
      setQty,
      removeItem,
      clear,
      updatePrices,
      totalCount,
    }),
    [items, addItem, setQty, removeItem, clear, updatePrices, totalCount],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider.");
  }
  return context;
}

export function CartLink() {
  const { totalCount } = useCart();

  return (
    <Link
      aria-label={`Cart, ${totalCount} items`}
      className="inline-flex items-center gap-2 rounded-full bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
      href="/cart"
    >
      <svg
        aria-hidden="true"
        className="h-5 w-5 shrink-0"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
        viewBox="0 0 24 24"
      >
        <path d="M5 8h14l1 13H4L5 8Z" />
        <path d="M9 8V6a3 3 0 0 1 6 0v2" />
      </svg>
      <span className="hidden sm:inline">Cart</span>
      {totalCount > 0 && (
        <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1 text-xs font-semibold text-emerald-800">
          {totalCount}
        </span>
      )}
    </Link>
  );
}

export function CartIconLink() {
  const { totalCount } = useCart();

  return (
    <Link
      aria-label={`Cart, ${totalCount} items`}
      className="relative rounded-full p-2 text-white hover:bg-white/15"
      href="/cart"
    >
      <svg
        aria-hidden="true"
        className="h-6 w-6"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
        viewBox="0 0 24 24"
      >
        <path d="M5 8h14l1 13H4L5 8Z" />
        <path d="M9 8V6a3 3 0 0 1 6 0v2" />
      </svg>
      {totalCount > 0 && (
        <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-gold-400 px-1 text-xs font-semibold text-stone-900">
          {totalCount}
        </span>
      )}
    </Link>
  );
}
