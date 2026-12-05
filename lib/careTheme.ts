import type { Accent } from "./care";

// Dark, desaturated bases. The bright accent is used only for small details.
export const accents: Record<
  Accent,
  {
    card: string;
    soft: string;
    text: string;
    bar: string;
    chip: string;
    glow: string;
  }
> = {
  emerald: {
    card: "from-emerald-950 via-emerald-900 to-stone-900",
    soft: "bg-emerald-50",
    text: "text-emerald-700",
    bar: "bg-emerald-400",
    chip: "bg-emerald-400/15 text-emerald-200 ring-emerald-300/30",
    glow: "rgba(52,211,153,0.30)",
  },
  amber: {
    card: "from-amber-950 via-stone-900 to-stone-900",
    soft: "bg-amber-50",
    text: "text-amber-700",
    bar: "bg-amber-400",
    chip: "bg-amber-400/15 text-amber-200 ring-amber-300/30",
    glow: "rgba(251,191,36,0.28)",
  },
  rose: {
    card: "from-rose-950 via-stone-900 to-stone-900",
    soft: "bg-rose-50",
    text: "text-rose-700",
    bar: "bg-rose-400",
    chip: "bg-rose-400/15 text-rose-200 ring-rose-300/30",
    glow: "rgba(251,113,133,0.28)",
  },
  sky: {
    card: "from-sky-950 via-slate-900 to-stone-900",
    soft: "bg-sky-50",
    text: "text-sky-700",
    bar: "bg-sky-400",
    chip: "bg-sky-400/15 text-sky-200 ring-sky-300/30",
    glow: "rgba(56,189,248,0.28)",
  },
  violet: {
    card: "from-violet-950 via-stone-900 to-stone-900",
    soft: "bg-violet-50",
    text: "text-violet-700",
    bar: "bg-violet-400",
    chip: "bg-violet-400/15 text-violet-200 ring-violet-300/30",
    glow: "rgba(167,139,250,0.28)",
  },
  indigo: {
    card: "from-indigo-950 via-stone-900 to-stone-900",
    soft: "bg-indigo-50",
    text: "text-indigo-700",
    bar: "bg-indigo-400",
    chip: "bg-indigo-400/15 text-indigo-200 ring-indigo-300/30",
    glow: "rgba(129,140,248,0.28)",
  },
};
