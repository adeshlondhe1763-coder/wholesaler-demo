import Image from "next/image";
import Link from "next/link";
import { formatShopPhone, shop } from "../lib/shop";
import { shopMr } from "../lib/shopMr";
import T from "./T";
import { ClockIcon, PhoneIcon, PinIcon, ShieldIcon } from "./Icons";

const explore = [
  { href: "/", en: "Home", mr: "मुख्यपृष्ठ" },
  { href: "/products", en: "All medicines", mr: "सर्व औषधे" },
  { href: "/products?view=sale", en: "Offers", mr: "ऑफर्स" },
  { href: "/products?view=new", en: "New arrivals", mr: "नवीन औषधे" },
  { href: "/contact", en: "Contact us", mr: "संपर्क करा" },
  { href: "/cart", en: "Your cart", mr: "तुमचे कार्ट" },
];

export default function Footer({
  whatsappNumber,
}: {
  whatsappNumber?: string | null;
}) {
  const phone = formatShopPhone(whatsappNumber);
  const heading =
    "text-xs font-semibold uppercase tracking-[0.22em] text-gold-400";
  const link =
    "text-sm text-emerald-100/90 transition hover:translate-x-1 hover:text-white";

  return (
    <footer className="relative mt-16 overflow-hidden bg-linear-to-b from-brand-900 to-[#03251b] text-emerald-100">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.05)_1px,transparent_1px)] [background-size:26px_26px]" />

      <div className="relative mx-auto max-w-360 px-4 pt-14 sm:px-6">
        <div className="grid gap-10 pb-14 sm:grid-cols-2 lg:grid-cols-[1.3fr_0.9fr_1.2fr]">
          <div>
            <div className="inline-flex rounded-2xl bg-white px-4 py-2.5 shadow-sm">
              <Image
                src="/brand/logo-full.png"
                alt={shop.name}
                width={160}
                height={113}
                unoptimized
                className="h-auto w-36 object-contain sm:w-40"
              />
            </div>
            <p className="mt-4 max-w-xs text-sm text-emerald-100/80">
              <T en={shop.tagline} mr={shopMr.tagline} />
            </p>
            <p className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-xs text-emerald-100">
              <ShieldIcon className="size-4 text-gold-400" />
              <T en={shop.licence} mr={shopMr.licence} />
            </p>
          </div>

          <div>
            <p className={heading}>
              <T en="Explore" mr="मुख्य दुवे" />
            </p>
            <ul className="mt-4 space-y-2.5">
              {explore.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className={`inline-block ${link}`}>
                    <T en={l.en} mr={l.mr} />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-5">
            <p className={heading}>
              <T en="Visit or call" mr="भेट द्या किंवा फोन करा" />
            </p>
            <div className="flex gap-3 text-sm">
              <PinIcon className="mt-0.5 size-5 shrink-0 text-gold-400" />
              <p>
                <T en={shop.address} mr={shopMr.address} />
              </p>
            </div>
            <div className="flex gap-3 text-sm">
              <PhoneIcon className="mt-0.5 size-5 shrink-0 text-gold-400" />
              <a href={`tel:${phone.tel}`} className="hover:text-white">
                {phone.display}
              </a>
            </div>
            <div className="flex gap-3 text-sm">
              <ClockIcon className="mt-0.5 size-5 shrink-0 text-gold-400" />
              <ul className="space-y-1">
                {shop.hours.map(([day, time], i) => (
                  <li key={day}>
                    <span className="text-emerald-100/70">
                      <T en={day} mr={shopMr.hours[i]?.[0]} />:
                    </span>{" "}
                    <T en={time} mr={shopMr.hours[i]?.[1]} />
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <p
          aria-hidden="true"
          className="pointer-events-none -mb-6 select-none text-center font-display text-[14vw] font-semibold uppercase leading-none tracking-wider text-white/5"
        >
          <T en={shop.shortName} mr={shopMr.shortName} />
        </p>
      </div>

      <div className="relative border-t border-white/10 bg-black/20">
        <div className="mx-auto flex max-w-360 flex-col items-center justify-between gap-3 px-4 py-5 pb-20 text-center text-xs text-emerald-100/70 sm:flex-row sm:px-6 sm:pb-5 sm:text-left">
          <p className="max-w-3xl">
            <T
              en="Information on this website is for general awareness and is not a substitute for professional medical advice. Always read product labels and instructions carefully before use."
              mr="या वेबसाईटवरील माहिती फक्त सर्वसाधारण जागरूकतेसाठी आहे; ती व्यावसायिक वैद्यकीय सल्ल्याला पर्याय नाही. कोणतेही औषध वापरण्यापूर्वी लेबल व सूचना काळजीपूर्वक वाचा."
            />
          </p>
          <a
            href="#"
            className="shrink-0 rounded-full border border-white/20 px-4 py-2 font-semibold text-white hover:bg-white/10"
          >
            <T en="Back to top ↑" mr="वर जा ↑" />
          </a>
        </div>
      </div>
    </footer>
  );
}
