import type { ReactNode } from "react";

const tones = {
  green: "from-brand-900 via-brand-800 to-accent-700",
  dark: "from-stone-900 via-stone-800 to-brand-900",
  warm: "from-brand-800 via-brand-700 to-accent-600",
};

export default function PageHero({
  eyebrow,
  title,
  subtitle,
  tone = "green",
  art,
  children,
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  tone?: keyof typeof tones;
  art?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section
      className={`relative overflow-hidden rounded-3xl bg-linear-to-br ${tones[tone]} text-white`}
    >
      <div className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full border border-white/10" />
      <div className="pointer-events-none absolute -right-8 -top-8 size-60 rounded-full border border-white/10" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.07)_1px,transparent_1px)] [background-size:24px_24px]" />
      <div className="relative grid items-center gap-6 px-6 py-10 sm:px-12 sm:py-14 lg:grid-cols-[1.2fr_0.8fr]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold-400">
            {eyebrow}
          </p>
          <h1 className="mt-3 font-display text-4xl font-semibold leading-tight sm:text-5xl">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-3 max-w-xl text-base text-emerald-50/90 sm:text-lg">
              {subtitle}
            </p>
          )}
          {children && <div className="mt-6">{children}</div>}
        </div>
        {art && <div className="hidden lg:block">{art}</div>}
      </div>
    </section>
  );
}
