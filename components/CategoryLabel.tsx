import T from "./T";

const categoryMr: Record<string, string> = {
  Dilutions: "डायल्युशन",
  "Mother Tinctures": "मदर टिंक्चर",
  "Biochemic Tablets": "बायोकेमिक गोळ्या",
  Tablets: "गोळ्या",
  "Ointments & Oils": "मलम व तेल",
  "Tonics & Syrups": "टॉनिक व सिरप",
  Drops: "ड्रॉप्स",
  "Personal Care": "वैयक्तिक निगा",
};

export default function CategoryLabel({ name }: { name: string }) {
  return <T en={name} mr={categoryMr[name] ?? name} />;
}
