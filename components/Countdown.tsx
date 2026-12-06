"use client";

import { useEffect, useState } from "react";
import T from "./T";

function Box({ value, en, mr }: { value: number; en: string; mr: string }) {
  return (
    <div className="flex min-w-12 flex-col items-center rounded-lg bg-rose-600 px-2 py-1.5 text-white shadow-sm">
      <span className="font-display text-lg font-semibold leading-none tabular-nums">
        {String(value).padStart(2, "0")}
      </span>
      <span className="mt-0.5 text-[9px] font-semibold uppercase tracking-wider text-white/80">
        <T en={en} mr={mr} />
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
  if (total === 0) {
    return (
      <p className="text-sm font-semibold text-rose-600">
        <T en="This offer has ended" mr="ही ऑफर संपली आहे" />
      </p>
    );
  }

  return (
    <div
      className="flex items-center gap-2"
      role="timer"
      aria-label="Time left on the offer"
    >
      <span className="mr-1 text-xs font-semibold uppercase tracking-wider text-rose-700">
        <T en="Ends in" mr="संपायला" />
      </span>
      <Box value={Math.floor(total / 86400)} en="Days" mr="दिवस" />
      <Box value={Math.floor((total % 86400) / 3600)} en="Hrs" mr="तास" />
      <Box value={Math.floor((total % 3600) / 60)} en="Min" mr="मिनिट" />
      <Box value={total % 60} en="Sec" mr="सेकंद" />
    </div>
  );
}
