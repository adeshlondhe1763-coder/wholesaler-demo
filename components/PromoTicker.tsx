import Link from "next/link";
import T from "./T";

type TickerEntry = {
  icon: "bolt" | "spark" | "clock" | "truck" | "shield";
  en: string;
  mr: string;
};

function TickerGlyph({ kind }: { kind: TickerEntry["icon"] }) {
  if (kind === "bolt") {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        className="size-5 shrink-0 text-amber-700"
        aria-hidden="true"
      >
        <path d="M13 2L4.5 13.5H11L10 22l9.5-11.5H13V2z" />
      </svg>
    );
  }
  if (kind === "clock") {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        className="size-5 shrink-0 text-brand-700"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <span
      aria-hidden="true"
      className="inline-block size-2 shrink-0 rounded-full bg-current opacity-70"
    />
  );
}

export default function PromoTicker({
  maxOff = 0,
  saleBanner,
  saleBannerOn = false,
}: {
  maxOff?: number;
  saleBanner?: string | null;
  saleBannerOn?: boolean;
}) {
  const cleanBanner = saleBannerOn ? (saleBanner?.trim() ?? "") : "";
  const hasOffer = maxOff > 0 || cleanBanner.length > 0;

  const offerItems: TickerEntry[] = [
    ...(maxOff > 0
      ? [
          {
            icon: "bolt" as const,
            en: `Now Get Discount Up to ${maxOff}% OFF`,
            mr: `आता ${maxOff}% पर्यंत खास सूट मिळवा`,
          },
        ]
      : []),
    ...(cleanBanner
      ? [
          {
            icon: "bolt" as const,
            en: cleanBanner,
            mr: cleanBanner,
          },
        ]
      : []),
    {
      icon: "bolt",
      en: "Special Offers on Selected Homoeopathic Packs",
      mr: "निवडक होमिओपॅथिक औषधांवर विशेष ऑफर",
    },
    {
      icon: "spark",
      en: "Direct WhatsApp Wholesale & Retail Orders",
      mr: "थेट WhatsApp वर घाऊक व किरकोळ ऑर्डर",
    },
  ];

  const normalItems: TickerEntry[] = [
    {
      icon: "spark",
      en: "Wholesale & Retail Homoeopathic Pharmacy",
      mr: "घाऊक व किरकोळ होमिओपॅथिक फार्मसी",
    },
    {
      icon: "clock",
      en: "Open Monday–Sunday 9:00 AM – 9:00 PM",
      mr: "सोमवार ते रविवार सकाळी ९:०० ते रात्री ९:०० खुले",
    },
    {
      icon: "spark",
      en: "SBL · Bakson · Dr. Reckeweg · Adven · New Life · Wheezal",
      mr: "SBL · Bakson · Dr. Reckeweg · Adven · New Life · Wheezal",
    },
    {
      icon: "spark",
      en: "Order Easily via WhatsApp — Zero Online Payment Hassle",
      mr: "WhatsApp वर सहज ऑर्डर करा — ऑनलाइन पेमेंटची गरज नाही",
    },
  ];

  const items = hasOffer ? offerItems : normalItems;
  const href = maxOff > 0 ? "/products?view=sale" : "/products";

  const renderTrack = (hiddenCopy = false) => (
    <div
      aria-hidden={hiddenCopy || undefined}
      className="flex shrink-0 items-center"
    >
      {items.map((item, idx) => (
        <span
          key={`${hiddenCopy ? "b" : "a"}-${idx}`}
          className="inline-flex items-center gap-2.5 px-6 text-base font-medium"
        >
          <TickerGlyph kind={item.icon} />
          <span className="whitespace-nowrap">
            <T en={item.en} mr={item.mr} />
          </span>
        </span>
      ))}
    </div>
  );

  return (
    <div
      role="region"
      aria-label={hasOffer ? "Active offers" : "Store highlights"}
      className={`marquee-track relative left-1/2 w-screen -translate-x-1/2 overflow-hidden py-3 ${
        hasOffer
          ? "bg-linear-to-r from-[#fef08a] via-[#fef9c3] to-[#fef08a] text-stone-900"
          : "bg-linear-to-r from-emerald-50 via-[#effaf5] to-emerald-50 text-brand-950"
      }`}
    >
      <Link
        href={href}
        className="animate-marquee items-center focus:outline-none focus-visible:underline"
      >
        {renderTrack(false)}
        {renderTrack(true)}
      </Link>
    </div>
  );
}
