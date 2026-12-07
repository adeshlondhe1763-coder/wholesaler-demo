"use client";

import T from "./T";
import { pick, useLang } from "./useLang";

export default function WhatsAppAsk({ number }: { number: string }) {
  const lang = useLang();
  const text = encodeURIComponent(
    pick(
      lang,
      "Hello, I am looking for a medicine that I could not find on your website.",
      "नमस्कार, मला तुमच्या वेबसाईटवर न सापडलेले एक औषध हवे आहे.",
    ),
  );

  return (
    <a
      href={`https://wa.me/${number}?text=${text}`}
      target="_blank"
      rel="noopener noreferrer"
      className="rounded-full bg-gold-400 px-6 py-3 text-sm font-semibold text-stone-900 hover:bg-gold-500"
    >
      <T en="Ask on WhatsApp" mr="WhatsApp वर विचारा" />
    </a>
  );
}
