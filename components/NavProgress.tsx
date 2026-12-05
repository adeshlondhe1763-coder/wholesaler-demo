"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

export default function NavProgress() {
  const pathname = usePathname();
  const [phase, setPhase] = useState<"idle" | "run" | "finish">("idle");
  const fallback = useRef<ReturnType<typeof setTimeout> | null>(null);
  const first = useRef(true);

  // The page changed: finish the bar
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (fallback.current) clearTimeout(fallback.current);
    queueMicrotask(() => setPhase("finish"));
  }, [pathname]);

  useEffect(() => {
    if (phase !== "finish") return;
    const t = setTimeout(() => setPhase("idle"), 450);
    return () => clearTimeout(t);
  }, [phase]);

  // A link was clicked: start the bar immediately
  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (
        e.defaultPrevented ||
        e.button !== 0 ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey
      )
        return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      // Same page (or only a #section): nothing to load
      if (
        url.pathname === window.location.pathname &&
        url.search === window.location.search
      )
        return;
      setPhase("run");
      if (fallback.current) clearTimeout(fallback.current);
      // Filter changes keep the same path, so finish the bar on a timer as well
      fallback.current = setTimeout(() => setPhase("finish"), 1800);
    }
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("click", onClick);
      if (fallback.current) clearTimeout(fallback.current);
    };
  }, []);

  if (phase === "idle") return null;
  return (
    <div
      aria-hidden="true"
      className={`nav-progress ${phase === "run" ? "nav-progress-run" : "nav-progress-finish"}`}
    />
  );
}
