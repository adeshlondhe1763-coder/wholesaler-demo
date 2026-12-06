"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { supabase } from "../../lib/supabase";
import { shop } from "../../lib/shop";
import { Icon, Spinner, btn, type IconName } from "./ui";

type NavItem = {
  href: string;
  label: string;
  icon: IconName;
  exact?: boolean;
  badge?: number | null;
};

export default function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const isLogin = pathname === "/admin/login";
  const [state, setState] = useState<"checking" | "ok" | "denied">("checking");
  const [email, setEmail] = useState("");
  const [pending, setPending] = useState<number | null>(null);
  const [open, setOpen] = useState(false);

  // Check the session and that this user is an admin
  useEffect(() => {
    if (isLogin) return;
    let cancelled = false;

    (async () => {
      const { data } = await supabase.auth.getSession();
      if (cancelled) return;
      if (!data.session) {
        router.replace("/admin/login");
        return;
      }
      setEmail(data.session.user.email ?? "");
      const { data: ok } = await supabase.rpc("is_admin");
      if (!cancelled) setState(ok === true ? "ok" : "denied");
    })();

    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") window.location.assign("/admin/login");
    });

    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, [isLogin, router]);

  // Pending reviews badge, refreshed on every page change
  useEffect(() => {
    if (state !== "ok") return;
    let cancelled = false;
    supabase
      .from("reviews")
      .select("id", { count: "exact", head: true })
      .eq("is_published", false)
      .gte("rating", 4)
      .then(({ count }) => {
        if (!cancelled) setPending(count ?? 0);
      });
    return () => {
      cancelled = true;
    };
  }, [state, pathname]);

  // Close the mobile menu after navigating
  useEffect(() => {
    queueMicrotask(() => setOpen(false));
  }, [pathname]);

  async function signOut() {
    await supabase.auth.signOut();
    window.location.assign("/admin/login");
  }

  if (isLogin) return <>{children}</>;

  if (state === "checking") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-stone-100">
        <div className="flex items-center gap-3 text-sm text-stone-600">
          <Spinner /> Checking your access…
        </div>
      </div>
    );
  }

  if (state === "denied") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-stone-100 p-4">
        <div className="w-full max-w-sm rounded-2xl border border-stone-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-lg font-semibold text-stone-900">
            No admin access
          </h1>
          <p className="mt-2 text-sm text-stone-600">
            {email} is signed in, but this account is not an administrator of
            the website.
          </p>
          <button
            type="button"
            onClick={signOut}
            className={`${btn.primary} mt-6`}
          >
            Sign out
          </button>
        </div>
      </div>
    );
  }

  const groups: { title: string; items: NavItem[] }[] = [
    {
      title: "Overview",
      items: [
        { href: "/admin", label: "Dashboard", icon: "dashboard", exact: true },
      ],
    },
    {
      title: "Catalogue",
      items: [
        { href: "/admin/products", label: "Products", icon: "box" },
        { href: "/admin/offers", label: "Offers", icon: "tag" },
        { href: "/admin/trash", label: "Recycle bin", icon: "trash" },
      ],
    },
    {
      title: "Customers",
      items: [
        {
          href: "/admin/reviews",
          label: "Reviews",
          icon: "star",
          badge: pending,
        },
      ],
    },
    {
      title: "System",
      items: [{ href: "/admin/settings", label: "Settings", icon: "sliders" }],
    },
  ];

  const sidebar = (
    <div className="flex h-full flex-col bg-brand-900 text-emerald-50">
      <div className="flex items-center gap-3 px-5 py-5">
        <span className="flex size-10 items-center justify-center rounded-xl bg-white/10 text-gold-400">
          <Icon name="leaf" className="size-6" />
        </span>
        <div className="min-w-0">
          <p className="truncate font-display text-base font-semibold text-white">
            {shop.shortName}
          </p>
          <p className="text-[11px] uppercase tracking-[0.2em] text-emerald-200/70">
            Admin
          </p>
        </div>
      </div>

      <nav
        className="flex-1 space-y-6 overflow-y-auto px-3 py-4"
        aria-label="Admin"
      >
        {groups.map((g) => (
          <div key={g.title}>
            <p className="px-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-200/60">
              {g.title}
            </p>
            <ul className="mt-2 space-y-1">
              {g.items.map((item) => {
                const active = item.exact
                  ? pathname === item.href
                  : pathname === item.href ||
                    pathname.startsWith(`${item.href}/`);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={`relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium ${
                        active
                          ? "bg-white/10 text-white"
                          : "text-emerald-100/80 hover:bg-white/5 hover:text-white"
                      }`}
                    >
                      {active && (
                        <span className="absolute left-0 top-1.5 h-6 w-1 rounded-r bg-gold-400" />
                      )}
                      <Icon name={item.icon} className="size-5 shrink-0" />
                      <span className="flex-1">{item.label}</span>
                      {item.badge ? (
                        <span className="rounded-full bg-gold-400 px-2 py-0.5 text-[11px] font-bold text-stone-900">
                          {item.badge}
                        </span>
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/10 p-3">
        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-emerald-100/80 hover:bg-white/5 hover:text-white"
        >
          <Icon name="external" /> View website
        </a>
        <div className="mt-2 flex items-center gap-3 rounded-lg bg-white/5 p-3">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-gold-400 text-sm font-bold text-stone-900">
            {(email[0] ?? "A").toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-medium text-white">{email}</p>
            <p className="text-[11px] text-emerald-200/70">Administrator</p>
          </div>
          <button
            type="button"
            onClick={signOut}
            aria-label="Sign out"
            title="Sign out"
            className="rounded-md p-1.5 text-emerald-100/80 hover:bg-white/10 hover:text-white"
          >
            <Icon name="logout" className="size-5" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-stone-100 text-stone-900">
      <aside className="hidden lg:fixed lg:inset-y-0 lg:block lg:w-64">
        {sidebar}
      </aside>

      <header className="sticky top-0 z-30 flex items-center justify-between bg-brand-900 px-4 py-3 text-white lg:hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open menu"
          className="rounded-md p-1.5 hover:bg-white/10"
        >
          <Icon name="menu" className="size-6" />
        </button>
        <span className="font-display text-base font-semibold">
          {shop.shortName} Admin
        </span>
        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="View website"
          className="rounded-md p-1.5 hover:bg-white/10"
        >
          <Icon name="external" className="size-5" />
        </a>
      </header>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 w-72 shadow-2xl">
            {sidebar}
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close menu"
              className="absolute right-3 top-4 rounded-md p-1.5 text-white hover:bg-white/10"
            >
              <Icon name="close" className="size-5" />
            </button>
          </div>
        </div>
      )}

      <main className="lg:pl-64">
        <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-8 sm:py-8">
          {children}
        </div>
      </main>
    </div>
  );
}
