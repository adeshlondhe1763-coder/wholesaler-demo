-- Replace client-controlled order inserts and lock catalog/settings writes to
-- authenticated users whose trusted app_metadata grants the admin role.

do $$
declare
  policy_row record;
begin
  for policy_row in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and tablename in ('products', 'settings', 'orders')
  loop
    execute format(
      'drop policy %I on %I.%I',
      policy_row.policyname,
      policy_row.schemaname,
      policy_row.tablename
    );
  end loop;
end
$$;

alter table public.products enable row level security;
alter table public.settings enable row level security;
alter table public.orders enable row level security;

revoke all privileges on table public.products, public.settings, public.orders
  from public, anon, authenticated;

grant select on table public.products to anon, authenticated;
grant insert, update, delete on table public.products to authenticated;

grant select (id, whatsapp_number, show_prices, sale_banner, sale_banner_on)
  on table public.settings to anon, authenticated;
grant update (whatsapp_number, show_prices)
  on table public.settings to authenticated;

grant select, update on table public.orders to authenticated;
revoke all privileges on sequence public.orders_id_seq
  from public, anon, authenticated;

do $$
declare
  product_id_sequence text := pg_get_serial_sequence('public.products', 'id');
begin
  if product_id_sequence is not null then
    execute format(
      'grant usage, select on sequence %s to authenticated',
      product_id_sequence
    );
  end if;
end
$$;

create policy products_public_select
  on public.products
  for select
  to anon, authenticated
  using (deleted_at is null);

create policy products_admin_all
  on public.products
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy settings_public_select
  on public.settings
  for select
  to anon, authenticated
  using (id = 1);

create policy settings_admin_all
  on public.settings
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy orders_admin_select
  on public.orders
  for select
  to authenticated
  using (public.is_admin());

create policy orders_admin_update
  on public.orders
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create or replace function public.create_order(p_order jsonb)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_input_items jsonb;
  v_item jsonb;
  v_price_entry jsonb;
  v_items jsonb := '[]'::jsonb;
  v_product public.products%rowtype;
  v_product_id bigint;
  v_product_id_text text;
  v_pack_size text;
  v_pack_prices jsonb;
  v_regular_price numeric;
  v_pack_sale_price numeric;
  v_unit_price numeric;
  v_line_total numeric;
  v_scaled_sale_price numeric;
  v_qty integer;
  v_item_count integer;
  v_unit_count integer := 0;
  v_regular_total numeric := 0;
  v_estimated_total numeric := 0;
  v_discount_total numeric := 0;
  v_show_prices boolean;
  v_customer_name text;
  v_customer_phone text;
  v_alternate_phone text;
  v_delivery_method text;
  v_payment_method text;
  v_customer_type text;
  v_gst_number text;
  v_out_of_stock_preference text;
  v_language text;
  v_address_line text;
  v_village_area text;
  v_city text;
  v_pin_code text;
  v_landmark text;
  v_order_note text;
  v_order_id bigint;
begin
  if jsonb_typeof(p_order) is distinct from 'object' then
    raise exception 'Invalid order details.';
  end if;

  v_input_items := p_order -> 'items';
  if jsonb_typeof(v_input_items) is distinct from 'array' then
    raise exception 'Your cart is empty or invalid.';
  end if;

  v_item_count := jsonb_array_length(v_input_items);
  if v_item_count < 1 or v_item_count > 30 then
    raise exception 'Your cart is empty or invalid.';
  end if;

  v_customer_name := btrim(coalesce(p_order ->> 'customer_name', ''));
  v_customer_phone := coalesce(p_order ->> 'customer_phone', '');
  v_alternate_phone := nullif(btrim(coalesce(p_order ->> 'alternate_phone', '')), '');
  v_delivery_method := coalesce(p_order ->> 'delivery_method', '');
  v_payment_method := coalesce(p_order ->> 'payment_method', '');
  v_customer_type := nullif(coalesce(p_order ->> 'customer_type', ''), '');
  v_language := coalesce(nullif(p_order ->> 'language', ''), 'en');

  if length(v_customer_name) not between 1 and 120
    or v_customer_phone !~ '^[0-9]{10}$'
    or (v_alternate_phone is not null and v_alternate_phone !~ '^[0-9]{10}$')
  then
    raise exception 'Customer details are invalid.';
  end if;

  if v_delivery_method not in ('pickup', 'delivery') then
    raise exception 'Delivery method is invalid.';
  end if;

  v_address_line := nullif(btrim(coalesce(p_order ->> 'address_line', '')), '');
  v_village_area := nullif(btrim(coalesce(p_order ->> 'village_area', '')), '');
  v_city := nullif(btrim(coalesce(p_order ->> 'city', '')), '');
  v_pin_code := nullif(btrim(coalesce(p_order ->> 'pin_code', '')), '');
  v_landmark := nullif(btrim(coalesce(p_order ->> 'landmark', '')), '');

  if v_delivery_method = 'delivery' and (
    v_address_line is null
    or v_village_area is null
    or v_city is null
    or coalesce(v_pin_code, '') !~ '^[0-9]{6}$'
    or length(v_address_line) > 300
    or length(v_village_area) > 120
    or length(v_city) > 120
    or length(coalesce(v_landmark, '')) > 200
  ) then
    raise exception 'Delivery address is invalid.';
  end if;

  if v_delivery_method = 'pickup' then
    v_address_line := null;
    v_village_area := null;
    v_city := null;
    v_pin_code := null;
    v_landmark := null;
  end if;

  if v_payment_method not in ('cod', 'upi_delivery', 'upi_advance', 'pay_at_shop')
    or (v_payment_method = 'pay_at_shop' and v_delivery_method <> 'pickup')
    or (v_payment_method in ('cod', 'upi_delivery') and v_delivery_method <> 'delivery')
  then
    raise exception 'Payment method is invalid.';
  end if;

  if v_customer_type is not null
    and v_customer_type not in ('customer', 'doctor', 'retailer')
  then
    raise exception 'Customer type is invalid.';
  end if;

  v_gst_number := nullif(upper(btrim(coalesce(p_order ->> 'gst_number', ''))), '');
  if v_customer_type is null or v_customer_type not in ('doctor', 'retailer') then
    v_gst_number := null;
  elsif v_gst_number is not null and v_gst_number !~ '^[A-Z0-9]{15}$' then
    raise exception 'GST number is invalid.';
  end if;

  v_out_of_stock_preference :=
    nullif(coalesce(p_order ->> 'out_of_stock_preference', ''), '');
  if v_out_of_stock_preference is not null
    and v_out_of_stock_preference not in ('call_me', 'send_similar')
  then
    raise exception 'Out-of-stock preference is invalid.';
  end if;

  v_order_note := nullif(btrim(coalesce(p_order ->> 'order_note', '')), '');
  if length(coalesce(v_order_note, '')) > 2000 then
    raise exception 'Order note is too long.';
  end if;

  if v_language not in ('en', 'mr') then
    raise exception 'Order language is invalid.';
  end if;

  select show_prices
    into v_show_prices
    from public.settings
    where id = 1;
  if not found then
    raise exception 'Store settings are unavailable.';
  end if;

  for v_item in
    select value from jsonb_array_elements(v_input_items) as input_item(value)
  loop
    if jsonb_typeof(v_item) is distinct from 'object' then
      raise exception 'Cart item is invalid.';
    end if;

    v_product_id_text := v_item ->> 'id';
    if v_product_id_text is null
      or v_product_id_text !~ '^[1-9][0-9]{0,17}$'
    then
      raise exception 'Cart item is invalid.';
    end if;
    v_product_id := v_product_id_text::bigint;

    if coalesce(v_item ->> 'qty', '') !~ '^[1-9][0-9]{0,2}$' then
      raise exception 'Cart quantity is invalid.';
    end if;
    v_qty := (v_item ->> 'qty')::integer;

    v_pack_size := nullif(btrim(coalesce(v_item ->> 'pack_size', '')), '');

    select *
      into v_product
      from public.products as product
      where product.id = v_product_id
        and product.deleted_at is null;

    if not found
      or v_product.in_stock is distinct from true
      or v_product.stock_status = 'out_of_stock'
      or (v_product.stock_qty is not null and v_product.stock_qty <= 0)
      or (v_product.stock_qty is not null and v_qty > v_product.stock_qty)
    then
      raise exception 'A product in your cart is no longer available.';
    end if;

    v_pack_prices := coalesce(v_product.pack_prices, '[]'::jsonb);
    v_pack_sale_price := null;

    if jsonb_typeof(v_pack_prices) = 'array'
      and jsonb_array_length(v_pack_prices) > 0
    then
      select entry.value
        into v_price_entry
        from jsonb_array_elements(v_pack_prices) as entry(value)
        where lower(btrim(coalesce(entry.value ->> 'pack', ''))) =
          lower(coalesce(v_pack_size, ''))
        limit 1;

      if not found then
        raise exception 'A selected pack is no longer available.';
      end if;

      begin
        v_regular_price := nullif(v_price_entry ->> 'price', '')::numeric;
        v_pack_sale_price := nullif(v_price_entry ->> 'sale_price', '')::numeric;
      exception
        when invalid_text_representation or numeric_value_out_of_range then
          raise exception 'Product pricing is unavailable.';
      end;
    else
      if v_pack_size is not null and not exists (
        select 1
          from unnest(string_to_array(coalesce(v_product.pack_size, ''), '/'))
            as pack_label(value)
          where lower(btrim(pack_label.value)) = lower(v_pack_size)
      ) then
        raise exception 'A selected pack is no longer available.';
      end if;

      if v_pack_size is null and nullif(btrim(v_product.pack_size), '') is not null then
        raise exception 'A selected pack is no longer available.';
      end if;

      v_regular_price := v_product.regular_price;
    end if;

    if v_regular_price is null
      or v_regular_price <= 0
      or v_regular_price::text in ('NaN', 'Infinity', '-Infinity')
    then
      raise exception 'Product pricing is unavailable.';
    end if;

    v_unit_price := v_regular_price;
    if v_product.sale_ends_at > now() then
      if v_pack_sale_price is not null
        and v_pack_sale_price > 0
        and v_pack_sale_price < v_regular_price
      then
        v_unit_price := v_pack_sale_price;
      elsif v_product.sale_price is not null
        and v_product.regular_price > 0
        and v_product.sale_price > 0
        and v_product.sale_price < v_product.regular_price
      then
        v_scaled_sale_price :=
          round(v_regular_price * v_product.sale_price / v_product.regular_price);
        if v_scaled_sale_price > 0 and v_scaled_sale_price < v_regular_price then
          v_unit_price := v_scaled_sale_price;
        end if;
      end if;
    end if;

    v_line_total := round(v_unit_price * v_qty, 2);
    v_regular_total := v_regular_total + round(v_regular_price * v_qty, 2);
    v_estimated_total := v_estimated_total + v_line_total;
    v_unit_count := v_unit_count + v_qty;
    v_items := v_items || jsonb_build_array(
      jsonb_build_object(
        'id', v_product.id,
        'name', v_product.name,
        'brand', v_product.brand,
        'pack_size', v_pack_size,
        'qty', v_qty,
        'unit_price', v_unit_price,
        'regular_price', v_regular_price,
        'line_total', v_line_total
      )
    );
  end loop;

  v_discount_total := greatest(0, v_regular_total - v_estimated_total);

  insert into public.orders (
    items,
    item_count,
    unit_count,
    regular_total,
    estimated_total,
    discount_total,
    prices_shown,
    customer_name,
    customer_phone,
    alternate_phone,
    delivery_method,
    address_line,
    village_area,
    city,
    pin_code,
    landmark,
    payment_method,
    customer_type,
    gst_number,
    out_of_stock_preference,
    order_note,
    language,
    status
  )
  values (
    v_items,
    v_item_count,
    v_unit_count,
    v_regular_total,
    v_estimated_total,
    v_discount_total,
    v_show_prices,
    v_customer_name,
    v_customer_phone,
    v_alternate_phone,
    v_delivery_method,
    v_address_line,
    v_village_area,
    v_city,
    v_pin_code,
    v_landmark,
    v_payment_method,
    v_customer_type,
    v_gst_number,
    v_out_of_stock_preference,
    v_order_note,
    v_language,
    'new'
  )
  returning id into v_order_id;

  return v_order_id;
end;
$$;

revoke all on function public.create_order(jsonb) from public;
grant execute on function public.create_order(jsonb) to anon, authenticated;
