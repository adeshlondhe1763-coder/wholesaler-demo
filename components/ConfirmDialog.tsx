"use client";

import { useEffect, useId, type ReactNode } from "react";
import T from "./T";

type Props = {
  open: boolean;
  title: ReactNode;
  message: ReactNode;
  confirmLabel?: ReactNode;
  cancelLabel?: ReactNode;
  tone?: "primary" | "danger";
  confirmStyle?: "primary" | "secondary";
  cancelStyle?: "primary" | "secondary";
  onConfirm: () => void;
  onCancel: () => void;
};

/** Bilingual modal confirmation dialog matching the storefront styling. */
export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel,
  tone = "primary",
  confirmStyle = "primary",
  cancelStyle = "secondary",
  onConfirm,
  onCancel,
}: Props) {
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onCancel]);

  if (!open) return null;

  const primaryButton =
    "rounded-lg bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800";
  const secondaryButton =
    "rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50";

  return (
    <div
      className="fixed inset-0 z-90 flex items-center justify-center bg-stone-900/50 p-4 backdrop-blur-[1px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-6 shadow-2xl"
      >
        <div className="flex items-start gap-3.5">
          <div
            aria-hidden="true"
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
              tone === "danger"
                ? "bg-rose-50 text-rose-600"
                : "bg-brand-50 text-brand-700"
            }`}
          >
            {tone === "danger" ? (
              <svg
                className="size-5"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <path d="M3 6h18" />
                <path d="M8 6V4h8v2" />
                <path d="M6 6l1 14h10l1-14" />
              </svg>
            ) : (
              <svg
                className="size-5"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <circle cx="12" cy="12" r="9" />
                <path d="M12 8v5" />
                <circle cx="12" cy="16" r="0.5" fill="currentColor" />
              </svg>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h2
              id={titleId}
              className="text-lg font-semibold leading-snug text-stone-900"
            >
              {title}
            </h2>
            <div id={descId} className="mt-1.5 text-sm leading-relaxed text-stone-600">
              {message}
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            className={cancelStyle === "primary" ? primaryButton : secondaryButton}
          >
            {cancelLabel ?? <T en="Cancel" mr="रद्द करा" />}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={
              tone === "danger"
                ? "rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
                : confirmStyle === "secondary"
                  ? secondaryButton
                  : primaryButton
            }
          >
            {confirmLabel ?? <T en="Confirm" mr="निश्चित करा" />}
          </button>
        </div>
      </div>
    </div>
  );
}
