type Look = { bg: string; fg: string; icon: "bottle" | "pill" | "tube" };

const looks: Record<string, Look> = {
  Dilutions: { bg: "bg-emerald-50", fg: "text-emerald-700", icon: "bottle" },
  "Mother Tinctures": {
    bg: "bg-amber-50",
    fg: "text-amber-700",
    icon: "bottle",
  },
  "Biochemic Tablets": { bg: "bg-sky-50", fg: "text-sky-700", icon: "pill" },
  "Ointments & Oils": { bg: "bg-rose-50", fg: "text-rose-700", icon: "tube" },
  "Tonics & Syrups": {
    bg: "bg-violet-50",
    fg: "text-violet-700",
    icon: "bottle",
  },
  Drops: { bg: "bg-cyan-50", fg: "text-cyan-700", icon: "bottle" },
};

const fallback: Look = {
  bg: "bg-stone-100",
  fg: "text-stone-500",
  icon: "bottle",
};

function Icon({ kind }: { kind: Look["icon"] }) {
  const common = {
    viewBox: "0 0 48 48",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className: "h-14 w-14",
    "aria-hidden": true,
  };
  if (kind === "pill") {
    return (
      <svg {...common}>
        <circle cx="24" cy="24" r="14" />
        <path d="M14 34L34 14" />
      </svg>
    );
  }
  if (kind === "tube") {
    return (
      <svg {...common}>
        <path d="M14 7h20v7H14z" />
        <path d="M15 14l-1 24a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2l-1-24" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <path d="M19 6h10v6l3 4v24a3 3 0 0 1-3 3H19a3 3 0 0 1-3-3V16l3-4V6z" />
      <path d="M16 25h16" />
    </svg>
  );
}

export default function ProductThumb({
  category,
  imageUrl,
  name,
}: {
  category: string | null;
  imageUrl: string | null;
  name: string;
}) {
  const look = (category && looks[category]) || fallback;

  if (imageUrl) {
    return (
      <div className="aspect-[4/3] w-full overflow-hidden bg-stone-100">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageUrl}
          alt={name}
          className="h-full w-full object-cover"
          loading="lazy"
        />
      </div>
    );
  }

  return (
    <div
      className={`flex aspect-[4/3] w-full items-center justify-center ${look.bg} ${look.fg}`}
    >
      <Icon kind={look.icon} />
    </div>
  );
}
