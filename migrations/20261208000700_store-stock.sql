-- B2C stock: atomic reservation at checkout, release on cancel/expiry, immutable ledger.
-- Strict by default: a product with no stock set is treated as 0 (cannot be sold) until staff set it.

alter table public.store_orders add column reserved_until timestamptz;   -- set for unpaid online-payment orders

-- Every product has an inventory row; new products get one automatically (stock 0).
insert into public.product_internal (product_id, stock)
select p.id, 0 from public.products p where not exists (select 1 from public.product_internal i where i.product_id = p.id);

create or replace function public.ensure_product_internal() returns trigger language plpgsql as $$
begin insert into public.product_internal (product_id) values (new.id) on conflict do nothing; return new; end $$;
create trigger products_ensure_internal after insert on public.products for each row execute function public.ensure_product_internal();

create table public.stock_movements (
  id bigint primary key generated always as identity,
  product_id bigint not null references public.products(id),
  delta integer not null check (delta <> 0),
  reason text not null check (reason in ('order','cancel','expire','adjust')),
  ref text,                       -- store order ref for order/cancel/expire
  note text,
  actor_id uuid,
  at timestamptz not null default now()
);
-- A given order can reserve and release each product at most once per reason (idempotency guard).
create unique index stock_movements_once on public.stock_movements (ref, product_id, reason) where ref is not null;
create index stock_movements_product_idx on public.stock_movements (product_id, at desc);
create trigger stock_movements_append_only before update or delete on public.stock_movements
  for each row execute function public.audit_logs_immutable();

alter table public.stock_movements enable row level security;
revoke all on public.stock_movements from anon, authenticated;
grant select on public.stock_movements to authenticated;
create policy stock_movements_read on public.stock_movements for select to authenticated using (public.has_perm('inventory:read'));

-- Public availability, capped at 99 (max cart quantity). Never exposes cost, wholesale price or exact surplus.
create or replace function public.storefront_stock() returns table (product_id bigint, available integer)
language sql stable security definer set search_path = public, pg_temp as $$
  select p.id, least(greatest(coalesce(i.stock, 0), 0), 99)
  from public.products p left join public.product_internal i on i.product_id = p.id
  where p.active and p.storefront_visible $$;
revoke all on function public.storefront_stock() from public;
grant execute on function public.storefront_stock() to anon, authenticated, project_admin;

-- Internal: move stock and write the ledger. Returns the new level, or NULL when it would go negative.
create or replace function public._move_stock(p_product bigint, p_delta integer, p_reason text, p_ref text, p_note text, p_actor uuid)
returns integer language plpgsql security definer set search_path = public, pg_temp as $$
declare v_left integer;
begin
  insert into public.product_internal (product_id) values (p_product) on conflict do nothing;
  update public.product_internal set stock = stock + p_delta where product_id = p_product and stock + p_delta >= 0 returning stock into v_left;
  if not found then return null; end if;
  insert into public.stock_movements (product_id, delta, reason, ref, note, actor_id) values (p_product, p_delta, p_reason, p_ref, p_note, p_actor);
  return v_left;
end $$;

-- Internal: cancel an order and put its stock back. Idempotent through status + the ledger unique index.
create or replace function public._release_store_order(p_order uuid, p_reason text, p_actor uuid, p_note text)
returns boolean language plpgsql security definer set search_path = public, pg_temp as $$
declare v_o public.store_orders; v_i record;
begin
  select * into v_o from public.store_orders where id = p_order for update;
  if not found or v_o.status in ('Dibatalkan','Dalam pengiriman','Selesai') then return false; end if;
  for v_i in select product_id, qty from public.store_order_items where order_id = p_order order by product_id loop
    perform public._move_stock(v_i.product_id, v_i.qty, p_reason, v_o.ref, p_note, p_actor);
  end loop;
  update public.store_orders set status = 'Dibatalkan', reserved_until = null where id = p_order;
  return true;
end $$;

-- Releases stock held by unpaid orders whose payment window has passed. Safe to call any time / from a scheduler.
create or replace function public.expire_store_reservations() returns integer
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_id uuid; v_n integer := 0;
begin
  for v_id in select id from public.store_orders
     where status = 'Menunggu pembayaran' and reserved_until is not null and reserved_until < now()
     order by reserved_until limit 100 for update skip locked loop
    if public._release_store_order(v_id, 'expire', null, 'Batas waktu pembayaran habis') then
      v_n := v_n + 1;
      perform public.write_audit(null, 'store_order.expire', 'store_order', (select ref from public.store_orders where id = v_id), '{}'::jsonb);
    end if;
  end loop;
  return v_n;
end $$;

-- Checkout: price from DB, lock + check + decrement stock, create order. All-or-nothing.
create or replace function public.create_store_order(
  p_customer jsonb, p_delivery jsonb, p_payment text, p_items jsonb, p_shipping_fee integer
) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_item jsonb; v_prod public.products; v_qty integer; v_avail integer;
  v_subtotal integer := 0; v_order public.store_orders;
  v_lines jsonb := '[]'::jsonb; v_seen bigint[] := '{}';
  v_today date := (now() at time zone 'Asia/Jakarta')::date;
begin
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then raise exception 'Keranjang kosong' using errcode = '22023'; end if;
  if p_shipping_fee < 0 then raise exception 'Ongkir tidak valid' using errcode = '22023'; end if;

  perform public.expire_store_reservations();      -- free stale holds before checking availability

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

  -- Lock inventory rows in id order (no deadlocks between concurrent checkouts), then verify every line.
  for v_item in select t.value from jsonb_array_elements(v_lines) as t(value) order by (t.value->>'product_id')::bigint loop
    select stock into v_avail from public.product_internal where product_id = (v_item->>'product_id')::bigint for update;
    if coalesce(v_avail, 0) < (v_item->>'qty')::integer then
      raise exception 'Stok % tidak mencukupi (tersisa %) [pid=%;avail=%]', v_item->>'name', coalesce(v_avail, 0), v_item->>'product_id', coalesce(v_avail, 0)
        using errcode = 'PS001';
    end if;
  end loop;

  insert into public.store_orders (ref, customer_name, phone, email, province, city, district, village, postal_code, address, courier_note,
      delivery_type, delivery_date, delivery_slot, payment_method, subtotal, shipping_fee, total, status, reserved_until)
  values ('PSR-' || to_char(v_today, 'YYYY-MMDD') || '-' || lpad(nextval('public.store_order_seq')::text, 3, '0'),
      trim(p_customer->>'name'), p_customer->>'phone', nullif(trim(coalesce(p_customer->>'email','')), ''),
      p_customer->>'province', p_customer->>'city', p_customer->>'district', p_customer->>'village', p_customer->>'postalCode',
      trim(p_customer->>'address'), nullif(trim(coalesce(p_customer->>'note','')), ''),
      p_delivery->>'type', (p_delivery->>'date')::date, p_delivery->>'slot', p_payment,
      v_subtotal, p_shipping_fee, v_subtotal + p_shipping_fee,
      case when p_payment = 'cod' then 'Perlu diproses' else 'Menunggu pembayaran' end,
      case when p_payment = 'cod' then null else now() + interval '24 hours' end)
  returning * into v_order;

  insert into public.store_order_items (order_id, product_id, product_name, unit, unit_price, qty, line_total)
  select v_order.id, (l->>'product_id')::bigint, l->>'name', l->>'unit', (l->>'unit_price')::integer, (l->>'qty')::integer,
         (l->>'unit_price')::integer * (l->>'qty')::integer
  from jsonb_array_elements(v_lines) l;

  for v_item in select t.value from jsonb_array_elements(v_lines) as t(value) order by (t.value->>'product_id')::bigint loop
    perform public._move_stock((v_item->>'product_id')::bigint, -(v_item->>'qty')::integer, 'order', v_order.ref, null, null);
  end loop;

  perform public.write_audit(null, 'store_order.create', 'store_order', v_order.ref, jsonb_build_object('total', v_order.total));
  return jsonb_build_object('ref', v_order.ref, 'subtotal', v_order.subtotal, 'shippingFee', v_order.shipping_fee, 'total', v_order.total,
                            'reservedUntil', v_order.reserved_until,
                            'items', (select jsonb_agg(jsonb_build_object('id', (l->>'product_id')::bigint, 'name', l->>'name', 'unit', l->>'unit',
                                       'unitPrice', (l->>'unit_price')::integer, 'qty', (l->>'qty')::integer,
                                       'lineTotal', (l->>'unit_price')::integer * (l->>'qty')::integer)) from jsonb_array_elements(v_lines) l));
end $$;

create or replace function public.mark_store_order_paid(p_actor uuid, p_ref text)
returns public.store_orders language plpgsql security definer set search_path = public, pg_temp as $$
declare v_o public.store_orders;
begin
  perform public._require_perm(p_actor, 'invoice:issue');
  select * into v_o from public.store_orders where ref = p_ref for update;
  if not found then raise exception 'Pesanan % tidak ditemukan', p_ref using errcode = 'P0002'; end if;
  if v_o.status = 'Dibatalkan' then raise exception 'Pesanan sudah dibatalkan (batas waktu habis atau dibatalkan staf); stok sudah dikembalikan' using errcode = 'P0001'; end if;
  if v_o.status <> 'Menunggu pembayaran' then raise exception 'Pesanan tidak sedang menunggu pembayaran (status: %)', v_o.status using errcode = 'P0001'; end if;
  update public.store_orders set status = 'Perlu diproses', reserved_until = null where id = v_o.id returning * into v_o;
  perform public.write_audit(p_actor, 'store_order.paid', 'store_order', v_o.ref, '{}'::jsonb);
  return v_o;
end $$;

create or replace function public.cancel_store_order(p_actor uuid, p_ref text, p_reason text)
returns public.store_orders language plpgsql security definer set search_path = public, pg_temp as $$
declare v_o public.store_orders;
begin
  perform public._require_perm(p_actor, 'order:confirm');
  if length(trim(coalesce(p_reason, ''))) < 3 or length(p_reason) > 200 then raise exception 'Alasan pembatalan wajib diisi (3–200 karakter)' using errcode = '22023'; end if;
  select * into v_o from public.store_orders where ref = p_ref for update;
  if not found then raise exception 'Pesanan % tidak ditemukan', p_ref using errcode = 'P0002'; end if;
  if v_o.status = 'Dibatalkan' then raise exception 'Pesanan sudah dibatalkan' using errcode = 'P0001'; end if;
  if v_o.status in ('Dalam pengiriman','Selesai') then raise exception 'Pesanan sudah dikirim/selesai dan tidak dapat dibatalkan' using errcode = 'P0001'; end if;
  perform public._release_store_order(v_o.id, 'cancel', p_actor, trim(p_reason));
  select * into v_o from public.store_orders where id = v_o.id;
  perform public.write_audit(p_actor, 'store_order.cancel', 'store_order', v_o.ref, jsonb_build_object('reason', trim(p_reason)));
  return v_o;
end $$;

create or replace function public.adjust_stock(p_actor uuid, p_product_id bigint, p_delta integer, p_note text)
returns integer language plpgsql security definer set search_path = public, pg_temp as $$
declare v_new integer;
begin
  perform public._require_perm(p_actor, 'inventory:manage');
  if p_delta is null or p_delta = 0 or abs(p_delta) > 100000 then raise exception 'Perubahan stok tidak valid' using errcode = '22023'; end if;
  if length(trim(coalesce(p_note, ''))) < 3 or length(p_note) > 200 then raise exception 'Catatan penyesuaian wajib diisi (3–200 karakter)' using errcode = '22023'; end if;
  if not exists (select 1 from public.products where id = p_product_id) then raise exception 'Produk tidak ditemukan' using errcode = 'P0002'; end if;
  v_new := public._move_stock(p_product_id, p_delta, 'adjust', null, trim(p_note), p_actor);
  if v_new is null then raise exception 'Stok tidak boleh menjadi negatif' using errcode = 'P0001'; end if;
  perform public.write_audit(p_actor, 'stock.adjust', 'product', p_product_id::text, jsonb_build_object('delta', p_delta, 'note', trim(p_note), 'stock', v_new));
  return v_new;
end $$;

revoke all on function public._move_stock(bigint, integer, text, text, text, uuid), public._release_store_order(uuid, text, uuid, text),
  public.expire_store_reservations(), public.create_store_order(jsonb, jsonb, text, jsonb, integer),
  public.mark_store_order_paid(uuid, text), public.cancel_store_order(uuid, text, text), public.adjust_stock(uuid, bigint, integer, text)
  from public, anon, authenticated;
grant execute on function public._move_stock(bigint, integer, text, text, text, uuid), public._release_store_order(uuid, text, uuid, text),
  public.expire_store_reservations(), public.create_store_order(jsonb, jsonb, text, jsonb, integer),
  public.mark_store_order_paid(uuid, text), public.cancel_store_order(uuid, text, text), public.adjust_stock(uuid, bigint, integer, text)
  to project_admin;
