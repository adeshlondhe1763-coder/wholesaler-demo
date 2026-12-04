"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CartIconLink } from "./CartProvider";
import { LeafIcon } from "./Icons";
import { shop } from "../lib/shop";

const nav = [
  { href: "/", label: "Home" },
  { href: "/products", label: "All medicines" },
  ...shop.categories.map((c) => ({
    href: `/products?category=${encodeURIComponent(c)}`,
    label: c,
  })),
  { href: "/reviews", label: "Reviews" },
  { href: "/contact", label: "Contact" },
];

export default function Header() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 shadow-sm">
      <div className="hidden bg-stone-900 text-stone-200 md:block">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-1.5 text-xs sm:px-6">
          <span>Wholesale and retail homeopathic medicines</span>
          <div className="flex items-center gap-4">
            <a href={`tel:${shop.phoneTel}`} className="hover:underline">
              Call {shop.phoneDisplay}
            </a>
            <span aria-hidden="true" className="text-stone-500">
              |
            </span>
            <Link href="/reviews" className="hover:underline">
              Reviews
            </Link>
            <span aria-hidden="true" className="text-stone-500">
              |
            </span>
            <Link href="/contact" className="hover:underline">
              Help
            </Link>
          </div>
        </div>
      </div>

      <div className="bg-gradient-to-r from-brand-800 to-accent-700 text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-4 py-3 sm:px-6 lg:flex-nowrap lg:gap-6">
          <Link href="/" className="flex shrink-0 items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/20">
              <LeafIcon className="h-5 w-5" />
            </span>
            <span className="font-display text-lg font-semibold tracking-tight">
              <span className="lg:hidden">{shop.shortName}</span>
              <span className="hidden lg:inline">{shop.name}</span>
            </span>
          </Link>

          <form
            action="/products"
            method="get"
            role="search"
            className="order-last flex w-full overflow-hidden rounded-md bg-white lg:order-none lg:max-w-2xl lg:flex-1"
          >
            <input
              type="search"
              name="q"
              aria-label="Search medicines, brands and categories"
              placeholder="Search medicines, brands and categories"
              className="min-w-0 flex-1 bg-transparent px-4 py-2.5 text-sm text-stone-900 outline-none placeholder:text-stone-500"
            />
            <button
              type="submit"
              aria-label="Search"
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
          </form>

          <div className="ml-auto flex shrink-0 items-center lg:ml-0">
            <CartIconLink />
          </div>
        </div>
      </div>

      <nav aria-label="Primary" className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-4 py-2 text-sm font-medium sm:px-6">
          {nav.map((l) => {
            const active =
              !l.href.includes("?") &&
              (l.href === "/" ? pathname === "/" : pathname.startsWith(l.href));
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`whitespace-nowrap rounded-full px-3 py-1.5 ${
                  active
                    ? "bg-brand-100 text-brand-800"
                    : "text-stone-700 hover:bg-stone-100 hover:text-brand-700"
                }`}
              >
                {l.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </header>
  );
}
