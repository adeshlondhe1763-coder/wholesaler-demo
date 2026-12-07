"use client";

import { startTransition } from "react";
import { useRouter } from "next/navigation";
import T from "../components/T";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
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
        <T en="We couldn’t load this page" mr="हे पान लोड होऊ शकले नाही" />
      </h1>
      <p className="mt-3 text-stone-600">
        <T
          en="This is usually a weak internet connection. Please check your connection and try again."
          mr="हे सहसा कमकुवत इंटरनेटमुळे होते. कृपया तुमचे इंटरनेट तपासा आणि पुन्हा प्रयत्न करा."
        />
      </p>
      <button
        type="button"
        onClick={retry}
        className="mt-6 rounded-full bg-emerald-700 px-6 py-3 text-sm font-semibold text-white hover:bg-emerald-800"
      >
        <T en="Try again" mr="पुन्हा प्रयत्न करा" />
      </button>
    </div>
  );
}