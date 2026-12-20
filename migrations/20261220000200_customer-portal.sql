-- Customer Portal: customer_profiles, customer order ownership, RLS, and updated create_store_order

create table if not exists public.customer_profiles (
  user_id uuid primary key,
  full_name text not null check (length(trim(full_name)) >= 2),
  email text not null check (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone text check (phone is null or phone ~ '^\+?[0-9]{8,15}$'),
  default_province text,
  default_city text,
  default_district text,
  default_village text,
  default_postal_code text check (default_postal_code is null or default_postal_code ~ '^[0-9]{5}$'),
  default_address text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

do $$ begin
  if to_regclass('auth.users') is not null and not exists (
    select 1 from pg_constraint where conname = 'customer_profiles_user_id_fkey'
  ) then
    alter table public.customer_profiles
      add constraint customer_profiles_user_id_fkey
      foreign key (user_id) references auth.users(id) on delete cascade;
  end if;
end $$;

alter table public.customer_profiles enable row level security;
revoke all on public.customer_profiles from public, anon, authenticated;
grant select, insert, update on public.customer_profiles to authenticated;

drop policy if exists customer_profiles_select_own on public.customer_profiles;
create policy customer_profiles_select_own on public.customer_profiles
  for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists customer_profiles_insert_own on public.customer_profiles;
create policy customer_profiles_insert_own on public.customer_profiles
  for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists customer_profiles_update_own on public.customer_profiles;
create policy customer_profiles_update_own on public.customer_profiles
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Link store_orders to authenticated customer accounts (nullable for historical/guest test records).
alter table public.store_orders
  add column if not exists user_id uuid;

do $$ begin
  if to_regclass('auth.users') is not null and not exists (
    select 1 from pg_constraint where conname = 'store_orders_user_id_fkey'
  ) then
    alter table public.store_orders
      add constraint store_orders_user_id_fkey
      foreign key (user_id) references auth.users(id) on delete set null;
  end if;
end $$;

create index if not exists store_orders_user_idx
  on public.store_orders (user_id, created_at desc)
  where user_id is not null;

-- Customers can read only their own orders and items (staff still use orders:read).
drop policy if exists store_orders_customer_read on public.store_orders;
create policy store_orders_customer_read on public.store_orders
  for select to authenticated
  using (user_id = auth.uid());

drop policy if exists store_order_items_customer_read on public.store_order_items;
create policy store_order_items_customer_read on public.store_order_items
  for select to authenticated
  using (
    exists (
      select 1 from public.store_orders o
      where o.id = store_order_items.order_id and o.user_id = auth.uid()
    )
  );

-- Replace 5-arg function with 6-arg version (optional p_user_id defaults to null for backwards compatibility).
drop function if exists public.create_store_order(jsonb, jsonb, text, jsonb, integer);

create or replace function public.create_store_order(
  p_customer jsonb,
  p_delivery jsonb,
  p_payment text,
  p_items jsonb,
  p_shipping_fee integer,
  p_user_id uuid default null
) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_item jsonb; v_prod public.products; v_qty integer; v_avail integer;
  v_subtotal integer := 0; v_order public.store_orders;
  v_lines jsonb := '[]'::jsonb; v_seen bigint[] := '{}';
  v_today date := (now() at time zone 'Asia/Jakarta')::date;
begin
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Keranjang kosong' using errcode = '22023';
  end if;
  if p_shipping_fee < 0 then
    raise exception 'Ongkir tidak valid' using errcode = '22023';
  end if;

  perform public.expire_store_reservations();

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_item->>'qty')::integer;
    if v_qty is null or v_qty < 1 or v_qty > 99 then
      raise exception 'Kuantitas tidak valid' using errcode = '22023';
    end if;
    select * into v_prod from public.products where id = (v_item->>'id')::bigint and active and storefront_visible;
    if not found then
      raise exception 'Produk % tidak tersedia', v_item->>'id' using errcode = 'P0002';
    end if;
    if v_prod.id = any(v_seen) then
      raise exception 'Produk duplikat dalam keranjang' using errcode = '22023';
    end if;
    v_seen := v_seen || v_prod.id;
    v_subtotal := v_subtotal + v_prod.price * v_qty;
    v_lines := v_lines || jsonb_build_array(
      jsonb_build_object(
        'product_id', v_prod.id,
        'name', v_prod.name,
        'unit', v_prod.unit,
        'unit_price', v_prod.price,
        'qty', v_qty
      )
    );
  end loop;

  for v_item in select t.value from jsonb_array_elements(v_lines) as t(value) order by (t.value->>'product_id')::bigint loop
    select stock into v_avail from public.product_internal where product_id = (v_item->>'product_id')::bigint for update;
    if coalesce(v_avail, 0) < (v_item->>'qty')::integer then
      raise exception 'Stok % tidak mencukupi (tersisa %) [pid=%;avail=%]', v_item->>'name', coalesce(v_avail, 0), v_item->>'product_id', coalesce(v_avail, 0)
        using errcode = 'PS001';
    end if;
  end loop;

  insert into public.store_orders (
    ref, user_id, customer_name, phone, email, province, city, district, village, postal_code, address, courier_note,
    delivery_type, delivery_date, delivery_slot, payment_method, subtotal, shipping_fee, total, status, reserved_until
  )
  values (
    'PSR-' || to_char(v_today, 'YYYY-MMDD') || '-' || lpad(nextval('public.store_order_seq')::text, 3, '0'),
    p_user_id,
    trim(p_customer->>'name'),
    p_customer->>'phone',
    nullif(trim(coalesce(p_customer->>'email','')), ''),
    p_customer->>'province',
    p_customer->>'city',
    p_customer->>'district',
    p_customer->>'village',
    p_customer->>'postalCode',
    trim(p_customer->>'address'),
    nullif(trim(coalesce(p_customer->>'note','')), ''),
    p_delivery->>'type',
    (p_delivery->>'date')::date,
    p_delivery->>'slot',
    p_payment,
    v_subtotal,
    p_shipping_fee,
    v_subtotal + p_shipping_fee,
    case when p_payment = 'cod' then 'Perlu diproses' else 'Menunggu pembayaran' end,
    case when p_payment = 'cod' then null else now() + interval '24 hours' end
  )
  returning * into v_order;

  insert into public.store_order_items (order_id, product_id, product_name, unit, unit_price, qty, line_total)
  select v_order.id, (l->>'product_id')::bigint, l->>'name', l->>'unit', (l->>'unit_price')::integer, (l->>'qty')::integer,
         (l->>'unit_price')::integer * (l->>'qty')::integer
  from jsonb_array_elements(v_lines) l;

  for v_item in select t.value from jsonb_array_elements(v_lines) as t(value) order by (t.value->>'product_id')::bigint loop
    perform public._move_stock((v_item->>'product_id')::bigint, -(v_item->>'qty')::integer, 'order', v_order.ref, null, null);
  end loop;

  perform public.write_audit(p_user_id, 'store_order.create', 'store_order', v_order.ref, jsonb_build_object('total', v_order.total, 'user_id', p_user_id));

  return jsonb_build_object(
    'ref', v_order.ref,
    'subtotal', v_order.subtotal,
    'shippingFee', v_order.shipping_fee,
    'total', v_order.total,
    'reservedUntil', v_order.reserved_until,
    'items', (
      select jsonb_agg(
        jsonb_build_object(
          'id', (l->>'product_id')::bigint,
          'name', l->>'name',
          'unit', l->>'unit',
          'unitPrice', (l->>'unit_price')::integer,
          'qty', (l->>'qty')::integer,
          'lineTotal', (l->>'unit_price')::integer * (l->>'qty')::integer
        )
      ) from jsonb_array_elements(v_lines) l
    )
  );
end $$;

revoke all on function public.create_store_order(jsonb, jsonb, text, jsonb, integer, uuid) from public, anon, authenticated;
grant execute on function public.create_store_order(jsonb, jsonb, text, jsonb, integer, uuid) to project_admin;
