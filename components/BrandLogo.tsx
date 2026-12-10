"use client";

import { useState } from "react";

// Map normalized brand names to logo files in public/brands/.
// Replace any SVG with an official .png/.webp/.svg file and update its path here.
const brandLogos: Record<string, string> = {
  adven: "/brands/adven.svg",
  bakson: "/brands/bakson.svg",
  newlife: "/brands/newlife.svg",
  sbl: "/brands/sbl.svg",
  wheezal: "/brands/wheezal.svg",
};

export default function BrandLogo({ brand }: { brand: string }) {
  const key = brand.trim().toLowerCase().replace(/\s+/g, "-");
  const src = brandLogos[key] ?? `/brands/${encodeURIComponent(key)}.svg`;
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (failedSrc === src) {
    return (
      <span
        aria-label={brand}
        className="flex h-12 w-12 items-center justify-center rounded-full bg-linear-to-br from-brand-700 to-accent-700 font-display text-lg font-semibold text-white transition group-hover:scale-110"
      >
        {brand.slice(0, 2).toUpperCase()}
      </span>
    );
  }

  return (
    <span className="flex h-14 w-32 items-center justify-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={brand}
        width={128}
        height={48}
        onError={() => setFailedSrc(src)}
        className="max-h-12 w-auto max-w-full object-contain transition group-hover:scale-105"
      />
    </span>
  );
}
