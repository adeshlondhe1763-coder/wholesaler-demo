-- Migration: Per-pack pricing (pack_prices jsonb) and query indexes for 1,000+ products.
-- Safe to re-run (uses IF NOT EXISTS / CREATE OR REPLACE / DO block).
-- Does not overwrite existing product data.

-- 1. Add pack_prices jsonb array column: [{ "pack": "60 ml", "price": 95, "sale_price": null }, ...]
alter table public.products
  add column if not exists pack_prices jsonb not null default '[]'::jsonb;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'products_pack_prices_is_array'
      and conrelid = 'public.products'::regclass
  ) then
    alter table public.products
      add constraint products_pack_prices_is_array
      check (jsonb_typeof(pack_prices) = 'array');
  end if;
end $$;

-- 2. Partial B-tree indexes for fast storefront / admin queries at 1,000+ products
create index if not exists products_active_name_idx
  on public.products (name)
  where deleted_at is null;

create index if not exists products_active_created_idx
  on public.products (created_at desc)
  where deleted_at is null;

create index if not exists products_active_sale_idx
  on public.products (sale_ends_at)
  where deleted_at is null and sale_price is not null;

create index if not exists products_name_brand_idx
  on public.products (name, brand)
  where deleted_at is null;

-- 3. Update batch catalog import & undo RPCs to preserve/apply pack_prices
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
  v_has_pack_prices boolean := 'pack_prices' = any(p_mapped_columns);
  v_has_potency boolean := 'potency' = any(p_mapped_columns);
  v_has_regular_price boolean := 'regular_price' = any(p_mapped_columns);
  v_has_stock_qty boolean := 'stock_qty' = any(p_mapped_columns);

  v_name text;
  v_brand text;
  v_category text;
  v_pack_size text;
  v_pack_prices jsonb;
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
        v_pack_prices := case
          when v_has_pack_prices and jsonb_typeof(v_item->'pack_prices') = 'array'
            then v_item->'pack_prices'
          else coalesce(v_existing.pack_prices, '[]'::jsonb)
        end;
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
          and v_pack_prices is not distinct from coalesce(v_existing.pack_prices, '[]'::jsonb)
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
          pack_prices = v_pack_prices,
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
        v_pack_prices := case
          when v_has_pack_prices and jsonb_typeof(v_item->'pack_prices') = 'array'
            then v_item->'pack_prices'
          else '[]'::jsonb
        end;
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
          marg_code, name, brand, category, pack_size, pack_prices, potency,
          regular_price, stock_qty, in_stock, stock_updated_at, is_demo
        )
        values (
          v_code, v_name, v_brand, v_category, v_pack_size, v_pack_prices, v_potency,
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
    raise exception 'Import batch % is already %', p_batch_id, v_batch_status;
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
        pack_prices = coalesce(v_item.old_row->'pack_prices', '[]'::jsonb),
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

grant execute on function public.import_products_batch(bigint, jsonb, text[]) to authenticated;
grant execute on function public.undo_import_batch(bigint) to authenticated;

notify pgrst, 'reload schema';
