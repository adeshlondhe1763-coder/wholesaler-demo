"use client";

import { useSyncExternalStore } from "react";

export type Lang = "en" | "mr";

function subscribe(onChange: () => void) {
  window.addEventListener("langchange", onChange);
  return () => window.removeEventListener("langchange", onChange);
}

const read = (): Lang =>
  document.documentElement.getAttribute("data-lang") === "mr" ? "mr" : "en";

// For text inside attributes (placeholders, labels), where <T> cannot be used
export function useLang(): Lang {
  return useSyncExternalStore(subscribe, read, () => "en");
}

export function setLang(next: Lang) {
  document.documentElement.setAttribute("data-lang", next);
  document.documentElement.lang = next;
  try {
    localStorage.setItem("lang", next);
  } catch {
    // The choice just won't be remembered if storage is blocked.
  }
  window.dispatchEvent(new Event("langchange"));
}

export const pick = (lang: Lang, en: string, mr: string) =>
  lang === "mr" ? mr : en;
