-- B2C storefront orders (guest checkout). Prices are computed here from products, never from the browser.

create sequence public.store_order_seq;

create table public.store_orders (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique,
  status text not null default 'Menunggu pembayaran'
    check (status in ('Menunggu pembayaran','Perlu diproses','Diproses','Dalam pengiriman','Selesai','Dibatalkan')),
  customer_name text not null check (length(trim(customer_name)) >= 2),
  phone text not null check (phone ~ '^\+?[0-9]{8,15}$'),
  email text check (email is null or email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  province text not null, city text not null, district text not null, village text not null,
  postal_code text not null check (postal_code ~ '^[0-9]{5}$'),
  address text not null check (length(trim(address)) >= 8),
  courier_note text,
  delivery_type text not null check (delivery_type in ('same-day','scheduled')),
  delivery_date date not null,
  delivery_slot text not null,
  payment_method text not null check (payment_method in ('transfer','qris','ewallet','cod')),
  subtotal integer not null check (subtotal > 0),
  shipping_fee integer not null check (shipping_fee >= 0),
  total integer not null check (total = subtotal + shipping_fee),
  created_at timestamptz not null default now()
);
create index store_orders_created_idx on public.store_orders (created_at desc);

create table public.store_order_items (
  id bigint primary key generated always as identity,
  order_id uuid not null references public.store_orders(id) on delete cascade,
  product_id bigint not null references public.products(id),
  product_name text not null,
  unit text not null,
  unit_price integer not null check (unit_price > 0),
  qty integer not null check (qty between 1 and 99),
  line_total integer not null check (line_total = unit_price * qty),
  unique (order_id, product_id)
);

alter table public.store_orders enable row level security;
alter table public.store_order_items enable row level security;
revoke all on public.store_orders, public.store_order_items from anon, authenticated;
revoke all on sequence public.store_order_seq from anon, authenticated;
grant select on public.store_orders, public.store_order_items to authenticated;
create policy store_orders_read on public.store_orders for select to authenticated using (public.has_perm('orders:read'));
create policy store_order_items_read on public.store_order_items for select to authenticated using (public.has_perm('orders:read'));

-- p_customer: {name, phone, email?, province, city, district, village, postalCode, address, note?}
-- p_delivery: {type, date, slot};  p_items: [{id, qty}]
create or replace function public.create_store_order(
  p_customer jsonb, p_delivery jsonb, p_payment text, p_items jsonb, p_shipping_fee integer
) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_item jsonb; v_prod public.products; v_qty integer;
  v_subtotal integer := 0; v_order public.store_orders;
  v_lines jsonb := '[]'::jsonb; v_seen bigint[] := '{}';
  v_today date := (now() at time zone 'Asia/Jakarta')::date;
begin
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then raise exception 'Keranjang kosong' using errcode = '22023'; end if;
  if p_shipping_fee < 0 then raise exception 'Ongkir tidak valid' using errcode = '22023'; end if;

  -- Validate every line and total it from authoritative prices.
  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_item->>'qty')::integer;
    if v_qty is null or v_qty < 1 or v_qty > 99 then raise exception 'Kuantitas tidak valid' using errcode = '22023'; end if;
    select * into v_prod from public.products where id = (v_item->>'id')::bigint and active and storefront_visible;
    if not found then raise exception 'Produk % tidak tersedia', v_item->>'id' using errcode = 'P0002'; end if;
    if v_prod.id = any(v_seen) then raise exception 'Produk duplikat dalam keranjang' using errcode = '22023'; end if;
    v_seen := v_seen || v_prod.id;
    v_subtotal := v_subtotal + v_prod.price * v_qty;
    v_lines := v_lines || jsonb_build_array(jsonb_build_object('product_id', v_prod.id, 'name', v_prod.name, 'unit', v_prod.unit, 'unit_price', v_prod.price, 'qty', v_qty));
  end loop;

  insert into public.store_orders (ref, customer_name, phone, email, province, city, district, village, postal_code, address, courier_note,
      delivery_type, delivery_date, delivery_slot, payment_method, subtotal, shipping_fee, total, status)
  values ('PSR-' || to_char(v_today, 'YYYY-MMDD') || '-' || lpad(nextval('public.store_order_seq')::text, 3, '0'),
      trim(p_customer->>'name'), p_customer->>'phone', nullif(trim(coalesce(p_customer->>'email','')), ''),
      p_customer->>'province', p_customer->>'city', p_customer->>'district', p_customer->>'village', p_customer->>'postalCode',
      trim(p_customer->>'address'), nullif(trim(coalesce(p_customer->>'note','')), ''),
      p_delivery->>'type', (p_delivery->>'date')::date, p_delivery->>'slot', p_payment,
      v_subtotal, p_shipping_fee, v_subtotal + p_shipping_fee,
      case when p_payment = 'cod' then 'Perlu diproses' else 'Menunggu pembayaran' end)
  returning * into v_order;

  insert into public.store_order_items (order_id, product_id, product_name, unit, unit_price, qty, line_total)
  select v_order.id, (l->>'product_id')::bigint, l->>'name', l->>'unit', (l->>'unit_price')::integer, (l->>'qty')::integer,
         (l->>'unit_price')::integer * (l->>'qty')::integer
  from jsonb_array_elements(v_lines) l;

  perform public.write_audit(null, 'store_order.create', 'store_order', v_order.ref, jsonb_build_object('total', v_order.total));
  return jsonb_build_object('ref', v_order.ref, 'subtotal', v_order.subtotal, 'shippingFee', v_order.shipping_fee, 'total', v_order.total,
                            'items', (select jsonb_agg(jsonb_build_object('id', (l->>'product_id')::bigint, 'name', l->>'name', 'unit', l->>'unit',
                                       'unitPrice', (l->>'unit_price')::integer, 'qty', (l->>'qty')::integer,
                                       'lineTotal', (l->>'unit_price')::integer * (l->>'qty')::integer)) from jsonb_array_elements(v_lines) l));
end $$;

revoke all on function public.create_store_order(jsonb, jsonb, text, jsonb, integer) from public, anon, authenticated;
grant execute on function public.create_store_order(jsonb, jsonb, text, jsonb, integer) to project_admin;
