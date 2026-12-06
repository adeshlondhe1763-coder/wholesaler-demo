"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase";
import Confirm from "../../../components/admin/Confirm";
import {
  Alert,
  Badge,
  Card,
  Empty,
  PageHeader,
  btn,
} from "../../../components/admin/ui";

type Review = {
  id: number;
  author: string;
  rating: number;
  body: string;
  reviewer_type: string | null;
  is_published: boolean;
  created_at: string;
};
type Tab = "pending" | "published" | "feedback";

export default function ReviewsAdmin() {
  const [reviews, setReviews] = useState<Review[] | null>(null);
  const [tab, setTab] = useState<Tab>("pending");
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Review | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data, error: err } = await supabase
      .from("reviews")
      .select(
        "id, author, rating, body, reviewer_type, is_published, created_at",
      )
      .order("created_at", { ascending: false })
      .limit(300);
    if (err) setError(err.message);
    else setReviews((data ?? []) as Review[]);
  }, []);

  useEffect(() => {
    queueMicrotask(load);
  }, [load]);

  const pending = (reviews ?? []).filter(
    (r) => !r.is_published && r.rating >= 4,
  );
  const published = (reviews ?? []).filter((r) => r.is_published);
  const feedback = (reviews ?? []).filter(
    (r) => !r.is_published && r.rating <= 3,
  );
  const list =
    tab === "pending" ? pending : tab === "published" ? published : feedback;

  async function setPublished(r: Review, value: boolean) {
    setError(null);
    const { error: err } = await supabase
      .from("reviews")
      .update({ is_published: value })
      .eq("id", r.id);
    if (err) setError(err.message);
    else
      setReviews((rs) =>
        (rs ?? []).map((x) =>
          x.id === r.id ? { ...x, is_published: value } : x,
        ),
      );
  }

  async function remove() {
    if (!deleteTarget) return;
    setBusy(true);
    const { error: err } = await supabase
      .from("reviews")
      .delete()
      .eq("id", deleteTarget.id);
    setBusy(false);
    if (err) setError(err.message);
    else setReviews((rs) => (rs ?? []).filter((x) => x.id !== deleteTarget.id));
    setDeleteTarget(null);
  }

  const tabs: [Tab, string, number][] = [
    ["pending", "To approve", pending.length],
    ["published", "Published", published.length],
    ["feedback", "Private feedback", feedback.length],
  ];

  const hints: Record<Tab, string> = {
    pending:
      "Read each review and approve only people you recognise as real customers.",
    published: "These reviews are visible on the website.",
    feedback:
      "Reviews rated 3 stars or lower are never shown publicly. Use them to follow up with customers.",
  };

  return (
    <>
      <PageHeader
        title="Reviews"
        subtitle="Moderate what customers say about the shop"
      />
      {error && (
        <div className="mb-4">
          <Alert tone="error">{error}</Alert>
        </div>
      )}

      <div className="mb-4 flex flex-wrap gap-2">
        {tabs.map(([v, l, n]) => (
          <button
            key={v}
            type="button"
            onClick={() => setTab(v)}
            aria-pressed={tab === v}
            className={`flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm font-medium ${
              tab === v
                ? "border-brand-800 bg-brand-800 text-white"
                : "border-stone-300 bg-white text-stone-700 hover:border-brand-600"
            }`}
          >
            {l}
            <span
              className={`rounded-full px-1.5 text-xs ${tab === v ? "bg-white/20" : "bg-stone-100"}`}
            >
              {n}
            </span>
          </button>
        ))}
      </div>
      <p className="mb-4 text-sm text-stone-500">{hints[tab]}</p>

      <Card flush>
        {reviews === null ? (
          <div className="h-40 animate-pulse bg-stone-100" />
        ) : list.length === 0 ? (
          <Empty
            title="Nothing here"
            text="Reviews will appear in this list as customers send them."
          />
        ) : (
          <ul className="divide-y divide-stone-100">
            {list.map((r) => (
              <li
                key={r.id}
                className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="text-sm font-semibold text-amber-600"
                      aria-label={`${r.rating} out of 5 stars`}
                    >
                      {"★".repeat(r.rating)}
                      <span className="text-stone-300">
                        {"★".repeat(5 - r.rating)}
                      </span>
                    </span>
                    <span className="text-sm font-semibold text-stone-900">
                      {r.author}
                    </span>
                    {r.reviewer_type && (
                      <Badge tone="blue">{r.reviewer_type}</Badge>
                    )}
                    <span className="text-xs text-stone-500">
                      {new Date(r.created_at).toLocaleDateString("en-IN", {
                        dateStyle: "medium",
                      })}
                    </span>
                  </div>
                  <p className="mt-2 whitespace-pre-line text-sm text-stone-700">
                    {r.body}
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  {tab === "pending" && (
                    <button
                      type="button"
                      className={btn.primary}
                      onClick={() => setPublished(r, true)}
                    >
                      Approve
                    </button>
                  )}
                  {tab === "published" && (
                    <button
                      type="button"
                      className={btn.secondary}
                      onClick={() => setPublished(r, false)}
                    >
                      Unpublish
                    </button>
                  )}
                  <button
                    type="button"
                    className={btn.dangerOutline}
                    onClick={() => setDeleteTarget(r)}
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Confirm
        open={deleteTarget !== null}
        title="Delete this review?"
        message={
          <>
            This permanently removes the review from {deleteTarget?.author}. It
            cannot be undone.
          </>
        }
        confirmLabel="Delete review"
        tone="danger"
        busy={busy}
        onConfirm={remove}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  );
}
