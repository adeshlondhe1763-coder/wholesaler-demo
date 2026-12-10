import Image from "next/image";
import T from "../components/T";

export default function Loading() {
  return (
    <>
      <div className="loading-bar" aria-hidden="true" />

      {/* Invisible spacer: keeps the page tall so the footer doesn't jump up while loading */}
      <main aria-busy="true" className="min-h-screen" />

      <div
        className="loading-overlay fixed inset-0 z-60 flex items-center justify-center bg-brand-900/20 backdrop-blur-sm"
        role="status"
        aria-live="polite"
      >
        <div className="relative flex size-16 items-center justify-center rounded-full bg-white shadow-lg">
          <div className="loading-ring absolute inset-0 rounded-full" />
          <Image
            src="/brand/logo-mark.png"
            alt=""
            width={40}
            height={40}
            priority
            unoptimized
            className="size-10 object-contain"
          />
        </div>
        <span className="sr-only">
          <T en="Loading…" mr="लोड होत आहे…" />
        </span>
      </div>
    </>
  );
}
