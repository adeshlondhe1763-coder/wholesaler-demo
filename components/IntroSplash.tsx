"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { shop } from "../lib/shop";
import { shopMr } from "../lib/shopMr";
import T from "./T";

function markSeen() {
  try {
    sessionStorage.setItem("intro-seen", "1");
  } catch {
    // If storage is blocked, the reveal simply plays again next time.
  }
}

export default function IntroSplash() {
  const pathname = usePathname();
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      markSeen();
      setGone(true);
    }, 3000);
    return () => clearTimeout(t);
  }, []);

  if (gone || pathname.startsWith("/admin")) return null;

  const subEn =
    shop.name.replace(shop.shortName, "").trim() || "Homeopathic care";
  const subMr =
    shopMr.name.replace(shopMr.shortName, "").trim() || "होमिओपॅथिक सेवा";

  return (
    <div className="intro" role="dialog" aria-label="Welcome">
      <div className="intro-panel intro-panel-top" />
      <div className="intro-panel intro-panel-bottom" />
      <div className="intro-content">
        <svg
          viewBox="0 0 24 24"
          className="intro-mark size-24"
          aria-hidden="true"
        >
          <circle pathLength={1} cx="12" cy="12" r="11.2" />
          <path pathLength={1} d="M5 19c0-8 5-14 15-14 0 10-6 15-14 15" />
          <path pathLength={1} d="M5 19c3-5 6-8 10-10" />
        </svg>
        <p className="intro-word">
          <T en={shop.shortName} mr={shopMr.shortName} />
        </p>
        <span className="intro-line" />
        <p className="intro-sub">
          <T en={subEn} mr={subMr} />
        </p>
        <button
          type="button"
          className="intro-skip"
          onClick={() => {
            markSeen();
            setGone(true);
          }}
        >
          <T en="Skip" mr="वगळा" />
        </button>
      </div>
    </div>
  );
}
