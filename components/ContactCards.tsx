"use client";

import { useEffect, useState, type ReactNode } from "react";
import { supabase } from "../lib/supabase";
import { shop } from "../lib/shop";
import { shopMr } from "../lib/shopMr";
import { ChatIcon, ClockIcon, PhoneIcon, PinIcon } from "./Icons";
import T from "./T";

function Row({
  icon,
  label,
  children,
}: {
  icon: ReactNode;
  label: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex gap-4">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-gold-400">
        {icon}
      </span>
      <div className="min-w-0 text-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-200/80">
          {label}
        </p>
        <div className="mt-1 space-y-1 text-white">{children}</div>
      </div>
    </div>
  );
}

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

  return (
    <aside className="flex flex-col gap-7 rounded-2xl bg-linear-to-b from-brand-900 to-brand-800 p-7 text-white sm:p-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold-400">
          <T en="Get in touch" mr="संपर्क करा" />
        </p>
        <h2 className="mt-2 font-display text-2xl font-semibold">
          <T en={shop.name} mr={shopMr.name} />
        </h2>
      </div>

      <Row
        icon={<PinIcon className="size-5" />}
        label={<T en="Visit" mr="भेट द्या" />}
      >
        <p>
          <T en={shop.address} mr={shopMr.address} />
        </p>
        <a
          href={maps}
          target="_blank"
          rel="noopener noreferrer"
          className="text-gold-400 underline"
        >
          <T en="Get directions" mr="रस्ता पाहा" />
        </a>
      </Row>

      <Row
        icon={<PhoneIcon className="size-5" />}
        label={<T en="Call" mr="फोन" />}
      >
        <a href={`tel:${shop.phoneTel}`} className="hover:underline">
          {shop.phoneDisplay}
        </a>
      </Row>

      <Row icon={<ChatIcon className="size-5" />} label="WhatsApp">
        {wa ? (
          <a
            href={`https://wa.me/${wa}`}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:underline"
          >
            <T en="Chat with us" mr="चॅट करा" />
          </a>
        ) : (
          <span>
            <T en="Chat with us" mr="चॅट करा" />
          </span>
        )}
      </Row>

      <Row
        icon={<ClockIcon className="size-5" />}
        label={<T en="Opening hours" mr="वेळा" />}
      >
        <ul className="space-y-1">
          {shop.hours.map(([day, time], i) => (
            <li key={day}>
              <span className="text-emerald-100">
                <T en={day} mr={shopMr.hours[i]?.[0]} />:
              </span>{" "}
              <T en={time} mr={shopMr.hours[i]?.[1]} />
            </li>
          ))}
        </ul>
      </Row>

      <p className="mt-auto border-t border-white/15 pt-5 text-xs text-emerald-100/80">
        <T en={shop.licence} mr={shopMr.licence} />
      </p>
    </aside>
  );
}
