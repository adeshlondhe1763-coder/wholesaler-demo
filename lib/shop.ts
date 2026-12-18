export const FREE_DELIVERY_THRESHOLD = 1000;

export const shop = {
  shortName: "Suman Homoeo", // shown in the header on phones, confirm with him
  categories: [
    "Tablets",
    "Drops",
    "Tonics & Syrups",
    "Ointments & Oils",
    "Personal Care",
    "Biochemic Tablets",
    "Dilutions",
    "Mother Tinctures",
  ],
  name: "Suman Homoeo Pharmacy",
  tagline: "Homoeopathic medicines for doctors, medical retailers and families.",
  address: "Venegaon, Solapur, Maharashtra",
  phoneDisplay: "+91 8446480580",
  phoneTel: "+918446480580",
  hours: [
    ["Monday to Sunday", "9:00 am to 9:00 pm"],
  ] as [string, string][],
  licence: "Drug Licence No. MH-SOL-599563",
  // Storefront logo asset in public/brand/
  logo: "/brand/logo-full.png",
  mapQuery: "Suman Homoeo Pharmacy Venegaon Solapur",
  brands: [
    "Adven",
    "Bakson",
    "Dr. Reckeweg & Co. GmbH",
    "New Life",
    "SBL",
    "Wheezal",
  ], // fallback when product_brands view is empty
};

export function formatShopPhone(whatsappNumber?: string | null): {
  display: string;
  tel: string;
} {
  const digits = (whatsappNumber ?? "").replace(/\D/g, "");
  if (!digits) {
    return { display: shop.phoneDisplay, tel: shop.phoneTel };
  }
  if (digits.length === 10) {
    return { display: `+91 ${digits}`, tel: `+91${digits}` };
  }
  if (digits.length === 11 && digits.startsWith("0")) {
    const local = digits.slice(1);
    return { display: `+91 ${local}`, tel: `+91${local}` };
  }
  if (digits.length === 12 && digits.startsWith("91")) {
    return { display: `+91 ${digits.slice(2)}`, tel: `+${digits}` };
  }
  return { display: `+${digits}`, tel: `+${digits}` };
}
