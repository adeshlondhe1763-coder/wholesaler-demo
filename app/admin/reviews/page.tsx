"use client";

import { useEffect, useState } from "react";
import AdminGuard from "../../../components/AdminGuard";
import { supabase } from "../../../lib/supabase";

type Review = {
  id: number | string;
  author: string;
  rating: number;
  body: string;
  reviewer_type: string | null;
  is_published: boolean;
  created_at: string;
};

type ReviewFilter = "pending" | "private" | "published";

const filters: Array<{ id: ReviewFilter; label: string }> = [
  { id: "pending", label: "Pending" },
  { id: "private", label: "Private feedback" },
  { id: "published", label: "Published" },
];

export default function ReviewsPage() {
  return (
    <AdminGuard>
      <ReviewsManager />
    </AdminGuard>
  );
}

function ReviewsManager() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [filter, setFilter] = useState<ReviewFilter>("pending");
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [busyIds, setBusyIds] = useState<Array<Review["id"]>>([]);

  useEffect(() => {
    let active = true;

    async function loadReviews() {
      try {
        const { data, error } = await supabase
          .from("reviews")
          .select(
            "id, author, rating, body, reviewer_type, is_published, created_at",
          )
          .order("created_at", { ascending: false });

        if (!active) return;

        if (error) {
          setErrorMessage(error.message);
        } else {
          setReviews(data ?? []);
          setErrorMessage("");
        }
      } catch (error) {
        if (active) {
          setErrorMessage(
            error instanceof Error ? error.message : "Unable to load reviews.",
          );
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void loadReviews();

    return () => {
      active = false;
    };
  }, []);

  const visibleReviews = reviews.filter((review) => {
    if (filter === "pending") {
      return !review.is_published && review.rating >= 4;
    }
    if (filter === "private") return review.rating <= 3;
    return review.is_published;
  });

  async function setPublished(review: Review, isPublished: boolean) {
    setBusyIds((current) => [...current, review.id]);
    setErrorMessage("");

    try {
      const { error } = await supabase
        .from("reviews")
        .update({ is_published: isPublished })
        .eq("id", review.id);

      if (error) {
        setErrorMessage(error.message);
        return;
      }

      setReviews((current) =>
        current.map((item) =>
          item.id === review.id
            ? { ...item, is_published: isPublished }
            : item,
        ),
      );
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to update review.",
      );
    } finally {
      setBusyIds((current) => current.filter((id) => id !== review.id));
    }
  }

  async function deleteReview(review: Review) {
    if (!window.confirm("Delete this review? This cannot be undone.")) return;

    setBusyIds((current) => [...current, review.id]);
    setErrorMessage("");

    try {
      const { error } = await supabase
        .from("reviews")
        .delete()
        .eq("id", review.id);

      if (error) {
        setErrorMessage(error.message);
        return;
      }

      setReviews((current) =>
        current.filter((item) => item.id !== review.id),
      );
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to delete review.",
      );
    } finally {
      setBusyIds((current) => current.filter((id) => id !== review.id));
    }
  }

  return (
    <section>
      <h2 className="mb-4 text-xl font-semibold text-zinc-900">Reviews</h2>

      <div aria-label="Review filters" className="mb-4 flex gap-2" role="tablist">
        {filters.map((item) => (
          <button
            aria-selected={filter === item.id}
            className={`rounded-md px-4 py-2 text-sm font-medium ${
              filter === item.id
                ? "bg-zinc-900 text-white"
                : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
            }`}
            key={item.id}
            onClick={() => setFilter(item.id)}
            role="tab"
            type="button"
          >
            {item.label}
          </button>
        ))}
      </div>

      {errorMessage && (
        <p className="mb-4 text-sm text-rose-700" role="alert">
          {errorMessage}
        </p>
      )}

      <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white">
        <table className="min-w-full divide-y divide-zinc-200 text-left text-sm">
          <thead className="bg-zinc-50 text-xs font-medium uppercase tracking-wide text-zinc-600">
            <tr>
              <th className="px-4 py-3" scope="col">Rating</th>
              <th className="px-4 py-3" scope="col">Author</th>
              <th className="px-4 py-3" scope="col">Reviewer type</th>
              <th className="px-4 py-3" scope="col">Date</th>
              <th className="px-4 py-3" scope="col">Review</th>
              <th className="px-4 py-3" scope="col">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 text-zinc-800">
            {isLoading ? (
              <tr>
                <td className="px-4 py-8 text-center text-zinc-500" colSpan={6}>
                  Loading reviews...
                </td>
              </tr>
            ) : visibleReviews.length === 0 ? (
              <tr>
                <td className="px-4 py-8 text-center text-zinc-500" colSpan={6}>
                  No reviews found
                </td>
              </tr>
            ) : (
              visibleReviews.map((review) => (
                <tr key={review.id}>
                  <td className="whitespace-nowrap px-4 py-3">
                    <span
                      aria-label={`${review.rating} out of 5 stars`}
                      className="text-amber-500"
                      role="img"
                    >
                      {[1, 2, 3, 4, 5]
                        .map((star) => (star <= review.rating ? "★" : "☆"))
                        .join("")}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-medium">
                    {review.author}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    {review.reviewer_type ?? ""}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    {new Date(review.created_at).toLocaleDateString("en-IN")}
                  </td>
                  <td className="min-w-64 max-w-xl whitespace-pre-wrap px-4 py-3">
                    {review.body}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <div className="flex items-center gap-3">
                      {filter === "pending" && (
                        <button
                          className="font-medium text-zinc-700 hover:text-zinc-950 disabled:opacity-50"
                          disabled={busyIds.includes(review.id)}
                          onClick={() => void setPublished(review, true)}
                          type="button"
                        >
                          Approve
                        </button>
                      )}
                      {filter === "published" && (
                        <button
                          className="font-medium text-zinc-700 hover:text-zinc-950 disabled:opacity-50"
                          disabled={busyIds.includes(review.id)}
                          onClick={() => void setPublished(review, false)}
                          type="button"
                        >
                          Unpublish
                        </button>
                      )}
                      <button
                        className="font-medium text-rose-700 hover:text-rose-900 disabled:opacity-50"
                        disabled={busyIds.includes(review.id)}
                        onClick={() => void deleteReview(review)}
                        type="button"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
