"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";
import { shop } from "../../lib/shop";

type Review = {
  id: number;
  author: string;
  rating: number;
  body: string;
  source: string | null;
};

export default function ReviewsPage() {
  const [reviews, setReviews] = useState<Review[] | null>(null);

  useEffect(() => {
    supabase
      .from("reviews")
      .select("id, author, rating, body, source")
      .order("created_at", { ascending: false })
      .then(({ data }) => setReviews((data as Review[]) ?? []));
  }, []);

  return (
    <div className="bg-stone-50 text-stone-900">
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <h1 className="text-3xl font-semibold">Customer reviews</h1>
        {reviews === null && <p className="mt-6 text-stone-600">Loading…</p>}
        {reviews !== null && reviews.length === 0 && (
          <p className="mt-6 text-stone-600">
            Customer reviews will appear here soon.
          </p>
        )}
        <div className="mt-6 space-y-4">
          {reviews?.map((r) => (
            <div
              key={r.id}
              className="rounded-xl border border-stone-200 bg-white p-5"
            >
              <p
                className="text-amber-500"
                aria-label={`${r.rating} out of 5 stars`}
              >
                {"★".repeat(r.rating)}
                <span className="text-stone-300">
                  {"★".repeat(5 - r.rating)}
                </span>
              </p>
              <p className="mt-2 text-stone-800">{r.body}</p>
              <p className="mt-3 text-sm text-stone-500">
                {r.author}
                {r.source ? `, ${r.source}` : ""}
              </p>
            </div>
          ))}
        </div>
        {shop.googleReviewsUrl && (
          <a
            href={shop.googleReviewsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-8 inline-block rounded-full bg-emerald-700 px-6 py-3 text-sm font-semibold text-white hover:bg-emerald-800"
          >
            Leave a review on Google
          </a>
        )}
      </div>
    </div>
  );
}
