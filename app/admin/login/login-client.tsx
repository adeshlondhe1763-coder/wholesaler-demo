"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { supabase } from "../../../lib/supabase";
import { shop } from "../../../lib/shop";
import { Alert, Icon } from "../../../components/admin/ui";

export default function AdminLogin() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (authError) {
        setError(
          authError.message === "Invalid login credentials"
            ? "That email or password is not correct."
            : authError.message,
        );
        setBusy(false);
        return;
      }
      const sessionResponse = await fetch("/api/admin/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accessToken: data.session?.access_token,
        }),
      });
      if (!sessionResponse.ok) {
        await supabase.auth.signOut();
        setError(
          sessionResponse.status === 403
            ? "This account does not have administrator access."
            : "Could not verify the administrator session. Please try again.",
        );
        setBusy(false);
        return;
      }
      router.replace("/admin");
    } catch {
      setError(
        "Could not reach the server. Check your internet connection and try again.",
      );
      setBusy(false);
    }
  }

  const input =
    "mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-900 outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20";

  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-linear-to-br from-brand-900 via-brand-800 to-accent-700 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.07)_1px,transparent_1px)] [background-size:24px_24px]" />
        <div className="relative">
          <div className="inline-flex rounded-2xl bg-white px-4 py-2.5 shadow-sm">
            <Image
              src="/brand/logo-full.png"
              alt={shop.name}
              width={140}
              height={99}
              priority
              unoptimized
              className="h-auto w-36 object-contain"
            />
          </div>
        </div>
        <div className="relative">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold-400">
            Admin panel
          </p>
          <h1 className="mt-3 max-w-md font-display text-4xl font-semibold leading-tight">
            Manage your pharmacy website
          </h1>
          <ul className="mt-6 space-y-3 text-sm text-emerald-50/90">
            {[
              "Update products, prices and stock",
              "Run offers and discounts",
              "Manage WhatsApp ordering and prices",
            ].map((t) => (
              <li key={t} className="flex items-center gap-3">
                <span className="flex size-6 items-center justify-center rounded-full bg-white/15 text-gold-400">
                  <Icon name="check" className="size-4" />
                </span>
                {t}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-emerald-100/60">
          Authorised staff only.
        </p>
      </div>

      <div className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-sm">
          <div className="mb-6 inline-flex rounded-2xl border border-stone-200 bg-white px-4 py-2.5 shadow-xs">
            <Image
              src="/brand/logo-full.png"
              alt={shop.name}
              width={140}
              height={99}
              priority
              unoptimized
              className="h-auto w-32 object-contain sm:w-36"
            />
          </div>
          <h2 className="text-2xl font-semibold tracking-tight text-stone-900">
            Sign in
          </h2>
          <p className="mt-1 text-sm text-stone-500">
            Use the administrator account for this website.
          </p>

          <form onSubmit={submit} className="mt-8 space-y-4">
            {error && <Alert tone="error">{error}</Alert>}
            <label className="block text-sm font-medium text-stone-700">
              Email
              <input
                className={input}
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="username"
                required
              />
            </label>
            <label className="block text-sm font-medium text-stone-700">
              Password
              <span className="relative block">
                <input
                  className={`${input} pr-16`}
                  type={show ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShow((s) => !s)}
                  className="absolute inset-y-0 right-0 px-3 text-xs font-semibold text-stone-500 hover:text-stone-800"
                >
                  {show ? "Hide" : "Show"}
                </button>
              </span>
            </label>
            <button
              type="submit"
              disabled={busy || !email || !password}
              className="w-full rounded-lg bg-brand-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-900 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy ? "Signing in…" : "Sign in"}
            </button>
          </form>

          <Link
            href="/"
            className="mt-6 inline-block text-sm text-stone-500 hover:text-brand-700"
          >
            ← Back to the website
          </Link>
        </div>
      </div>
    </div>
  );
}
