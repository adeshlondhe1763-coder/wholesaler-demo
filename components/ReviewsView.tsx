"use client";

import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { shop } from "../lib/shop";
import ReviewForm from "./ReviewForm";
import { StarIcon } from "./Icons";
import T from "./T";

type Review = {
  id: number;
  author: string;
  rating: number;
  body: string;
  reviewer_type: string | null;
  created_at: string;
};

const avatars = [
  "from-emerald-600 to-teal-700",
  "from-sky-600 to-indigo-700",
  "from-amber-500 to-orange-600",
  "from-rose-500 to-pink-700",
  "from-violet-600 to-purple-700",
];

const badges: Record<string, string> = {
  Doctor: "bg-emerald-100 text-emerald-800",
  "Medical retailer": "bg-sky-100 text-sky-800",
  Customer: "bg-amber-100 text-amber-800",
};

const typeMr: Record<string, string> = {
  Doctor: "डॉक्टर",
  "Medical retailer": "मेडिकल दुकानदार",
  Customer: "ग्राहक",
};

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

function Stars({ n }: { n: number }) {
  return (
    <div
      className="flex gap-0.5 text-amber-500"
      role="img"
      aria-label={`${n} / 5`}
    >
      {[1, 2, 3, 4, 5].map((i) => (
        <StarIcon
          key={i}
          className={`size-5 ${i <= n ? "" : "text-stone-300"}`}
          filled
        />
      ))}
    </div>
  );
}

function ReviewCard({ r, featured }: { r: Review; featured: boolean }) {
  const grad = avatars[hash(r.author) % avatars.length];
  const when = new Date(r.created_at);
  const dateEn = when.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });
  const dateMr = when.toLocaleDateString("mr-IN", {
    month: "long",
    year: "numeric",
  });

  return (
    <figure className="relative mb-5 break-inside-avoid overflow-hidden rounded-2xl border border-stone-200 bg-white p-6">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-1 -top-6 select-none font-display text-[8rem] leading-none text-brand-100"
      >
        “
      </span>
      <Stars n={r.rating} />
      <blockquote
        className={`relative mt-3 font-display leading-snug text-stone-800 ${featured ? "text-xl sm:text-2xl" : "text-lg"}`}
      >
        {r.body}
      </blockquote>
      <figcaption className="mt-5 flex items-center gap-3">
        <span
          className={`flex size-11 shrink-0 items-center justify-center rounded-full bg-linear-to-br ${grad} text-sm font-semibold text-white`}
        >
          {initials(r.author)}
        </span>
        <span>
          <span className="block text-sm font-semibold text-stone-900">
            {r.author}
          </span>
          <span className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-stone-500">
            {r.reviewer_type && (
              <span
                className={`rounded-full px-2 py-0.5 font-medium ${badges[r.reviewer_type] ?? "bg-stone-100 text-stone-700"}`}
              >
                <T
                  en={r.reviewer_type}
                  mr={typeMr[r.reviewer_type] ?? r.reviewer_type}
                />
              </span>
            )}
            <span>
              <T en={dateEn} mr={dateMr} />
            </span>
          </span>
        </span>
      </figcaption>
    </figure>
  );
}

export default function ReviewsView() {
  const [reviews, setReviews] = useState<Review[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    supabase
      .from("reviews")
      .select("id, author, rating, body, reviewer_type, created_at")
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (error) setFailed(true);
        setReviews((data as Review[]) ?? []);
      });
  }, []);

  const count = reviews?.length ?? 0;

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-stone-600">
          {count > 0 ? (
            <T
              en={`${count} featured ${count === 1 ? "review" : "reviews"}`}
              mr={`${count} निवडक अभिप्राय`}
            />
          ) : (
            <T en="Featured reviews" mr="निवडक अभिप्राय" />
          )}
        </p>
        <div className="flex flex-wrap gap-3">
          {shop.googleReviewsUrl && (
            <a
              href={shop.googleReviewsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full border border-stone-300 bg-white px-5 py-2.5 text-sm font-semibold text-stone-800 hover:border-brand-600"
            >
              <T en="Review us on Google" mr="Google वर अभिप्राय द्या" />
            </a>
          )}
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="rounded-full bg-brand-700 px-6 py-2.5 text-sm font-semibold text-white"
          >
            <T en="Write a review" mr="अभिप्राय लिहा" />
          </button>
        </div>
      </div>

      {reviews === null && (
        <div className="mt-6 columns-1 gap-5 md:columns-2 lg:columns-3">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="mb-5 h-44 animate-pulse break-inside-avoid rounded-2xl bg-stone-200"
            />
          ))}
        </div>
      )}

      {failed && (
        <p className="mt-6 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <T
            en="Reviews couldn’t be loaded right now. Please try again shortly."
            mr="अभिप्राय आत्ता लोड होऊ शकले नाहीत. कृपया थोड्या वेळाने पुन्हा प्रयत्न करा."
          />
        </p>
      )}

      {reviews !== null && reviews.length === 0 && !failed && (
        <div className="mt-6 rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-14 text-center">
          <p className="font-display text-2xl font-semibold text-stone-900">
            <T
              en="Be the first to share your experience"
              mr="तुमचा अनुभव सांगणारे पहिले व्हा"
            />
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm text-stone-600">
            <T
              en="Shopped with us or visited the clinic? A few honest words help other customers."
              mr="आमच्याकडून खरेदी केली किंवा क्लिनिकला भेट दिली? काही प्रामाणिक शब्द इतर ग्राहकांना मदत करतात."
            />
          </p>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="mt-6 rounded-full bg-brand-700 px-6 py-2.5 text-sm font-semibold text-white"
          >
            <T en="Write a review" mr="अभिप्राय लिहा" />
          </button>
        </div>
      )}

      {reviews !== null && reviews.length > 0 && (
        <div className="mt-6 columns-1 gap-5 md:columns-2 lg:columns-3">
          {reviews.map((r, i) => (
            <ReviewCard key={r.id} r={r} featured={i === 0} />
          ))}
        </div>
      )}

      <aside className="mt-8 rounded-2xl border border-stone-200 bg-white p-5 text-sm text-stone-600">
        <p className="font-semibold text-stone-900">
          <T en="How we handle reviews" mr="आम्ही अभिप्राय कसे हाताळतो" />
        </p>
        <p className="mt-1">
          <T
            en="Every review is read by the shop before it is published, and we check that it comes from someone we know. We feature reviews rated 4 stars and above. Lower-rated feedback is kept privately so we can follow up with the customer. We never write or pay for reviews."
            mr="प्रत्येक अभिप्राय प्रसिद्ध करण्यापूर्वी दुकानाकडून वाचला जातो, आणि तो आमच्या ओळखीच्या व्यक्तीकडून आला आहे का हे आम्ही तपासतो. आम्ही 4 स्टार आणि त्यावरील अभिप्राय दाखवतो. कमी रेटिंगचे अभिप्राय खाजगी ठेवले जातात, जेणेकरून आम्ही त्या ग्राहकाशी संपर्क साधू शकू. आम्ही अभिप्राय कधीही स्वतः लिहीत नाही किंवा पैसे देऊन घेत नाही."
          />
        </p>
      </aside>

      {open && <ReviewForm onClose={() => setOpen(false)} />}
    </section>
  );
}
