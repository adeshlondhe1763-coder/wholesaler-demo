"use client";

import Link from "next/link";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { CartIcon } from "./Icons";

export type CartItem = {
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
  qty: number;
};

type NewCartItem = Omit<CartItem, "qty">;
type SavedItem = Omit<CartItem, "regularPrice"> & { regularPrice?: number };
type PriceUpdate = {
  id: CartItem["id"];
  packSize?: string | null;
  potency?: string | null;
  unitPrice: number;
  regularPrice: number;
  stockQty: number | null;
};

type CartContextValue = {
  items: CartItem[];
  addItem: (item: NewCartItem, qty?: number) => void;
  setQty: (
    id: CartItem["id"],
    qty: number,
    packSize?: string | null,
    potency?: string | null,
  ) => void;
  removeItem: (
    id: CartItem["id"],
    packSize?: string | null,
    potency?: string | null,
  ) => void;
  clear: () => void;
  updatePrices: (updates: PriceUpdate[]) => void;
  totalCount: number;
};

export function cartLineKey(
  id: CartItem["id"],
  packSize?: string | null,
  potency?: string | null,
): string {
  return `${String(id)}::${packSize ?? ""}::${potency ?? ""}`;
}

const storageKey = "shopping-cart";
const CartContext = createContext<CartContextValue | null>(null);
export const MAX_CART_ITEMS = 30;

const emptySubscribe = () => () => {};
const getClientHydrated = () => true;
const getServerHydrated = () => false;

// Returns false during SSR and Suspense hydration, then true on client commit.
export function useHydrated(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    getClientHydrated,
    getServerHydrated,
  );
}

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

  const addItem = useCallback((newItem: NewCartItem, qty = 1) => {
    const count = Math.max(1, Math.min(999, Math.floor(qty) || 1));
    const targetKey = cartLineKey(newItem.id, newItem.packSize, newItem.potency);
    setItems((currentItems) => {
      const existing = currentItems.find(
        (item) =>
          cartLineKey(item.id, item.packSize, item.potency) === targetKey,
      );
      if (existing) {
        return currentItems.map((item) =>
          cartLineKey(item.id, item.packSize, item.potency) === targetKey
            ? {
                ...item,
                ...newItem,
                qty: Math.min(999, item.qty + count),
              }
            : item,
        );
      }

      if (currentItems.length >= MAX_CART_ITEMS) return currentItems;

      return [...currentItems, { ...newItem, qty: count }];
    });
  }, []);

  const setQty = useCallback(
    (
      id: CartItem["id"],
      qty: number,
      packSize?: string | null,
      potency?: string | null,
    ) => {
      const matches = (item: CartItem) =>
        packSize !== undefined || potency !== undefined
          ? cartLineKey(item.id, item.packSize, item.potency) ===
            cartLineKey(id, packSize, potency)
          : item.id === id;

      if (qty <= 0) {
        setItems((currentItems) => currentItems.filter((item) => !matches(item)));
        return;
      }

      setItems((currentItems) =>
        currentItems.map((item) => (matches(item) ? { ...item, qty } : item)),
      );
    },
    [],
  );

  const removeItem = useCallback(
    (
      id: CartItem["id"],
      packSize?: string | null,
      potency?: string | null,
    ) => {
      setItems((currentItems) =>
        currentItems.filter((item) =>
          packSize !== undefined || potency !== undefined
            ? cartLineKey(item.id, item.packSize, item.potency) !==
              cartLineKey(id, packSize, potency)
            : item.id !== id,
        ),
      );
    },
    [],
  );

  const clear = useCallback(() => setItems([]), []);

  const updatePrices = useCallback((updates: PriceUpdate[]) => {
    if (updates.length === 0) return;
    setItems((currentItems) =>
      currentItems.map((item) => {
        const update = updates.find((u) =>
          u.packSize !== undefined || u.potency !== undefined
            ? cartLineKey(u.id, u.packSize, u.potency) ===
              cartLineKey(item.id, item.packSize, item.potency)
            : u.id === item.id,
        );
        return update
          ? {
              ...item,
              unitPrice: update.unitPrice,
              regularPrice: update.regularPrice,
              stockQty: update.stockQty,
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

export function CartIconLink() {
  const { totalCount } = useCart();
  const hydrated = useHydrated();
  const count = hydrated ? totalCount : 0;

  return (
    <Link
      aria-label={`Cart, ${count} items`}
      className="relative rounded-full p-2 text-white hover:bg-white/15"
      href="/cart"
    >
      <CartIcon className="size-6" />
      {count > 0 && (
        <span
          key={count}
          className="badge-pop absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-gold-400 px-1 text-xs font-semibold text-stone-900"
        >
          {count}
        </span>
      )}
    </Link>
  );
}
