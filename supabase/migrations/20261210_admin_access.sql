-- Admin access is granted only through trusted Supabase app_metadata.
-- Set app_metadata.role = "admin" for administrator accounts using the
-- Supabase Dashboard or a server-side service-role process.

create or replace function public.is_admin()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce(auth.jwt() -> 'app_metadata' ->> 'role' = 'admin', false);
$$;

revoke all on function public.is_admin() from public, anon, authenticated;
grant execute on function public.is_admin() to authenticated;
