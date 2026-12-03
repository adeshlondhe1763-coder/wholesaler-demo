"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../lib/supabase";

type AdminStatus = "loading" | "authorized" | "unauthorized" | "error";

export default function AdminGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [status, setStatus] = useState<AdminStatus>("loading");
  const [email, setEmail] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let active = true;

    async function checkAdminAccess() {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (!active) return;

      if (sessionError) {
        setErrorMessage(sessionError.message);
        setStatus("error");
        return;
      }

      if (!session) {
        router.replace("/admin/login");
        return;
      }

      setEmail(session.user.email ?? "");

      const { data: isAdmin, error: adminError } =
        await supabase.rpc("is_admin");

      if (!active) return;

      if (adminError) {
        setErrorMessage(adminError.message);
        setStatus("error");
        return;
      }

      setStatus(isAdmin === true ? "authorized" : "unauthorized");
    }

    void checkAdminAccess();

    return () => {
      active = false;
    };
  }, [router]);

  async function handleSignOut() {
    const { error } = await supabase.auth.signOut();
    if (error) {
      setErrorMessage(error.message);
      setStatus("error");
      return;
    }

    window.location.assign("/admin/login");
  }

  if (status === "loading") {
    return (
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
        <p className="text-zinc-600">Checking admin access...</p>
      </main>
    );
  }

  if (status === "unauthorized" || status === "error") {
    return (
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
        {status === "unauthorized" ? (
          <h1 className="mb-6 text-2xl font-semibold text-zinc-900">
            Not authorized
          </h1>
        ) : (
          <p className="mb-6 text-sm text-rose-700" role="alert">
            {errorMessage}
          </p>
        )}
        <button
          className="rounded-md bg-zinc-900 px-4 py-2 font-medium text-white hover:bg-zinc-700"
          onClick={handleSignOut}
          type="button"
        >
          Sign out
        </button>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-zinc-900">Admin</h1>
          <p className="mt-1 text-sm text-zinc-600">{email}</p>
        </div>
        <button
          className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700"
          onClick={handleSignOut}
          type="button"
        >
          Sign out
        </button>
      </div>
      {children}
    </main>
  );
}
