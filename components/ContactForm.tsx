"use client";

import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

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
    "mt-1 w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-stone-900";

  return (
    <div className="space-y-4">
      <label className="block text-sm font-medium text-stone-700">
        Your name
        <input
          className={field}
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={80}
        />
      </label>
      <label className="block text-sm font-medium text-stone-700">
        Phone number
        <input
          className={field}
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          maxLength={20}
          inputMode="tel"
        />
      </label>
      <label className="block text-sm font-medium text-stone-700">
        Message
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
        className="rounded-full bg-emerald-700 px-6 py-3 text-sm font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
      >
        Send on WhatsApp
      </button>
      <p className="text-xs text-stone-500">
        This opens WhatsApp with your message ready. Press send there to reach
        us.
      </p>
    </div>
  );
}
