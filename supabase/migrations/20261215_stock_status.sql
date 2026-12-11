-- Migration: 3-state stock status (in_stock, low_stock, out_of_stock) with zero exact numbers shown.
-- Review carefully and run manually in the Supabase SQL Editor.
-- Safe to re-run (uses IF NOT EXISTS / CREATE OR REPLACE).

alter table public.products
  add column if not exists stock_status text not null default 'in_stock';

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'products_stock_status_check'
      and conrelid = 'public.products'::regclass
  ) then
    alter table public.products
      add constraint products_stock_status_check
      check (stock_status in ('in_stock', 'low_stock', 'out_of_stock'));
  end if;
end $$;

-- Backfill stock_status from existing in_stock and stock_qty values.
update public.products
set stock_status = case
  when in_stock = false or (stock_qty is not null and stock_qty <= 0) then 'out_of_stock'
  when stock_qty is not null and stock_qty > 0 and stock_qty <= 5 then 'low_stock'
  else 'in_stock'
end;

-- Keep stock_status and in_stock synchronized on future inserts/updates.
create or replace function public.sync_product_stock_status()
returns trigger
language plpgsql
as $$
begin
  if new.stock_status is null then
    new.stock_status := case
      when new.in_stock = false then 'out_of_stock'
      when new.stock_qty is not null and new.stock_qty <= 0 then 'out_of_stock'
      when new.stock_qty is not null and new.stock_qty <= 5 then 'low_stock'
      else 'in_stock'
    end;
  end if;

  if tg_op = 'UPDATE' and new.stock_status = old.stock_status then
    if new.stock_qty is distinct from old.stock_qty and new.stock_qty is not null then
      new.stock_status := case
        when new.stock_qty <= 0 then 'out_of_stock'
        when new.stock_qty <= 5 then 'low_stock'
        else 'in_stock'
      end;
    elsif new.in_stock is distinct from old.in_stock then
      new.stock_status := case
        when new.in_stock = false then 'out_of_stock'
        else 'in_stock'
      end;
    end if;
  end if;

  new.in_stock := (new.stock_status <> 'out_of_stock');
  return new;
end;
$$;

drop trigger if exists trg_products_sync_stock_status on public.products;
create trigger trg_products_sync_stock_status
  before insert or update on public.products
  for each row
  execute function public.sync_product_stock_status();

create index if not exists products_stock_status_idx
  on public.products (stock_status)
  where deleted_at is null;
