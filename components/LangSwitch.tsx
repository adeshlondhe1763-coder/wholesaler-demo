"use client";

import { setLang, useLang } from "./useLang";

export default function LangSwitch() {
  const lang = useLang();
  const base = "rounded-full px-3 py-1 text-xs font-semibold transition";
  const on = "bg-white text-brand-900";
  const off = "text-white/90 hover:bg-white/10";

  return (
    <div
      role="group"
      aria-label="Language / भाषा"
      className="inline-flex rounded-full bg-white/15 p-0.5 ring-1 ring-white/25"
    >
      <button
        type="button"
        onClick={() => setLang("en")}
        aria-pressed={lang === "en"}
        className={`${base} ${lang === "en" ? on : off}`}
      >
        English
      </button>
      <button
        type="button"
        lang="mr"
        onClick={() => setLang("mr")}
        aria-pressed={lang === "mr"}
        className={`${base} ${lang === "mr" ? on : off}`}
      >
        मराठी
      </button>
    </div>
  );
}
