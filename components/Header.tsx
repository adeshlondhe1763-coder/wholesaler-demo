"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CartIconLink } from "./CartProvider";
import { LeafIcon } from "./Icons";
import LangSwitch from "./LangSwitch";
import T from "./T";
import { pick, useLang } from "./useLang";
import { shop } from "../lib/shop";
import { shopMr } from "../lib/shopMr";

const nav = [
  { href: "/", en: "Home", mr: "मुख्यपृष्ठ" },
  { href: "/products", en: "All medicines", mr: "सर्व औषधे" },
  { href: "/reviews", en: "Reviews", mr: "अभिप्राय" },
  { href: "/contact", en: "Contact", mr: "संपर्क" },
];

export default function Header() {
  const pathname = usePathname();
  const lang = useLang();
  const searchText = pick(
    lang,
    "Search medicines, brands and categories",
    "औषध, कंपनी किंवा प्रकार शोधा",
  );

  return (
    <header className="sticky top-0 z-40 shadow-sm">
      <div className="hidden bg-stone-900 text-stone-200 md:block">
        <div className="mx-auto flex max-w-360 items-center justify-between px-4 py-1.5 text-xs sm:px-6">
          <span>
            <T
              en="Wholesale and retail homeopathic medicines"
              mr="होमिओपॅथिक औषधे: घाऊक व किरकोळ"
            />
          </span>
          <div className="flex items-center gap-4">
            <a href={`tel:${shop.phoneTel}`} className="link-u">
              <T en="Call" mr="फोन करा" /> {shop.phoneDisplay}
            </a>
            <span aria-hidden="true" className="text-stone-500">
              |
            </span>
            <Link href="/reviews" className="link-u">
              <T en="Reviews" mr="अभिप्राय" />
            </Link>
            <span aria-hidden="true" className="text-stone-500">
              |
            </span>
            <Link href="/contact" className="link-u">
              <T en="Help" mr="मदत" />
            </Link>
          </div>
        </div>
      </div>

      <div className="bg-gradient-to-r from-brand-800 to-accent-700 text-white">
        <div className="mx-auto flex max-w-360 flex-wrap items-center gap-3 px-4 py-3 sm:px-6 lg:flex-nowrap lg:gap-6">
          <Link href="/" className="flex shrink-0 items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/20">
              <LeafIcon className="h-5 w-5" />
            </span>
            <span className="font-display text-lg font-semibold tracking-tight">
              <span className="lg:hidden">
                <T en={shop.shortName} mr={shopMr.shortName} />
              </span>
              <span className="hidden lg:inline">
                <T en={shop.name} mr={shopMr.name} />
              </span>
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
              aria-label={searchText}
              placeholder={searchText}
              className="min-w-0 flex-1 bg-transparent px-4 py-2.5 text-sm text-stone-900 outline-none placeholder:text-stone-500"
            />
            <button
              type="submit"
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
          </form>

          <div className="ml-auto flex shrink-0 items-center gap-2 lg:ml-0">
            <LangSwitch />
            <CartIconLink />
          </div>
        </div>
      </div>

      <nav aria-label="Primary" className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-360 items-center justify-center gap-1 overflow-x-auto px-4 py-2 text-sm font-medium sm:px-6">
          {nav.map((l) => {
            const active =
              l.href === "/" ? pathname === "/" : pathname.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`nav-link whitespace-nowrap rounded-full px-4 py-1.5 ${
                  active
                    ? "bg-brand-100 text-brand-800"
                    : "text-stone-700 hover:bg-stone-100 hover:text-brand-700"
                }`}
              >
                <T en={l.en} mr={l.mr} />
              </Link>
            );
          })}
        </div>
      </nav>
    </header>
  );
}
