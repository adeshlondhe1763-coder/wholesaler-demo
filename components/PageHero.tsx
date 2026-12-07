import type { ReactNode } from "react";

const tones = {
  green: "from-brand-900 via-brand-800 to-accent-700",
  dark: "from-stone-900 via-stone-800 to-brand-900",
  warm: "from-brand-800 via-brand-700 to-accent-600",
  gold: "from-amber-900 via-amber-800 to-yellow-700",
};

export default function PageHero({
  eyebrow,
  title,
  subtitle,
  tone = "green",
  art,
  children,
}: {
  eyebrow: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  tone?: keyof typeof tones;
  art?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section
      className={`relative overflow-hidden rounded-2xl bg-linear-to-br ${tones[tone]} text-white`}
    >
      <div className="pointer-events-none absolute -right-16 -top-16 size-64 rounded-full border border-white/10" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.07)_1px,transparent_1px)] [background-size:22px_22px]" />
      <div className="relative grid items-center gap-4 px-6 py-6 sm:px-10 sm:py-7 lg:grid-cols-[1.4fr_0.6fr]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold-400">
            {eyebrow}
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold leading-tight sm:text-4xl">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-2 max-w-xl text-sm text-white/90 sm:text-base">
              {subtitle}
            </p>
          )}
          {children && <div className="mt-4">{children}</div>}
        </div>
        {art && <div className="hidden lg:block">{art}</div>}
      </div>
    </section>
  );
}
