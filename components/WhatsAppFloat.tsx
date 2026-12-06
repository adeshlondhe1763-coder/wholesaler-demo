"use client";

import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { ChatIcon } from "./Icons";
import T from "./T";
import { pick, useLang } from "./useLang";

export default function WhatsAppFloat() {
  const lang = useLang();
  const [number, setNumber] = useState<string | null>(null);

  useEffect(() => {
    supabase
      .from("settings")
      .select("whatsapp_number")
      .eq("id", 1)
      .single()
      .then(({ data }) => setNumber(data?.whatsapp_number ?? null));
  }, []);

  if (!number) return null;

  const text = encodeURIComponent(
    pick(
      lang,
      "Hello, I have a question about your medicines.",
      "नमस्कार, मला तुमच्या औषधांविषयी विचारायचे आहे.",
    ),
  );

  return (
    <a
      href={`https://wa.me/${number}?text=${text}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={pick(lang, "Chat with us on WhatsApp", "WhatsApp वर चॅट करा")}
      className="fixed bottom-4 right-4 z-50 flex items-center gap-2 rounded-full bg-[#25D366] px-4 py-3 text-sm font-semibold text-white shadow-lg hover:brightness-95"
    >
      <ChatIcon className="size-5" />
      <span className="hidden sm:inline">
        <T en="Chat with us" mr="चॅट करा" />
      </span>
    </a>
  );
}
