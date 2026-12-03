"use client";

import { startTransition } from "react";
import { useRouter } from "next/navigation";

export default function ErrorPage({
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  const router = useRouter();

  function retry() {
    startTransition(() => {
      router.refresh();
      reset();
    });
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <h1 className="text-2xl font-semibold text-stone-900">
        We couldn’t load this page
      </h1>
      <p className="mt-3 text-stone-600">
        This is usually a weak internet connection. Please check your connection
        and try again.
      </p>
      <button
        type="button"
        onClick={retry}
        className="mt-6 rounded-full bg-emerald-700 px-6 py-3 text-sm font-semibold text-white hover:bg-emerald-800"
      >
        Try again
      </button>
    </div>
  );
}
