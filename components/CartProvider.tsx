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
  qty: number;
};

type NewCartItem = Omit<CartItem, "qty">;

type CartContextValue = {
  items: CartItem[];
  addItem: (item: NewCartItem) => void;
  setQty: (id: CartItem["id"], qty: number) => void;
  removeItem: (id: CartItem["id"]) => void;
  clear: () => void;
  totalCount: number;
};

const storageKey = "shopping-cart";
const CartContext = createContext<CartContextValue | null>(null);
export const MAX_CART_ITEMS = 30;

function isCartItem(value: unknown): value is CartItem {
  if (typeof value !== "object" || value === null) return false;

  const item = value as Record<string, unknown>;
  return (
    (typeof item.id === "number" || typeof item.id === "string") &&
    typeof item.name === "string" &&
    (typeof item.brand === "string" || item.brand === null) &&
    (typeof item.packSize === "string" || item.packSize === null) &&
    (typeof item.potency === "string" || item.potency === null) &&
    typeof item.unitPrice === "number" &&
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
            savedItems = parsed.filter(isCartItem);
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

  const totalCount = items.reduce((total, item) => total + item.qty, 0);
  const value = useMemo(
    () => ({ items, addItem, setQty, removeItem, clear, totalCount }),
    [items, addItem, setQty, removeItem, clear, totalCount],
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
      className="font-medium text-zinc-700 hover:text-zinc-950"
      href="/cart"
    >
      Cart ({totalCount})
    </Link>
  );
}
