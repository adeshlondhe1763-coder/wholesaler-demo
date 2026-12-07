"use client";

import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { ChatIcon } from "./Icons";
import T from "./T";

export default function ContactForm() {
  const [whatsapp, setWhatsapp] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    supabase
      .from("settings")
      .select("whatsapp_number")
      .eq("id", 1)
      .single()
      .then(({ data }) => setWhatsapp(data?.whatsapp_number ?? null));
  }, []);

  const digits = phone.replace(/\D/g, "");
  const valid =
    name.trim().length > 0 &&
    digits.length >= 10 &&
    message.trim().length > 0 &&
    !!whatsapp;

  function send() {
    if (!valid || !whatsapp) return;
    const text = `Enquiry from website\nName: ${name.trim()}\nPhone: ${phone.trim()}\n\n${message.trim()}`;
    window.open(
      `https://wa.me/${whatsapp}?text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener",
    );
  }

  const field =
    "mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-stone-900 outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20";

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium text-stone-700">
          <T en="Your name" mr="तुमचे नाव" />
          <input
            className={field}
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={80}
            autoComplete="name"
          />
        </label>
        <label className="block text-sm font-medium text-stone-700">
          <T en="Phone number" mr="फोन नंबर" />
          <input
            className={field}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            maxLength={20}
            inputMode="tel"
            autoComplete="tel"
          />
        </label>
      </div>
      <label className="block text-sm font-medium text-stone-700">
        <T en="Message" mr="संदेश" />
        <textarea
          className={field}
          rows={4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          maxLength={500}
        />
      </label>
      <button
        type="button"
        onClick={send}
        disabled={!valid}
        className="flex items-center justify-center gap-2 rounded-lg bg-[#25D366] px-6 py-3 text-sm font-semibold text-white hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <ChatIcon className="size-5" />
        <T en="Send on WhatsApp" mr="WhatsApp वर पाठवा" />
      </button>
      <p className="text-xs text-stone-500">
        <T
          en="This opens WhatsApp with your message ready. Press send there to reach us."
          mr="यामुळे तुमचा संदेश तयार असलेले WhatsApp उघडेल. आमच्यापर्यंत पोहोचण्यासाठी तिथे Send दाबा."
        />
      </p>
    </div>
  );
}
