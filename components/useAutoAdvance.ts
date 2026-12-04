"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { FocusEvent, PointerEvent, TouchEvent } from "react";

export function useAutoAdvance(count: number, interval: number) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false); // pause button, or reduced-motion setting
  const [holding, setHolding] = useState(false); // press and hold, or keyboard focus inside
  const [inView, setInView] = useState(true);
  const [tabVisible, setTabVisible] = useState(true);
  const [tick, setTick] = useState(0);
  const rootRef = useRef<HTMLElement>(null);
  const touchX = useRef<number | null>(null);

  const go = useCallback(
    (i: number) => {
      setIndex(((i % count) + count) % count);
      setTick((t) => t + 1);
    },
    [count],
  );

  // Start paused only if the visitor asked their device to reduce motion
  useEffect(() => {
    queueMicrotask(() => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches)
        setPaused(true);
    });
  }, []);

  // Don't advance while the poster is scrolled out of view
  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.3 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Don't advance while the browser tab is in the background
  useEffect(() => {
    const onVisibility = () =>
      setTabVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  const running = !paused && !holding && inView && tabVisible && count > 1;

  // Restart the progress bar whenever autoplay (re)starts
  useEffect(() => {
    if (!running) return;
    queueMicrotask(() => setTick((t) => t + 1));
  }, [running]);

  useEffect(() => {
    if (!running) return;
    const t = setTimeout(() => go(index + 1), interval);
    return () => clearTimeout(t);
  }, [running, index, tick, go, interval]);

  const rootProps = {
    onPointerDown: () => setHolding(true),
    onPointerUp: () => setHolding(false),
    onPointerCancel: () => setHolding(false),
    onPointerLeave: (_e: PointerEvent<HTMLElement>) => setHolding(false),
    onFocus: (e: FocusEvent<HTMLElement>) => {
      // Only keyboard focus pauses. A mouse click on a button does not.
      if ((e.target as HTMLElement).matches(":focus-visible")) setHolding(true);
    },
    onBlur: (e: FocusEvent<HTMLElement>) => {
      if (!e.currentTarget.contains(e.relatedTarget as Node | null))
        setHolding(false);
    },
    onTouchStart: (e: TouchEvent<HTMLElement>) => {
      touchX.current = e.touches[0].clientX;
    },
    onTouchEnd: (e: TouchEvent<HTMLElement>) => {
      if (touchX.current === null) return;
      const dx = e.changedTouches[0].clientX - touchX.current;
      touchX.current = null;
      if (Math.abs(dx) > 50) go(index + (dx < 0 ? 1 : -1));
    },
  };

  const togglePause = () => {
    setPaused((p) => !p);
    setTick((t) => t + 1);
  };

  return { index, go, paused, togglePause, running, tick, rootRef, rootProps };
}
