-- Migration: Import readiness for Marg ERP catalog import & stock updates.
-- Review carefully and run manually in the Supabase SQL Editor.
-- Safe to re-run (uses IF NOT EXISTS / CREATE OR REPLACE / DROP POLICY IF EXISTS).
-- Does not alter existing rows, does not modify products_marg_code_key, and does not create extensions.

-- ============================================================================
-- 1. Trigram Search Indexes (pg_trgm is already installed; products_name_trgm_idx already exists)
-- ============================================================================
-- Storefront search (?q=...) ORs ILIKE '%q%' across name, brand, category.
-- Admin search ORs ILIKE '%q%' across name, brand, marg_code.
-- Leading-wildcard ILIKE cannot use the existing B-tree indexes (products_brand_idx,
-- products_category_idx, products_marg_code_key), so GIN trigram indexes prevent
-- full sequential scans at 5,000+ rows.
-- Note: Each additional GIN index adds minor write overhead during 250-500 row batches.

create index if not exists products_brand_trgm_idx
  on public.products using gin (brand gin_trgm_ops);

create index if not exists products_category_trgm_idx
  on public.products using gin (category gin_trgm_ops);

create index if not exists products_marg_code_trgm_idx
  on public.products using gin (marg_code gin_trgm_ops);

-- ============================================================================
-- 2. Import Audit & Undo Tables (admin-only via public.is_admin())
-- ============================================================================

create table if not exists public.import_batches (
  id bigint generated always as identity primary key,
  kind text not null check (kind in ('catalog', 'stock')),
  filename text,
  mapped_columns text[] not null default '{}',
  summary jsonb not null default '{}'::jsonb,
  status text not null default 'applied' check (status in ('applied', 'undone')),
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  undone_at timestamptz
);

create table if not exists public.import_batch_items (
  id bigint generated always as identity primary key,
  batch_id bigint not null references public.import_batches(id) on delete cascade,
  product_id bigint references public.products(id) on delete set null,
  marg_code text not null,
  action text not null check (action in ('created', 'updated')),
  old_row jsonb,
  new_row jsonb,
  created_at timestamptz not null default now()
);

create index if not exists import_batch_items_batch_idx
  on public.import_batch_items (batch_id);

alter table public.import_batches enable row level security;
alter table public.import_batch_items enable row level security;

drop policy if exists "import_batches_admin_all" on public.import_batches;
create policy "import_batches_admin_all"
  on public.import_batches
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "import_batch_items_admin_all" on public.import_batch_items;
create policy "import_batch_items_admin_all"
  on public.import_batch_items
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ============================================================================
-- 3. Batch Import & Undo RPCs (SECURITY INVOKER, protected by public.is_admin())
-- ============================================================================

-- Starts a trackable import batch record before batched row writes begin.
create or replace function public.start_import_batch(
  p_kind text,
  p_filename text default null,
  p_mapped_columns text[] default '{}',
  p_summary jsonb default '{}'::jsonb
)
returns bigint
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_batch_id bigint;
begin
  if not public.is_admin() then
    raise exception 'Admin access required';
  end if;

  if p_kind not in ('catalog', 'stock') then
    raise exception 'Invalid import kind: %', p_kind;
  end if;

  insert into public.import_batches (kind, filename, mapped_columns, summary)
  values (p_kind, nullif(btrim(p_filename), ''), coalesce(p_mapped_columns, '{}'), coalesce(p_summary, '{}'::jsonb))
  returning id into v_batch_id;

  return v_batch_id;
end;
$$;

-- Applies a batch of canonical product rows (recommended 250-500 rows per call).
-- Matches ONLY by marg_code across all rows (including deleted rows).
-- Updates ONLY columns listed in p_mapped_columns; never overwrites description_en,
-- description_mr, image_url, sale_price, sale_ends_at, sale_id, deleted_at, or created_at.
-- Soft-fails individual invalid rows and returns per-row counts and errors.
create or replace function public.import_products_batch(
  p_batch_id bigint,
  p_rows jsonb,
  p_mapped_columns text[]
)
returns jsonb
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_batch_status text;
  v_item jsonb;
  v_code text;
  v_existing public.products%rowtype;
  v_updated public.products%rowtype;
  v_created_count integer := 0;
  v_updated_count integer := 0;
  v_unchanged_count integer := 0;
  v_errors jsonb := '[]'::jsonb;

  v_has_name boolean := 'name' = any(p_mapped_columns);
  v_has_brand boolean := 'brand' = any(p_mapped_columns);
  v_has_category boolean := 'category' = any(p_mapped_columns);
  v_has_pack_size boolean := 'pack_size' = any(p_mapped_columns);
  v_has_potency boolean := 'potency' = any(p_mapped_columns);
  v_has_regular_price boolean := 'regular_price' = any(p_mapped_columns);
  v_has_stock_qty boolean := 'stock_qty' = any(p_mapped_columns);

  v_name text;
  v_brand text;
  v_category text;
  v_pack_size text;
  v_potency text;
  v_regular_price numeric;
  v_stock_qty integer;
  v_in_stock boolean;
  v_stock_updated_at timestamptz;
  v_now timestamptz := now();
begin
  if not public.is_admin() then
    raise exception 'Admin access required';
  end if;

  select status into v_batch_status
  from public.import_batches
  where id = p_batch_id and kind = 'catalog';

  if not found or v_batch_status <> 'applied' then
    raise exception 'Invalid or inactive catalog import batch: %', p_batch_id;
  end if;

  if jsonb_typeof(p_rows) <> 'array' then
    raise exception 'p_rows must be a JSON array';
  end if;

  for v_item in select value from jsonb_array_elements(p_rows)
  loop
    v_code := nullif(btrim(v_item->>'marg_code'), '');

    if v_code is null then
      v_errors := v_errors || jsonb_build_object(
        'marg_code', null,
        'reason', 'missing marg_code'
      );
      continue;
    end if;

    begin
      select * into v_existing
      from public.products
      where marg_code = v_code;

      if found then
        if v_existing.deleted_at is not null then
          v_errors := v_errors || jsonb_build_object(
            'marg_code', v_code,
            'product_id', v_existing.id,
            'reason', 'matches a deleted product'
          );
          continue;
        end if;

        v_name := case when v_has_name then btrim(v_item->>'name') else v_existing.name end;
        v_brand := case when v_has_brand then nullif(btrim(v_item->>'brand'), '') else v_existing.brand end;
        v_category := case when v_has_category then nullif(btrim(v_item->>'category'), '') else v_existing.category end;
        v_pack_size := case when v_has_pack_size then nullif(btrim(v_item->>'pack_size'), '') else v_existing.pack_size end;
        v_potency := case when v_has_potency then nullif(btrim(v_item->>'potency'), '') else v_existing.potency end;
        v_regular_price := case
          when v_has_regular_price and nullif(btrim(v_item->>'regular_price'), '') is not null
            then (v_item->>'regular_price')::numeric
          else v_existing.regular_price
        end;

        if v_has_stock_qty then
          if nullif(btrim(v_item->>'stock_qty'), '') is null then
            v_stock_qty := null;
            v_in_stock := v_existing.in_stock;
          else
            v_stock_qty := (v_item->>'stock_qty')::integer;
            if v_stock_qty < 0 then
              raise exception 'stock_qty must be >= 0';
            end if;
            v_in_stock := (v_stock_qty > 0);
          end if;
        else
          v_stock_qty := v_existing.stock_qty;
          v_in_stock := v_existing.in_stock;
        end if;

        if
          v_name is not distinct from v_existing.name
          and v_brand is not distinct from v_existing.brand
          and v_category is not distinct from v_existing.category
          and v_pack_size is not distinct from v_existing.pack_size
          and v_potency is not distinct from v_existing.potency
          and v_regular_price is not distinct from v_existing.regular_price
          and v_stock_qty is not distinct from v_existing.stock_qty
          and v_in_stock is not distinct from v_existing.in_stock
        then
          v_unchanged_count := v_unchanged_count + 1;
          continue;
        end if;

        v_stock_updated_at := case
          when v_has_stock_qty then v_now
          else v_existing.stock_updated_at
        end;

        update public.products
        set
          name = v_name,
          brand = v_brand,
          category = v_category,
          pack_size = v_pack_size,
          potency = v_potency,
          regular_price = v_regular_price,
          stock_qty = v_stock_qty,
          in_stock = v_in_stock,
          stock_updated_at = v_stock_updated_at
        where id = v_existing.id
        returning * into v_updated;

        insert into public.import_batch_items (batch_id, product_id, marg_code, action, old_row, new_row)
        values (p_batch_id, v_existing.id, v_code, 'updated', to_jsonb(v_existing), to_jsonb(v_updated));

        v_updated_count := v_updated_count + 1;
      else
        if not v_has_name or nullif(btrim(v_item->>'name'), '') is null then
          raise exception 'name is required for new products';
        end if;
        if not v_has_regular_price or nullif(btrim(v_item->>'regular_price'), '') is null then
          raise exception 'regular_price is required for new products';
        end if;

        v_name := btrim(v_item->>'name');
        v_brand := case when v_has_brand then nullif(btrim(v_item->>'brand'), '') else null end;
        v_category := case when v_has_category then nullif(btrim(v_item->>'category'), '') else null end;
        v_pack_size := case when v_has_pack_size then nullif(btrim(v_item->>'pack_size'), '') else null end;
        v_potency := case when v_has_potency then nullif(btrim(v_item->>'potency'), '') else null end;
        v_regular_price := (v_item->>'regular_price')::numeric;

        if v_has_stock_qty and nullif(btrim(v_item->>'stock_qty'), '') is not null then
          v_stock_qty := (v_item->>'stock_qty')::integer;
          if v_stock_qty < 0 then
            raise exception 'stock_qty must be >= 0';
          end if;
          v_in_stock := (v_stock_qty > 0);
          v_stock_updated_at := v_now;
        else
          v_stock_qty := null;
          v_in_stock := true;
          v_stock_updated_at := null;
        end if;

        insert into public.products (
          marg_code, name, brand, category, pack_size, potency,
          regular_price, stock_qty, in_stock, stock_updated_at, is_demo
        )
        values (
          v_code, v_name, v_brand, v_category, v_pack_size, v_potency,
          v_regular_price, v_stock_qty, v_in_stock, v_stock_updated_at, false
        )
        returning * into v_updated;

        insert into public.import_batch_items (batch_id, product_id, marg_code, action, old_row, new_row)
        values (p_batch_id, v_updated.id, v_code, 'created', null, to_jsonb(v_updated));

        v_created_count := v_created_count + 1;
      end if;
    exception when others then
      v_errors := v_errors || jsonb_build_object(
        'marg_code', v_code,
        'reason', sqlerrm
      );
    end;
  end loop;

  return jsonb_build_object(
    'created', v_created_count,
    'updated', v_updated_count,
    'unchanged', v_unchanged_count,
    'errors', v_errors
  );
end;
$$;

-- Applies a batch of stock updates (marg_code + integer stock_qty).
-- Updates stock_qty, in_stock = (stock_qty > 0), and stock_updated_at = now().
create or replace function public.import_stock_batch(
  p_batch_id bigint,
  p_rows jsonb
)
returns jsonb
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_batch_status text;
  v_item jsonb;
  v_code text;
  v_qty integer;
  v_existing public.products%rowtype;
  v_updated public.products%rowtype;
  v_updated_count integer := 0;
  v_errors jsonb := '[]'::jsonb;
  v_now timestamptz := now();
begin
  if not public.is_admin() then
    raise exception 'Admin access required';
  end if;

  select status into v_batch_status
  from public.import_batches
  where id = p_batch_id and kind = 'stock';

  if not found or v_batch_status <> 'applied' then
    raise exception 'Invalid or inactive stock import batch: %', p_batch_id;
  end if;

  if jsonb_typeof(p_rows) <> 'array' then
    raise exception 'p_rows must be a JSON array';
  end if;

  for v_item in select value from jsonb_array_elements(p_rows)
  loop
    v_code := nullif(btrim(v_item->>'marg_code'), '');

    if v_code is null then
      v_errors := v_errors || jsonb_build_object(
        'marg_code', null,
        'reason', 'missing marg_code'
      );
      continue;
    end if;

    begin
      if nullif(btrim(v_item->>'stock_qty'), '') is null then
        raise exception 'missing stock_qty';
      end if;
      v_qty := (v_item->>'stock_qty')::integer;
      if v_qty < 0 then
        raise exception 'stock_qty must be >= 0';
      end if;

      select * into v_existing
      from public.products
      where marg_code = v_code;

      if not found then
        v_errors := v_errors || jsonb_build_object(
          'marg_code', v_code,
          'reason', 'marg_code not found'
        );
        continue;
      end if;

      if v_existing.deleted_at is not null then
        v_errors := v_errors || jsonb_build_object(
          'marg_code', v_code,
          'product_id', v_existing.id,
          'reason', 'matches a deleted product'
        );
        continue;
      end if;

      update public.products
      set
        stock_qty = v_qty,
        in_stock = (v_qty > 0),
        stock_updated_at = v_now
      where id = v_existing.id
      returning * into v_updated;

      insert into public.import_batch_items (batch_id, product_id, marg_code, action, old_row, new_row)
      values (p_batch_id, v_existing.id, v_code, 'updated', to_jsonb(v_existing), to_jsonb(v_updated));

      v_updated_count := v_updated_count + 1;
    exception when others then
      v_errors := v_errors || jsonb_build_object(
        'marg_code', v_code,
        'reason', sqlerrm
      );
    end;
  end loop;

  return jsonb_build_object(
    'updated', v_updated_count,
    'errors', v_errors
  );
end;
$$;

-- Undoes an applied import batch:
-- - Restores pre-import column values for updated rows.
-- - Hard-deletes created rows ONLY if completely untouched since import
--   (image_url, description_en, description_mr, sale fields all null and row matches snapshot).
-- - Soft-deletes edited created rows and reports them as 'kept as deleted, code stays reserved'.
create or replace function public.undo_import_batch(p_batch_id bigint)
returns jsonb
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_batch_status text;
  v_item public.import_batch_items%rowtype;
  v_cur public.products%rowtype;
  v_restored integer := 0;
  v_hard_deleted integer := 0;
  v_soft_deleted integer := 0;
  v_notes jsonb := '[]'::jsonb;
begin
  if not public.is_admin() then
    raise exception 'Admin access required';
  end if;

  select status into v_batch_status
  from public.import_batches
  where id = p_batch_id
  for update;

  if not found then
    raise exception 'Import batch % not found', p_batch_id;
  end if;

  if v_batch_status <> 'applied' then
    raise exception 'Import batch % is already undone', p_batch_id;
  end if;

  for v_item in
    select *
    from public.import_batch_items
    where batch_id = p_batch_id
    order by id desc
  loop
    if v_item.product_id is null then
      continue;
    end if;

    if v_item.action = 'updated' and v_item.old_row is not null then
      update public.products
      set
        name = coalesce(v_item.old_row->>'name', name),
        brand = v_item.old_row->>'brand',
        category = v_item.old_row->>'category',
        pack_size = v_item.old_row->>'pack_size',
        potency = v_item.old_row->>'potency',
        regular_price = coalesce((v_item.old_row->>'regular_price')::numeric, regular_price),
        in_stock = coalesce((v_item.old_row->>'in_stock')::boolean, in_stock),
        stock_qty = (v_item.old_row->>'stock_qty')::integer,
        stock_updated_at = (v_item.old_row->>'stock_updated_at')::timestamptz
      where id = v_item.product_id;

      v_restored := v_restored + 1;
    elsif v_item.action = 'created' then
      select * into v_cur
      from public.products
      where id = v_item.product_id;

      if not found then
        continue;
      end if;

      if
        v_cur.deleted_at is null
        and v_cur.image_url is null
        and v_cur.description_en is null
        and v_cur.description_mr is null
        and v_cur.sale_price is null
        and v_cur.sale_ends_at is null
        and v_cur.sale_id is null
        and to_jsonb(v_cur) = v_item.new_row
      then
        delete from public.products where id = v_cur.id;
        v_hard_deleted := v_hard_deleted + 1;
      else
        if v_cur.deleted_at is null then
          update public.products
          set deleted_at = now()
          where id = v_cur.id;
        end if;
        v_soft_deleted := v_soft_deleted + 1;
        v_notes := v_notes || jsonb_build_object(
          'product_id', v_cur.id,
          'marg_code', v_cur.marg_code,
          'status', 'kept as deleted, code stays reserved'
        );
      end if;
    end if;
  end loop;

  update public.import_batches
  set status = 'undone', undone_at = now()
  where id = p_batch_id;

  return jsonb_build_object(
    'restored', v_restored,
    'hard_deleted', v_hard_deleted,
    'kept_as_deleted', v_soft_deleted,
    'details', v_notes
  );
end;
$$;
