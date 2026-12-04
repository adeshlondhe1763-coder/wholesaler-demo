"use client";

import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { shop } from "../lib/shop";
import { ChatIcon, PhoneIcon, PinIcon } from "./Icons";

export default function ContactCards() {
  const [wa, setWa] = useState<string | null>(null);

  useEffect(() => {
    supabase
      .from("settings")
      .select("whatsapp_number")
      .eq("id", 1)
      .single()
      .then(({ data }) => setWa(data?.whatsapp_number ?? null));
  }, []);

  const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(shop.mapQuery)}`;
  const cards = [
    {
      icon: <PhoneIcon />,
      title: "Call us",
      text: shop.phoneDisplay,
      href: `tel:${shop.phoneTel}`,
      tone: "from-sky-500 to-blue-700",
      external: false,
    },
    {
      icon: <ChatIcon />,
      title: "WhatsApp",
      text: "Chat with us",
      href: wa ? `https://wa.me/${wa}` : undefined,
      tone: "from-emerald-500 to-green-700",
      external: true,
    },
    {
      icon: <PinIcon />,
      title: "Visit us",
      text: shop.address,
      href: maps,
      tone: "from-amber-500 to-orange-700",
      external: true,
    },
  ];

  return (
    <div className="grid gap-4 md:grid-cols-3">
      {cards.map((c) => (
        <a
          key={c.title}
          href={c.href}
          target={c.external ? "_blank" : undefined}
          rel={c.external ? "noopener noreferrer" : undefined}
          className="group flex items-center gap-4 rounded-2xl border border-stone-200 bg-white p-5 transition hover:-translate-y-1 hover:shadow-lg"
        >
          <span
            className={`flex size-14 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br ${c.tone} text-white shadow-md`}
          >
            {c.icon}
          </span>
          <span className="min-w-0">
            <span className="block text-xs font-semibold uppercase tracking-[0.18em] text-stone-500">
              {c.title}
            </span>
            <span className="mt-0.5 block text-sm font-semibold text-stone-900">
              {c.text}
            </span>
          </span>
        </a>
      ))}
    </div>
  );
}
