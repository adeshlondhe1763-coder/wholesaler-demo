"use client";

import { useEffect, useState } from "react";

function Box({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex min-w-12 flex-col items-center rounded-lg bg-coral-600 px-2 py-1.5 text-white shadow-sm">
      <span className="font-display text-lg font-semibold leading-none tabular-nums">
        {String(value).padStart(2, "0")}
      </span>
      <span className="mt-0.5 text-[9px] font-semibold uppercase tracking-wider text-white/80">
        {label}
      </span>
    </div>
  );
}

export default function Countdown({ endsAt }: { endsAt: string }) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    queueMicrotask(() => setNow(Date.now()));
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  if (now === null) return <div className="h-12 w-60" aria-hidden="true" />;

  const total = Math.max(
    0,
    Math.floor((new Date(endsAt).getTime() - now) / 1000),
  );
  if (total === 0)
    return (
      <p className="text-sm font-semibold text-coral-600">
        This offer has ended
      </p>
    );

  return (
    <div
      className="flex items-center gap-2"
      role="timer"
      aria-label="Time left on the offer"
    >
      <span className="mr-1 text-xs font-semibold uppercase tracking-wider text-coral-700">
        Ends in
      </span>
      <Box value={Math.floor(total / 86400)} label="Days" />
      <Box value={Math.floor((total % 86400) / 3600)} label="Hrs" />
      <Box value={Math.floor((total % 3600) / 60)} label="Min" />
      <Box value={total % 60} label="Sec" />
    </div>
  );
}
