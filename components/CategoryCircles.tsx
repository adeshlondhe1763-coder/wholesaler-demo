import Link from "next/link";
import CategoryLabel from "./CategoryLabel";
import ProductThumb from "./ProductThumb";
import SectionHeading from "./SectionHeading";
import T from "./T";

export type CategoryThumbInfo = {
  image_url: string;
  name: string;
  brand: string;
};

const ringColors: Record<string, string> = {
  Dilutions: "border-blue-500/80 group-hover:border-blue-600",
  "Mother Tinctures": "border-amber-500/85 group-hover:border-amber-600",
  "Biochemic Tablets": "border-sky-500/80 group-hover:border-sky-600",
  Tablets: "border-indigo-500/80 group-hover:border-indigo-600",
  "Ointments & Oils": "border-rose-500/80 group-hover:border-rose-600",
  "Tonics & Syrups": "border-violet-500/80 group-hover:border-violet-600",
  Drops: "border-cyan-500/85 group-hover:border-cyan-600",
  "Personal Care": "border-teal-500/85 group-hover:border-teal-600",
};

const allHrefFallback = "/products";

export default function CategoryCircles({
  categories,
  thumbs = {},
  activeCategory = "",
  showAllCircle = false,
  allHref = "/products",
  categoryHrefs,
  showHeading = true,
  viewAllHref,
}: {
  categories: string[];
  thumbs?: Record<string, CategoryThumbInfo>;
  activeCategory?: string;
  showAllCircle?: boolean;
  allHref?: string;
  categoryHrefs?: Record<string, string>;
  showHeading?: boolean;
  viewAllHref?: string;
}) {
  if (categories.length === 0) return null;

  const hrefFor = (cat: string) =>
    !cat
      ? allHref || allHrefFallback
      : categoryHrefs?.[cat] ?? `/products?category=${encodeURIComponent(cat)}`;

  return (
    <section
      aria-label="Shop by categories"
      className="flex flex-col gap-5"
    >
      {showHeading && (
        <SectionHeading
          eyebrow={<T en="Explore by form" mr="प्रकारानुसार पहा" />}
          title={<T en="Shop by categories" mr="वर्गवारीनुसार खरेदी करा" />}
          subtitle={
            <T
              en="Pick a preparation type to browse medicines and packs."
              mr="औषधे आणि पॅक पाहण्यासाठी प्रकार निवडा."
            />
          }
          href={viewAllHref}
          linkLabel={
            viewAllHref ? <T en="All medicines" mr="सर्व औषधे" /> : undefined
          }
        />
      )}

      <div
        className={`no-scrollbar -mx-1 flex items-start gap-4 overflow-x-auto px-1 pb-2 pt-1 sm:gap-5 lg:grid lg:gap-4 lg:overflow-visible ${
          showAllCircle ? "lg:grid-cols-9" : "lg:grid-cols-8"
        }`}
      >
        {showAllCircle && (
          <Link
            href={hrefFor("")}
            className="group flex w-26 shrink-0 flex-col items-center gap-2.5 text-center sm:w-28 lg:w-auto"
          >
            <span
              className={`relative flex size-24 items-center justify-center overflow-hidden rounded-full border-[3px] bg-white p-2 shadow-xs transition duration-200 group-hover:scale-105 group-hover:shadow-md sm:size-28 ${
                !activeCategory
                  ? "border-brand-700 ring-4 ring-brand-600/20"
                  : "border-brand-300 group-hover:border-brand-600"
              }`}
            >
              <span className="flex size-full flex-col items-center justify-center rounded-full bg-linear-to-br from-emerald-50 via-teal-50 to-emerald-100/80 text-brand-800">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  className="size-8"
                  aria-hidden="true"
                >
                  <path d="M9 3h6M10 3v5l-4.5 9a2 2 0 001.8 2.9h9.4a2 2 0 001.8-2.9L14 8V3" />
                  <path d="M7.5 14h9" />
                </svg>
                <span className="mt-1 text-[10px] font-bold uppercase tracking-wider text-brand-700">
                  <T en="All" mr="सर्व" />
                </span>
              </span>
            </span>
            <span
              className={`text-xs font-semibold leading-snug sm:text-sm ${
                !activeCategory ? "text-brand-800" : "text-stone-800"
              }`}
            >
              <T en="All medicines" mr="सर्व औषधे" />
            </span>
          </Link>
        )}

        {categories.map((cat) => {
          const isActive = activeCategory === cat;
          const thumb = thumbs[cat];
          const borderClass =
            ringColors[cat] ?? "border-brand-500/80 group-hover:border-brand-600";

          return (
            <Link
              key={cat}
              href={hrefFor(cat)}
              className="group flex w-26 shrink-0 flex-col items-center gap-2.5 text-center sm:w-28 lg:w-auto"
            >
              <span
                className={`relative flex size-24 items-center justify-center overflow-hidden rounded-full border-[3px] bg-white p-1.5 shadow-xs transition duration-200 group-hover:scale-105 group-hover:shadow-md sm:size-28 ${borderClass} ${
                  isActive ? "ring-4 ring-brand-600/25 shadow-md" : ""
                }`}
              >
                <ProductThumb
                  category={cat}
                  imageUrl={thumb?.image_url ?? null}
                  name={thumb?.name ?? cat}
                  brand={thumb?.brand ?? "Suman Homoeo Pharmacy"}
                  potency={null}
                  size={220}
                  backdrop={false}
                  className="size-full overflow-hidden rounded-full bg-white"
                  imgPadding={cat === "Drops" ? "p-0" : "p-1.5"}
                />
              </span>
              <span
                className={`line-clamp-2 text-xs font-semibold leading-snug transition group-hover:text-brand-800 sm:text-sm ${
                  isActive ? "text-brand-800" : "text-stone-800"
                }`}
              >
                <CategoryLabel name={cat} />
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
