"use client";

import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { StarIcon } from "./Icons";

const types = ["Customer", "Medical retailer", "Doctor"];
const labels = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];

export default function ReviewForm({ onClose }: { onClose: () => void }) {
  const [name, setName] = useState("");
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [type, setType] = useState("Customer");
  const [body, setBody] = useState("");
  const [trap, setTrap] = useState("");
  const [state, setState] = useState<
    "idle" | "sending" | "done" | "error" | "wait"
  >("idle");
  const [sentRating, setSentRating] = useState(0);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  const valid =
    name.trim().length >= 2 && rating >= 1 && body.trim().length >= 10;

  async function submit() {
    if (!valid || state === "sending") return;
    if (trap) {
      // A bot filled the hidden field: pretend it worked, send nothing
      setSentRating(rating);
      setState("done");
      return;
    }
    try {
      const last = Number(localStorage.getItem("review-last") ?? 0);
      if (Date.now() - last < 15000) {
        setState("wait");
        return;
      }
    } catch {
      // Storage can be blocked, so the one-minute pause is skipped.
    }
    setState("sending");
    const { error } = await supabase.from("reviews").insert({
      author: name.trim(),
      rating,
      body: body.trim(),
      reviewer_type: type,
    });
    if (error) {
      setState("error");
      return;
    }
    try {
      localStorage.setItem("review-last", String(Date.now()));
    } catch {
      // Ignored.
    }
    setSentRating(rating);
    setState("done");
  }

  const field =
    "mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-stone-900 outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20";
  const shown = hover || rating;

  return (
    <div
      className="fixed inset-0 z-90 flex items-end justify-center bg-stone-900/60 p-4 backdrop-blur-sm sm:items-center"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Write a review"
        className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl sm:p-8"
      >
        {state === "done" ? (
          <div className="py-6 text-center">
            <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-brand-100 text-brand-700">
              <svg
                viewBox="0 0 24 24"
                className="size-8"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
            </div>
            <h2 className="mt-5 font-display text-2xl font-semibold text-stone-900">
              Thank you
            </h2>
            <p className="mt-2 text-sm text-stone-600">
              {sentRating >= 4
                ? "The shop will read your review and it will appear here once it is approved."
                : "We’re sorry we fell short. Your feedback has gone privately to the shop owner so they can put things right."}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-6 rounded-lg bg-brand-700 px-6 py-2.5 text-sm font-semibold text-white"
            >
              Close
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-semibold text-stone-900">
                  Share your experience
                </h2>
                <p className="mt-1 text-sm text-stone-600">
                  Reviews are checked by the shop before they appear.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="rounded-full p-1 text-stone-500 hover:bg-stone-100"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="size-6"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </div>

            <div className="mt-6">
              <p className="text-sm font-medium text-stone-700">Your rating</p>
              <div
                className="mt-2 flex items-center gap-1"
                onMouseLeave={() => setHover(0)}
              >
                {[1, 2, 3, 4, 5].map((i) => (
                  <button
                    key={i}
                    type="button"
                    aria-label={`${i} star${i > 1 ? "s" : ""}`}
                    aria-pressed={rating === i}
                    onMouseEnter={() => setHover(i)}
                    onClick={() => setRating(i)}
                    className={`transition-transform hover:scale-110 ${i <= shown ? "text-amber-500" : "text-stone-300"}`}
                  >
                    <StarIcon className="size-9" filled={i <= shown} />
                  </button>
                ))}
                <span className="ml-3 text-sm font-medium text-stone-600">
                  {labels[shown]}
                </span>
              </div>
            </div>

            <div className="mt-5 grid gap-4">
              <label className="block text-sm font-medium text-stone-700">
                Your name
                <input
                  className={field}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={60}
                  autoComplete="name"
                />
              </label>

              <div>
                <p className="text-sm font-medium text-stone-700">You are a</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {types.map((t) => (
                    <button
                      key={t}
                      type="button"
                      aria-pressed={type === t}
                      onClick={() => setType(t)}
                      className={`rounded-full border px-4 py-1.5 text-sm font-medium ${
                        type === t
                          ? "border-brand-700 bg-brand-100 text-brand-800"
                          : "border-stone-300 text-stone-600 hover:border-brand-600"
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <label className="block text-sm font-medium text-stone-700">
                Your review
                <textarea
                  className={field}
                  rows={4}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  maxLength={600}
                />
                <span className="mt-1 block text-right text-xs text-stone-500">
                  {body.length}/600
                </span>
              </label>

              <input
                type="text"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                value={trap}
                onChange={(e) => setTrap(e.target.value)}
                className="absolute left-[-9999px]"
              />
            </div>
            {state === "wait" && (
              <p
                className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800"
                role="alert"
              >
                Please wait a few seconds before sending another review.
              </p>
            )}
            {state === "error" && (
              <p
                className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700"
                role="alert"
              >
                We couldn’t send your review. Please wait a minute and try
                again.
              </p>
            )}

            <button
              type="button"
              onClick={submit}
              disabled={!valid || state === "sending"}
              className="mt-6 w-full rounded-lg bg-brand-700 px-6 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              {state === "sending" ? "Sending…" : "Submit review"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
