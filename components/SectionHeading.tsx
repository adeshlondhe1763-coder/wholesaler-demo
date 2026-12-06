import Link from "next/link";
import type { ReactNode } from "react";

export default function SectionHeading({
  eyebrow,
  eyebrowClass = "text-gold-600",
  title,
  subtitle,
  href,
  linkLabel = "View all",
}: {
  eyebrow?: ReactNode;
  eyebrowClass?: string;
  title: ReactNode;
  subtitle?: ReactNode;
  href?: string;
  linkLabel?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        {eyebrow && (
          <p
            className={`text-xs font-semibold uppercase tracking-[0.2em] ${eyebrowClass}`}
          >
            {eyebrow}
          </p>
        )}
        <h2 className="mt-1 font-display text-2xl font-semibold text-stone-900 sm:text-3xl">
          {title}
        </h2>
        {subtitle && (
          <p className="mt-1 max-w-xl text-sm text-stone-600">{subtitle}</p>
        )}
      </div>
      {href && (
        <Link
          href={href}
          className="link-u arrow-nudge text-sm font-semibold text-brand-700"
        >
          {linkLabel} <span className="arrow">→</span>
        </Link>
      )}
    </div>
  );
}
