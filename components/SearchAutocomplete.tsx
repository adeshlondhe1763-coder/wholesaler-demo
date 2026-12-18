"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { rupees } from "../lib/pricing";
import ProductThumb from "./ProductThumb";
import T from "./T";
import { pick, useLang } from "./useLang";

type SearchSuggestion = {
  id: number;
  name: string;
  image_url: string | null;
  price: number | null;
};

type SearchApiResponse = {
  query: string;
  showPrices: boolean;
  suggestions: SearchSuggestion[];
  similar: SearchSuggestion[];
};

export default function SearchAutocomplete({
  defaultValue = "",
  placeholder,
  ariaLabel,
  brand = "",
  category = "",
  variant,
}: {
  defaultValue?: string;
  placeholder: string;
  ariaLabel?: string;
  brand?: string;
  category?: string;
  variant: "header" | "filter";
}) {
  const router = useRouter();
  const lang = useLang();
  const listboxId = useId();

  const [value, setValue] = useState(defaultValue);
  const [prevDefault, setPrevDefault] = useState(defaultValue);
  if (defaultValue !== prevDefault) {
    setPrevDefault(defaultValue);
    setValue(defaultValue);
  }

  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [result, setResult] = useState<{
    key: string;
    response: SearchApiResponse;
  } | null>(null);
  const trimmed = value.trim();
  const requestKey = JSON.stringify([trimmed, brand, category]);
  const currentResult =
    result?.key === requestKey ? result.response : null;

  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handlePointerDown(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
        setLoading(false);
        setResult(null);
      }
    }
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, []);

  useEffect(() => {
    if (!open || trimmed.length < 2) return;

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      if (controller.signal.aborted) return;
      setLoading(true);
      try {
        const params = new URLSearchParams({ q: trimmed });
        if (brand) params.set("brand", brand);
        if (category) params.set("category", category);
        const res = await fetch(`/api/products/search?${params.toString()}`, {
          signal: controller.signal,
        });
        if (!res.ok || controller.signal.aborted) return;
        const json = (await res.json()) as SearchApiResponse;
        if (controller.signal.aborted) return;
        const suggestions = json.suggestions.slice(0, 8);
        const similar = json.similar.slice(0, Math.max(0, 8 - suggestions.length));
        setResult({
          key: requestKey,
          response: { ...json, suggestions, similar },
        });
      } catch (err) {
        if (
          !controller.signal.aborted &&
          (err as { name?: string })?.name !== "AbortError"
        ) {
          setResult(null);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 300);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [trimmed, open, brand, category, requestKey]);

  const combinedItems = useMemo(() => {
    if (!currentResult) return [];
    return [...currentResult.suggestions, ...currentResult.similar];
  }, [currentResult]);

  function closeMenu() {
    setOpen(false);
    setLoading(false);
    setResult(null);
    setActiveIndex(-1);
  }

  function buildAllResultsHref(queryText: string) {
    const params = new URLSearchParams();
    params.set("q", queryText);
    if (brand) params.set("brand", brand);
    if (category) params.set("category", category);
    return `/products?${params.toString()}`;
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Escape") {
      closeMenu();
      return;
    }

    if (!open || combinedItems.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) =>
        prev + 1 >= combinedItems.length ? 0 : prev + 1,
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) =>
        prev - 1 < 0 ? combinedItems.length - 1 : prev - 1,
      );
    } else if (e.key === "Enter" && activeIndex >= 0) {
      const target = combinedItems[activeIndex];
      if (target) {
        e.preventDefault();
        closeMenu();
        router.push(`/products/${target.id}`);
      }
    }
  }

  const showDropdown = open && trimmed.length >= 2;

  const renderItem = (item: SearchSuggestion, index: number) => {
    const isActive = index === activeIndex;

    return (
      <Link
        key={item.id}
        id={`${listboxId}-opt-${item.id}`}
        role="option"
        aria-selected={isActive}
        href={`/products/${item.id}`}
        onClick={closeMenu}
        onMouseEnter={() => setActiveIndex(index)}
        className={`flex items-center gap-3 px-3.5 py-2.5 text-left transition ${
          isActive ? "bg-brand-50" : "hover:bg-stone-50"
        }`}
      >
        <ProductThumb
          name={item.name}
          category={null}
          potency={null}
          imageUrl={item.image_url}
          size={44}
          backdrop={false}
          imgPadding="p-1"
          className="size-10 shrink-0 overflow-hidden rounded-lg border border-stone-200/70 bg-stone-50"
        />

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span className="truncate text-sm font-medium text-stone-900">
              {item.name}
            </span>
          </div>
        </div>

        <div className="shrink-0 text-right">
          {currentResult?.showPrices &&
          item.price !== null &&
          item.price > 0 ? (
            <span className="text-sm font-semibold text-brand-800">
              {rupees(item.price)}
            </span>
          ) : (
            <span className="text-xs font-medium text-brand-700">
              <T en="View" mr="पाहा" /> →
            </span>
          )}
        </div>
      </Link>
    );
  };

  return (
    <div ref={containerRef} className="relative min-w-0 flex-1">
      <div
        className={
          variant === "header"
            ? "flex w-full overflow-hidden rounded-md bg-white"
            : "flex w-full"
        }
      >
        <input
          type="search"
          name="q"
          autoComplete="off"
          role="combobox"
          aria-expanded={showDropdown}
          aria-controls={listboxId}
          aria-activedescendant={
            activeIndex >= 0 && combinedItems[activeIndex]
              ? `${listboxId}-opt-${combinedItems[activeIndex].id}`
              : undefined
          }
          aria-label={ariaLabel ?? placeholder}
          placeholder={placeholder}
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setResult(null);
            setActiveIndex(-1);
            setLoading(false);
            if (e.target.value.trim().length >= 2) {
              setOpen(true);
            } else {
              setOpen(false);
            }
          }}
          onFocus={() => {
            if (value.trim().length >= 2) setOpen(true);
          }}
          onKeyDown={handleKeyDown}
          className={
            variant === "header"
              ? "min-w-0 flex-1 bg-transparent px-4 py-2.5 text-sm text-stone-900 outline-none placeholder:text-stone-500"
              : "w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-900 outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20"
          }
        />

        {variant === "header" && (
          <button
            type="submit"
            onClick={closeMenu}
            aria-label={pick(lang, "Search", "शोधा")}
            className="px-4 text-stone-600 hover:text-brand-700"
          >
            <svg
              aria-hidden="true"
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.8"
              viewBox="0 0 24 24"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-3.5-3.5" />
            </svg>
          </button>
        )}
      </div>

      {showDropdown && (
        <div
          id={listboxId}
          role="listbox"
          className="absolute left-0 right-0 top-full z-50 mt-1.5 overflow-hidden rounded-xl border border-stone-200 bg-white text-stone-900 shadow-xl"
        >
          {loading && !currentResult ? (
            <div className="px-4 py-3 text-xs text-stone-500">
              <T en="Searching medicines..." mr="औषधे शोधत आहोत..." />
            </div>
          ) : currentResult &&
            currentResult.suggestions.length === 0 &&
            currentResult.similar.length === 0 ? (
            <div className="px-4 py-3 text-xs text-stone-600">
              <T
                en={`No direct matches for "${trimmed}". Press Enter to search or check spelling.`}
                mr={`"${trimmed}" साठी थेट परिणाम सापडले नाहीत. शोधण्यासाठी Enter दाबा.`}
              />
            </div>
          ) : currentResult ? (
            <div className="max-h-96 divide-y divide-stone-100 overflow-y-auto">
              {currentResult.suggestions.map((item, idx) =>
                renderItem(item, idx),
              )}

              {currentResult.similar.length > 0 && (
                <div>
                  <div className="bg-stone-50 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                    <T en="Similar medicines" mr="संबंधित औषधे" />
                  </div>
                  <div className="divide-y divide-stone-100">
                    {currentResult.similar.map((item, idx) =>
                      renderItem(
                        item,
                        currentResult.suggestions.length + idx,
                      ),
                    )}
                  </div>
                </div>
              )}

              <Link
                href={buildAllResultsHref(trimmed)}
                onClick={closeMenu}
                className="flex items-center justify-between bg-stone-50 px-3.5 py-2.5 text-xs font-semibold text-brand-800 hover:bg-brand-50"
              >
                <span>
                  <T
                    en={`See all results for "${trimmed}"`}
                    mr={`"${trimmed}" चे सर्व परिणाम पाहा`}
                  />
                </span>
                <span aria-hidden="true">→</span>
              </Link>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
