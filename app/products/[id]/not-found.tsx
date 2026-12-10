import Link from "next/link";
import T from "../../../components/T";

export default function ProductNotFound() {
  return (
    <main className="mx-auto flex max-w-xl flex-col items-center px-4 py-20 text-center">
      <p className="font-display text-6xl font-semibold text-brand-700">404</p>
      <h1 className="mt-4 font-display text-2xl font-semibold text-stone-900 sm:text-3xl">
        <T en="Product not found" mr="औषध सापडले नाही" />
      </h1>
      <p className="mt-3 text-stone-600">
        <T
          en="This medicine may have been removed or the link may be incorrect. Browse our catalogue to find what you need."
          mr="हे औषध काढले गेले असावे किंवा लिंक चुकीची असू शकते. हवे असलेले औषध शोधण्यासाठी आमचा संग्रह पाहा."
        />
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link
          href="/products"
          className="rounded-full bg-brand-700 px-6 py-3 text-sm font-semibold text-white hover:bg-brand-800"
        >
          <T en="Back to products" mr="सर्व औषधांकडे परत" />
        </Link>
        <Link
          href="/"
          className="rounded-full border border-stone-300 bg-white px-6 py-3 text-sm font-semibold text-stone-800 hover:border-brand-600"
        >
          <T en="Go to the home page" mr="मुख्यपृष्ठावर जा" />
        </Link>
      </div>
    </main>
  );
}
