-- Migration: create public.orders table for storing WhatsApp cart enquiries before handoff.
-- Review and run manually in the Supabase SQL Editor.
-- Safe to re-run (uses IF NOT EXISTS / DROP POLICY IF EXISTS).

create table if not exists public.orders (
  id bigint generated always as identity primary key,
  items jsonb not null,
  item_count integer not null check (item_count > 0),
  unit_count integer not null check (unit_count > 0),
  regular_total numeric not null check (regular_total >= 0),
  estimated_total numeric not null check (estimated_total >= 0),
  discount_total numeric not null default 0 check (discount_total >= 0),
  prices_shown boolean not null default true,
  customer_name text not null,
  customer_phone text not null,
  alternate_phone text,
  delivery_method text not null check (delivery_method in ('pickup', 'delivery')),
  address_line text,
  village_area text,
  city text,
  pin_code text,
  landmark text,
  payment_method text not null check (
    payment_method in ('cod', 'upi_delivery', 'upi_advance', 'pay_at_shop')
  ),
  customer_type text check (customer_type in ('customer', 'doctor', 'retailer')),
  gst_number text,
  out_of_stock_preference text check (
    out_of_stock_preference in ('call_me', 'send_similar')
  ),
  order_note text,
  language text not null default 'en' check (language in ('en', 'mr')),
  status text not null default 'new' check (
    status in ('new', 'confirmed', 'packed', 'completed', 'cancelled')
  ),
  created_at timestamptz not null default now()
);

create index if not exists orders_created_at_idx
  on public.orders (created_at desc);

create index if not exists orders_status_created_idx
  on public.orders (status, created_at desc);

alter table public.orders enable row level security;

-- Table privileges: allow public inserts and admin reads/updates (enforced by RLS below).
grant insert on table public.orders to anon, authenticated;
grant select, update on table public.orders to authenticated;
grant usage on sequence public.orders_id_seq to anon, authenticated;

-- Public storefront visitors (and logged-in users) can insert orders only;
-- reading customer details or updating order statuses is strictly admin-only.
drop policy if exists "orders_public_insert" on public.orders;
create policy "orders_public_insert"
  on public.orders
  for insert
  to anon, authenticated
  with check (
    length(btrim(customer_name)) > 0
    and customer_phone ~ '^\d{10}$'
    and jsonb_typeof(items) = 'array'
    and jsonb_array_length(items) > 0
    and status = 'new'
  );

drop policy if exists "orders_admin_select" on public.orders;
create policy "orders_admin_select"
  on public.orders
  for select
  to authenticated
  using (public.is_admin());

drop policy if exists "orders_admin_update" on public.orders;
create policy "orders_admin_update"
  on public.orders
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());
