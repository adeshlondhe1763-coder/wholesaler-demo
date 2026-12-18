"use client";

import Image from "next/image";
import { useState } from "react";
import {
  getThumbUrl,
  isSupabaseProductImageUrl,
  productImageAlt,
} from "../lib/productImage";

type Kind = "dropper" | "tub" | "tube" | "tonic";
export type Look = { kind: Kind; accent: string; tint: string };

export const looks: Record<string, Look> = {
  Dilutions: { kind: "dropper", accent: "#1e40af", tint: "#bfdbfe" },
  "Mother Tinctures": { kind: "dropper", accent: "#1f2937", tint: "#fde68a" },
  "Biochemic Tablets": { kind: "tub", accent: "#0369a1", tint: "#bae6fd" },
  Tablets: { kind: "tub", accent: "#0369a1", tint: "#bae6fd" },
  "Ointments & Oils": { kind: "tube", accent: "#9f1239", tint: "#fecdd3" },
  "Tonics & Syrups": { kind: "tonic", accent: "#5b21b6", tint: "#ddd6fe" },
  Drops: { kind: "dropper", accent: "#0e7490", tint: "#a5f3fc" },
  "Personal Care": { kind: "tube", accent: "#0f766e", tint: "#ccfbf1" },
};
const fallback: Look = { kind: "dropper", accent: "#047857", tint: "#a7f3d0" };

function wrap(text: string, max: number, maxLines = 2): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (next.length <= max) cur = next;
    else {
      if (cur) lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  const out = lines
    .slice(0, maxLines)
    .map((l) => (l.length > max ? `${l.slice(0, max - 1)}…` : l));
  if (lines.length > maxLines)
    out[maxLines - 1] =
      `${out[maxLines - 1].replace(/…$/, "").slice(0, max - 1)}…`;
  return out;
}

function Defs() {
  return (
    <defs>
      <linearGradient id="pt-amber" x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" stopColor="#4a1d07" />
        <stop offset="0.3" stopColor="#b45309" />
        <stop offset="0.48" stopColor="#e08a1e" />
        <stop offset="0.7" stopColor="#92400e" />
        <stop offset="1" stopColor="#3b1605" />
      </linearGradient>
      <linearGradient id="pt-brown" x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" stopColor="#2a1306" />
        <stop offset="0.3" stopColor="#6b3410" />
        <stop offset="0.48" stopColor="#8a4a14" />
        <stop offset="0.72" stopColor="#4a230a" />
        <stop offset="1" stopColor="#1f0e04" />
      </linearGradient>
      <linearGradient id="pt-plastic" x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" stopColor="#cbd5e1" />
        <stop offset="0.3" stopColor="#ffffff" />
        <stop offset="0.65" stopColor="#f1f5f9" />
        <stop offset="1" stopColor="#b6c2d1" />
      </linearGradient>
      <linearGradient id="pt-shade" x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.05" />
        <stop offset="0.25" stopColor="#ffffff" stopOpacity="0.45" />
        <stop offset="0.6" stopColor="#000000" stopOpacity="0" />
        <stop offset="1" stopColor="#000000" stopOpacity="0.35" />
      </linearGradient>
      <radialGradient id="pt-floor">
        <stop offset="0" stopColor="#0f2a20" stopOpacity="0.35" />
        <stop offset="1" stopColor="#0f2a20" stopOpacity="0" />
      </radialGradient>
    </defs>
  );
}

function Cap({
  x,
  y,
  w,
  h,
  color,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
}) {
  const ribs = [];
  for (let i = 1; i < 5; i++) {
    const rx = x + (w / 5) * i;
    ribs.push(
      <line
        key={i}
        x1={rx}
        x2={rx}
        y1={y + 3}
        y2={y + h - 3}
        stroke="#000"
        strokeOpacity="0.12"
        strokeWidth="0.8"
      />,
    );
  }
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={5} fill={color} />
      {ribs}
      <rect x={x} y={y} width={w} height={h} rx={5} fill="url(#pt-shade)" />
    </g>
  );
}

function Label({
  x,
  y,
  w,
  h,
  accent,
  brand,
  lines,
  potency,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  accent: string;
  brand: string;
  lines: string[];
  potency: string;
}) {
  const cx = x + w / 2;
  const body = y + 10;
  const nameY = lines.length > 1 ? body + 12 : body + 16;
  return (
    <g fontFamily="Georgia, 'Times New Roman', serif" textAnchor="middle">
      <path
        d={`M${x} ${body} V${y + 3} Q${x} ${y} ${x + 3} ${y} H${x + w - 3} Q${x + w} ${y} ${x + w} ${y + 3} V${body} Z`}
        fill={accent}
      />
      <path
        d={`M${x} ${body} H${x + w} V${y + h - 3} Q${x + w} ${y + h} ${x + w - 3} ${y + h} H${x + 3} Q${x} ${y + h} ${x} ${y + h - 3} Z`}
        fill="#faf7f0"
        stroke="#e5dcc5"
        strokeWidth="0.5"
      />
      <text
        x={cx}
        y={y + 7}
        fontFamily="Arial, Helvetica, sans-serif"
        fontSize={4.8}
        fontWeight={700}
        letterSpacing={0.7}
        fill="#ffffff"
      >
        {brand.toUpperCase().slice(0, 16)}
      </text>
      {lines.map((l, i) => (
        <text
          key={i}
          x={cx}
          y={nameY + i * 8.2}
          fontSize={6.6}
          fontWeight={700}
          fill="#1f2937"
        >
          {l}
        </text>
      ))}
      {potency && (
        <>
          <rect
            x={cx - 11}
            y={y + h - 13}
            width={22}
            height={8}
            rx={4}
            fill={accent}
            fillOpacity="0.12"
          />
          <text
            x={cx}
            y={y + h - 7.4}
            fontFamily="Arial, Helvetica, sans-serif"
            fontSize={4.9}
            fontWeight={700}
            fill={accent}
          >
            {potency}
          </text>
        </>
      )}
    </g>
  );
}

export function Illustration({
  look,
  name,
  brand,
  potency,
  backdrop = true,
  compact = false,
  className = "size-full",
}: {
  look: Look;
  name: string;
  brand: string;
  potency: string;
  backdrop?: boolean;
  compact?: boolean;
  className?: string;
}) {
  const { kind, accent, tint } = look;
  const lines = wrap(name, kind === "tube" ? 10 : 11);
  const label = { accent, brand, lines, potency };
  const bottleTransform = compact
    ? kind === "tub"
      ? "translate(100 84) scale(1.18) translate(-100 -84)"
      : "translate(100 76) scale(1.1) translate(-100 -76)"
    : undefined;

  return (
    <svg
      viewBox="0 0 200 150"
      className={className}
      role="img"
      aria-label={name}
    >
      <Defs />
      {backdrop && (
        <circle
          cx="100"
          cy="76"
          r={compact ? 40 : 54}
          fill={tint}
          opacity="0.45"
        />
      )}

      <g transform={bottleTransform}>

      {kind === "tube" ? (
        <>
          <ellipse cx="100" cy="133" rx="38" ry="5" fill="url(#pt-floor)" />
          <rect x="92" y="32" width="16" height="10" rx="2" fill="#cbd5e1" />
          <Cap x={88} y={14} w={24} h={20} color={accent} />
          <path
            d="M72 46 Q100 32 128 46 L124 120 H76 Z"
            fill="url(#pt-plastic)"
            stroke="#cbd5e1"
            strokeWidth="0.8"
          />
          <rect x="76" y="119" width="48" height="9" rx="1.5" fill="#cbd5e1" />
          <path d="M80 122h40M80 125h40" stroke="#94a3b8" strokeWidth="0.6" />
          <Label x={78} y={56} w={44} h={50} {...label} />
        </>
      ) : kind === "tub" ? (
        <>
          <ellipse cx="100" cy="133" rx="42" ry="5" fill="url(#pt-floor)" />
          <rect
            x="68"
            y="56"
            width="64"
            height="74"
            rx="10"
            fill="url(#pt-plastic)"
            stroke="#cbd5e1"
            strokeWidth="0.8"
          />
          <Cap x={64} y={38} w={72} h={22} color={accent} />
          <Label x={74} y={70} w={52} h={50} {...label} />
        </>
      ) : kind === "tonic" ? (
        <>
          <ellipse cx="100" cy="133" rx="44" ry="5" fill="url(#pt-floor)" />
          <path
            d="M64 62 Q64 54 72 52 L88 48 V40 H112 V48 L128 52 Q136 54 136 62 V122 Q136 131 127 131 H73 Q64 131 64 122 Z"
            fill="url(#pt-brown)"
          />
          <rect
            x="69"
            y="64"
            width="6"
            height="56"
            rx="3"
            fill="#fff"
            opacity="0.2"
          />
          <Cap x={84} y={16} w={32} h={26} color="#f8fafc" />
          <rect x="84" y="36" width="32" height="3" fill={accent} />
          <Label x={72} y={70} w={56} h={52} {...label} />
        </>
      ) : (
        <>
          <ellipse cx="100" cy="133" rx="38" ry="5" fill="url(#pt-floor)" />
          <path
            d="M70 64 Q70 56 78 54 L90 50 V42 H110 V50 L122 54 Q130 56 130 64 V122 Q130 131 121 131 H79 Q70 131 70 122 Z"
            fill="url(#pt-amber)"
          />
          <rect
            x="75"
            y="66"
            width="5"
            height="56"
            rx="2.5"
            fill="#fff"
            opacity="0.22"
          />
          <rect
            x="123"
            y="66"
            width="2"
            height="52"
            rx="1"
            fill="#fff"
            opacity="0.1"
          />
          <rect
            x="88"
            y="38"
            width="24"
            height="6"
            rx="2"
            fill="#2b1608"
            opacity="0.75"
          />
          <Cap x={85} y={14} w={30} h={26} color={accent} />
          <Label x={76} y={72} w={48} h={48} {...label} />
        </>
      )}
      </g>
    </svg>
  );
}

export default function ProductThumb({
  category,
  imageUrl,
  name,
  brand,
  potency,
  size = 400,
  backdrop = true,
  compact = false,
  className,
  imgPadding,
  variant = "thumb",
  priority = false,
}: {
  category: string | null;
  imageUrl: string | null;
  name: string;
  brand?: string | null;
  potency?: string | null;
  size?: number;
  backdrop?: boolean;
  compact?: boolean;
  className?: string;
  imgPadding?: string;
  variant?: "thumb" | "full";
  priority?: boolean;
}) {
  const [failedSources, setFailedSources] = useState<Set<string>>(
    () => new Set(),
  );
  const [loadedSource, setLoadedSource] = useState<string | null>(null);
  const look = (category && looks[category]) || fallback;
  const thumbnailUrl = variant === "full" ? imageUrl : getThumbUrl(imageUrl);
  const useOriginalFallback = Boolean(
    imageUrl &&
      thumbnailUrl &&
      thumbnailUrl !== imageUrl &&
      failedSources.has(thumbnailUrl),
  );
  const sourceUrl = useOriginalFallback ? imageUrl : thumbnailUrl;
  const showImage = Boolean(sourceUrl && !failedSources.has(sourceUrl));
  const imageLoaded = Boolean(sourceUrl && loadedSource === sourceUrl);
  const alt = productImageAlt(name, brand, potency);
  const boxClass =
    className ??
    `${compact ? "aspect-[4/3]" : "aspect-square"} w-full overflow-hidden bg-[radial-gradient(circle_at_50%_35%,#ffffff_0%,#e1e9e4_100%)]`;
  const padClass = imgPadding ?? (compact ? "p-2" : "p-3");
  const imgClass = `size-full object-contain ${padClass} mix-blend-multiply`;

  const handleImageError = () => {
    if (!sourceUrl) return;
    setFailedSources((current) => {
      if (current.has(sourceUrl)) return current;
      const next = new Set(current);
      next.add(sourceUrl);
      return next;
    });
  };

  const handleImageLoad = () => {
    if (sourceUrl) setLoadedSource(sourceUrl);
  };

  return (
    <div className={`relative ${boxClass}`}>
      {showImage && !imageLoaded && (
        <div
          aria-hidden="true"
          className="absolute inset-0 z-0 bg-neutral-200"
        />
      )}
      {showImage && sourceUrl ? (
        isSupabaseProductImageUrl(sourceUrl) ? (
          <Image
            src={sourceUrl}
            alt={alt}
            width={size}
            height={size}
            loading={priority ? "eager" : "lazy"}
            decoding={priority ? undefined : "async"}
            fetchPriority={priority ? "high" : "auto"}
            unoptimized
            onError={handleImageError}
            onLoad={handleImageLoad}
            className={`relative z-10 ${imgClass}`}
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={sourceUrl}
            alt={alt}
            width={size}
            height={size}
            loading={priority ? "eager" : "lazy"}
            decoding={priority ? undefined : "async"}
            fetchPriority={priority ? "high" : "auto"}
            onError={handleImageError}
            onLoad={handleImageLoad}
            className={`relative z-10 ${imgClass}`}
          />
        )
      ) : (
        <Illustration
          look={look}
          name={name}
          brand={brand ?? ""}
          potency={potency ?? ""}
          backdrop={backdrop}
          compact={compact}
        />
      )}
    </div>
  );
}
