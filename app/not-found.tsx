import Link from "next/link";
import T from "../components/T";

export default function NotFound() {
  return (
    <main className="mx-auto flex max-w-xl flex-col items-center px-4 py-20 text-center">
      <p className="font-display text-7xl font-semibold text-brand-700">404</p>
      <h1 className="mt-4 text-2xl font-semibold text-stone-900">
        <T en="This page could not be found" mr="हे पान सापडले नाही" />
      </h1>
      <p className="mt-3 text-stone-600">
        <T
          en="The link may be old or mistyped. You can go back to the home page or browse our medicines."
          mr="लिंक जुनी किंवा चुकीची असू शकते. तुम्ही मुख्यपृष्ठावर जाऊ शकता किंवा आमची औषधे पाहू शकता."
        />
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="rounded-full bg-brand-700 px-6 py-3 text-sm font-semibold text-white hover:bg-brand-800"
        >
          <T en="Go to the home page" mr="मुख्यपृष्ठावर जा" />
        </Link>
        <Link
          href="/products"
          className="rounded-full border border-stone-300 bg-white px-6 py-3 text-sm font-semibold text-stone-800 hover:border-brand-600"
        >
          <T en="Browse medicines" mr="औषधे पाहा" />
        </Link>
      </div>
    </main>
  );
}
