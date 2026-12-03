"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { supabase } from "../lib/supabase";
import { ChatIcon } from "./Icons";

export default function WhatsAppFloat() {
  const pathname = usePathname();
  const [number, setNumber] = useState<string | null>(null);

  useEffect(() => {
    supabase
      .from("settings")
      .select("whatsapp_number")
      .eq("id", 1)
      .single()
      .then(({ data }) => setNumber(data?.whatsapp_number ?? null));
  }, []);

  if (!number || pathname.startsWith("/admin")) return null;

  const text = encodeURIComponent(
    "Hello, I have a question about your medicines.",
  );

  return (
    <a
      href={`https://wa.me/${number}?text=${text}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp"
      className="fixed bottom-4 right-4 z-50 flex items-center gap-2 rounded-full bg-[#25D366] px-4 py-3 text-sm font-semibold text-white shadow-lg hover:brightness-95"
    >
      <ChatIcon className="h-5 w-5" />
      <span className="hidden sm:inline">Chat with us</span>
    </a>
  );
}
