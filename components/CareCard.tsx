"use client";

import Link from "next/link";
import { useRef, type CSSProperties, type PointerEvent } from "react";
import type { CareArea } from "../lib/care";
import { careMr } from "../lib/careMr";
import { accents } from "../lib/careTheme";
import T from "./T";

export default function CareCard({
  area,
  index,
}: {
  area: CareArea;
  index: number;
}) {
  const a = accents[area.accent];
  const ref = useRef<HTMLAnchorElement>(null);
  const mr = careMr[area.slug];

  // The soft glow follows the pointer
  function onMove(e: PointerEvent<HTMLAnchorElement>) {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - r.left}px`);
    el.style.setProperty("--my", `${e.clientY - r.top}px`);
  }

  return (
    <Link
      ref={ref}
      href={`/care/${area.slug}`}
      onPointerMove={onMove}
      style={{ "--glow": a.glow } as CSSProperties}
      className={`group relative block h-full min-h-72 overflow-hidden rounded-2xl bg-linear-to-br ${a.card} text-white shadow-md ring-1 ring-black/10 transition duration-500 hover:-translate-y-1.5 hover:shadow-2xl`}
    >
      {area.image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={area.image}
          alt=""
          loading="lazy"
          className="absolute inset-0 size-full object-cover brightness-90 saturate-75 transition duration-700 ease-out group-hover:scale-110 group-hover:brightness-100 group-hover:saturate-100"
        />
      ) : (
        <>
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.06)_1px,transparent_1px)] [background-size:22px_22px]" />
          <div
            className="pointer-events-none absolute -right-10 -top-10 size-56 rounded-full blur-3xl"
            style={{ background: a.glow }}
          />
        </>
      )}

      {/* Keeps the text readable and lets the photo show through */}
      <div className="absolute inset-0 bg-linear-to-t from-black/85 via-black/30 to-black/0" />
      <div className="care-spot pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

      <div className="relative flex h-full min-h-72 flex-col justify-between p-6">
        <div className="flex items-start justify-between">
          <span
            className={`rounded-full px-3 py-1 text-[11px] font-semibold tracking-[0.18em] ring-1 ${a.chip}`}
          >
            {String(index + 1).padStart(2, "0")}
          </span>
          <span className="flex size-10 items-center justify-center rounded-full bg-white/10 text-lg backdrop-blur transition duration-300 group-hover:-rotate-45 group-hover:bg-white group-hover:text-stone-900">
            →
          </span>
        </div>

        <div>
          <span
            className={`mb-3 block h-1 w-10 rounded-full ${a.bar} transition-all duration-500 group-hover:w-20`}
          />
          <h3 className="font-display text-2xl font-semibold">
            <T en={area.title} mr={mr?.title} />
          </h3>
          <p className="mt-2 line-clamp-2 max-w-xs text-sm text-white/80">
            <T en={area.short} mr={mr?.short} />
          </p>
        </div>
      </div>
    </Link>
  );
}
