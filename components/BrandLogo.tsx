"use client";

import { useState } from "react";

// Map normalized brand names to logo files in public/brands/.
// Replace any SVG with an official .png/.webp/.svg file and update its path here.
const brandLogos: Record<string, string> = {
  adven: "/brands/adven.svg",
  bakson: "/brands/bakson.svg",
  "dr-reckeweg": "/brands/dr-reckeweg.svg",
  "dr-reckeweg-co-gmbh": "/brands/dr-reckeweg.svg",
  newlife: "/brands/newlife.svg",
  "new-life": "/brands/newlife.svg",
  sbl: "/brands/sbl.svg",
  wheezal: "/brands/wheezal.svg",
};

function normalizeBrandSlug(brand: string): string {
  return brand
    .trim()
    .toLowerCase()
    .replace(/&/g, " ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function brandMonogram(brand: string): string {
  const words = brand.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0] ?? ""}${words[1][0] ?? ""}`.toUpperCase();
  }
  return brand.trim().slice(0, 2).toUpperCase();
}

export default function BrandLogo({ brand }: { brand: string }) {
  const key = normalizeBrandSlug(brand);
  const src = brandLogos[key] ?? `/brands/${encodeURIComponent(key)}.svg`;
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (failedSrc === src) {
    return (
      <span
        aria-label={brand}
        className="flex h-14 w-36 items-center justify-center gap-2 rounded-xl border border-brand-200/80 bg-brand-50/70 px-2.5 py-1.5 transition group-hover:border-brand-300 group-hover:bg-brand-50"
      >
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-brand-700 to-accent-700 font-display text-xs font-semibold text-white">
          {brandMonogram(brand)}
        </span>
        <span className="line-clamp-2 text-left text-xs font-semibold leading-tight text-stone-800">
          {brand}
        </span>
      </span>
    );
  }

  return (
    <span className="flex h-14 w-36 items-center justify-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={brand}
        width={144}
        height={48}
        onError={() => setFailedSrc(src)}
        className="max-h-12 w-auto max-w-full object-contain transition group-hover:scale-105"
      />
    </span>
  );
}
