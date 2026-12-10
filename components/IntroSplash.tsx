"use client";

import Image from "next/image";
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
        <div className="intro-card rounded-2xl bg-white px-6 py-4 shadow-xl">
          <Image
            src="/brand/logo-full.png"
            alt={shop.name}
            width={200}
            height={141}
            priority
            unoptimized
            className="h-auto w-40 object-contain sm:w-48"
          />
        </div>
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
