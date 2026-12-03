import Link from "next/link";
import { shop } from "../lib/shop";

const links = [
  { href: "/", label: "Home" },
  { href: "/products", label: "Products" },
  { href: "/cart", label: "Cart" },
  { href: "/reviews", label: "Reviews" },
  { href: "/contact", label: "Contact us" },
];

export default function Footer() {
  return (
    <footer className="bg-emerald-950 text-emerald-100">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-3">
        <div>
          <p className="text-lg font-semibold text-white">{shop.name}</p>
          <p className="mt-3 text-sm text-emerald-200">{shop.tagline}</p>
          <p className="mt-4 text-sm text-emerald-300">{shop.licence}</p>
        </div>
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-white">
            Quick links
          </p>
          <ul className="mt-3 space-y-2 text-sm">
            {links.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="hover:text-white">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-white">
            Visit or call
          </p>
          <p className="mt-3 text-sm">{shop.address}</p>
          <p className="mt-2 text-sm">
            <a href={`tel:${shop.phoneTel}`} className="hover:text-white">
              {shop.phoneDisplay}
            </a>
          </p>
          <ul className="mt-3 space-y-1 text-sm text-emerald-200">
            {shop.hours.map(([day, time]) => (
              <li key={day}>
                {day}: {time}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t border-emerald-800 px-4 pb-20 pt-5 text-center text-xs text-emerald-300 sm:pb-5">
        Information on this website is for general awareness and is not a
        substitute for medical advice. Please consult a registered practitioner
        before using any medicine.
      </div>
    </footer>
  );
}
