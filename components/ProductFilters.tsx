"use client";

import SearchAutocomplete from "./SearchAutocomplete";
import T from "./T";
import { pick, useLang } from "./useLang";

export default function ProductFilters({
  q,
  brand,
  category,
  view,
  brands,
}: {
  q: string;
  brand: string;
  category: string;
  view: string;
  brands: string[];
}) {
  const lang = useLang();
  const field =
    "w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-900 outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20";

  return (
    <form
      className="mt-4 grid gap-3 rounded-2xl border border-stone-200 bg-white p-4 sm:grid-cols-[1fr_14rem_auto]"
      action="/products"
      method="get"
    >
      {category && <input type="hidden" name="category" value={category} />}
      {view && <input type="hidden" name="view" value={view} />}
      <SearchAutocomplete
        variant="filter"
        defaultValue={q}
        brand={brand}
        category={category}
        placeholder={pick(
          lang,
          "Search by medicine, brand or category",
          "औषध, कंपनी किंवा प्रकारानुसार शोधा",
        )}
      />
      <select className={field} name="brand" defaultValue={brand}>
        <option value="">{pick(lang, "All brands", "सर्व कंपन्या")}</option>
        {brands.map((b) => (
          <option key={b} value={b}>
            {b}
          </option>
        ))}
      </select>
      <button
        className="rounded-lg bg-brand-700 px-6 py-2.5 text-sm font-semibold text-white"
        type="submit"
      >
        <T en="Search" mr="शोधा" />
      </button>
    </form>
  );
}
