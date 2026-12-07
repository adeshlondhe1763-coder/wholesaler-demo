import { LeafIcon } from "../components/Icons";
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
        <div className="relative flex size-16 items-center justify-center rounded-full bg-white/85 shadow-lg">
          <div className="loading-ring absolute inset-0 rounded-full" />
          <LeafIcon className="size-6 text-brand-700" />
        </div>
        <span className="sr-only">
          <T en="Loading…" mr="लोड होत आहे…" />
        </span>
      </div>
    </>
  );
}
