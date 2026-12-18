import "server-only";

import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export const ADMIN_ACCESS_COOKIE = "admin_access_token";

export async function verifyAdminAccessToken(token: string) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !anonKey) {
    throw new Error("Supabase URL and anon key must be configured.");
  }

  const supabase = createClient(supabaseUrl, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
  const { data, error } = await supabase.auth.getUser(token);

  if (error) {
    if ([400, 401, 403].includes(error.status ?? 0)) return null;
    throw new Error(`Unable to verify admin session: ${error.message}`);
  }

  return data.user?.app_metadata?.role === "admin" ? data.user : null;
}

export async function requireAdmin() {
  const token = (await cookies()).get(ADMIN_ACCESS_COOKIE)?.value;
  if (!token || token.length > 8192) redirect("/admin/login");

  const user = await verifyAdminAccessToken(token);
  if (!user) redirect("/admin/login");
  return user;
}
