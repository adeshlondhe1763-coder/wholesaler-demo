import T from "./T";

export const categoryMr: Record<string, string> = {
  Dilutions: "डायल्युशन",
  "Mother Tinctures": "मदर टिंक्चर",
  "Biochemic Tablets": "बायोकेमिक गोळ्या",
  "Ointments & Oils": "मलम व तेल",
  "Tonics & Syrups": "टॉनिक व सिरप",
  Drops: "ड्रॉप्स",
};

export default function CategoryLabel({ name }: { name: string }) {
  return <T en={name} mr={categoryMr[name] ?? name} />;
}
