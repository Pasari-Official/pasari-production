-- B2B quotation -> sales order -> invoice chain. Snapshots are immutable jsonb copies.
-- Writes happen only through RPCs callable by project_admin (server actions re-price server-side first).

create sequence public.quote_seq;
create sequence public.sales_order_seq;
create sequence public.invoice_seq;

create table public.quotes (
  id text primary key,
  customer_id bigint not null references public.customers(id),
  status text not null check (status in ('Issued','Accepted','Rejected','Expired')),
  valid_until date not null,
  price_book_version text not null,
  snapshot jsonb not null,
  subtotal bigint not null check (subtotal > 0),
  created_by uuid not null,
  created_at timestamptz not null default now()
);

create table public.sales_orders (
  id text primary key,
  quote_id text not null unique references public.quotes(id),   -- one order per quotation
  customer_id bigint not null references public.customers(id),
  status text not null check (status in ('Confirmed','Processing','Cancelled')),
  confirmed_at timestamptz not null,
  snapshot jsonb not null,
  subtotal bigint not null check (subtotal > 0),
  created_by uuid not null
);

create table public.invoices (
  id text primary key,
  order_id text not null unique references public.sales_orders(id),  -- one invoice per order
  customer_id bigint not null references public.customers(id),
  status text not null check (status in ('Issued','Paid','Void')),
  issued_at date not null,
  due_at date not null check (due_at >= issued_at),
  snapshot jsonb not null,
  subtotal bigint not null check (subtotal > 0),
  created_by uuid not null
);

create or replace function public.immutable_snapshot() returns trigger language plpgsql as $$
begin
  if new.snapshot is distinct from old.snapshot or new.subtotal is distinct from old.subtotal then
    raise exception 'Snapshot harga dokumen tidak dapat diubah' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger quotes_snapshot_immutable before update on public.quotes for each row execute function public.immutable_snapshot();
create trigger sales_orders_snapshot_immutable before update on public.sales_orders for each row execute function public.immutable_snapshot();
create trigger invoices_snapshot_immutable before update on public.invoices for each row execute function public.immutable_snapshot();

alter table public.quotes enable row level security;
alter table public.sales_orders enable row level security;
alter table public.invoices enable row level security;
revoke all on public.quotes, public.sales_orders, public.invoices from anon, authenticated;
revoke all on sequence public.quote_seq, public.sales_order_seq, public.invoice_seq from anon, authenticated;
grant select on public.quotes, public.sales_orders, public.invoices to authenticated;
create policy quotes_read on public.quotes for select to authenticated using (public.has_perm('orders:read'));
create policy sales_orders_read on public.sales_orders for select to authenticated using (public.has_perm('orders:read'));
create policy invoices_read on public.invoices for select to authenticated using (public.has_perm('invoice:read'));

create or replace function public._require_perm(p_actor uuid, p_perm text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_role text;
begin
  select role into v_role from public.staff_profiles where user_id = p_actor and status = 'active';
  if v_role is null or not exists (select 1 from public.role_permissions where role = v_role and permission = p_perm) then
    raise exception 'Peran tidak memiliki izin %', p_perm using errcode = '42501';
  end if;
end $$;
revoke all on function public._require_perm(uuid, text) from public, anon, authenticated;
grant execute on function public._require_perm(uuid, text) to project_admin;

create or replace function public.issue_quote(p_actor uuid, p_customer_code text, p_snapshot jsonb, p_valid_until date)
returns public.quotes language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_customer public.customers;
  v_line jsonb;
  v_sum bigint := 0;
  v_cost integer;
  v_q public.quotes;
  v_today date := (now() at time zone 'Asia/Jakarta')::date;
begin
  perform public._require_perm(p_actor, 'quote:create');
  select * into v_customer from public.customers where code = p_customer_code;
  if not found then raise exception 'Pelanggan % tidak ditemukan', p_customer_code using errcode = 'P0002'; end if;
  if v_customer.status = 'Nonaktif' then raise exception 'Pelanggan nonaktif' using errcode = 'P0001'; end if;
  if p_snapshot->>'customer' is distinct from v_customer.name then raise exception 'Snapshot tidak sesuai dengan pelanggan' using errcode = '22023'; end if;
  if jsonb_typeof(p_snapshot->'lines') <> 'array' or jsonb_array_length(p_snapshot->'lines') = 0 then raise exception 'Keranjang kosong' using errcode = '22023'; end if;
  if p_valid_until < v_today then raise exception 'Masa berlaku quotation tidak boleh sebelum hari ini' using errcode = '22023'; end if;

  for v_line in select * from jsonb_array_elements(p_snapshot->'lines') loop
    if (v_line->>'qty')::numeric <= 0 or (v_line->>'qty')::numeric <> trunc((v_line->>'qty')::numeric) then raise exception 'Kuantitas % tidak valid', v_line->>'sku' using errcode = '22023'; end if;
    if (v_line->>'unitPrice')::numeric <= 0 then raise exception 'Harga % tidak valid', v_line->>'sku' using errcode = '22023'; end if;
    select pi.cost into v_cost from public.products p left join public.product_internal pi on pi.product_id = p.id where p.sku = v_line->>'sku';
    if not exists (select 1 from public.products where sku = v_line->>'sku') then raise exception 'SKU % tidak ditemukan', v_line->>'sku' using errcode = 'P0002'; end if;
    if v_cost is not null and ((v_line->>'unitPrice')::numeric - v_cost) / (v_line->>'unitPrice')::numeric * 100 < 8 then
      raise exception 'Margin % di bawah batas minimum 8%%', v_line->>'sku' using errcode = '23514';
    end if;
    v_sum := v_sum + ((v_line->>'qty')::bigint * (v_line->>'unitPrice')::bigint);
  end loop;
  if v_sum <> (p_snapshot->>'subtotal')::bigint then raise exception 'Subtotal snapshot tidak cocok dengan baris' using errcode = '22023'; end if;

  insert into public.quotes (id, customer_id, status, valid_until, price_book_version, snapshot, subtotal, created_by)
  values ('QT/PAS/' || to_char(v_today, 'YYYY') || '/' || lpad(nextval('public.quote_seq')::text, 5, '0'),
          v_customer.id, 'Issued', p_valid_until, coalesce(p_snapshot->>'priceBookVersion', ''), p_snapshot, v_sum, p_actor)
  returning * into v_q;
  perform public.write_audit(p_actor, 'quote.issue', 'quote', v_q.id, jsonb_build_object('customer', v_customer.code, 'subtotal', v_sum));
  return v_q;
end $$;

create or replace function public.accept_quote(p_actor uuid, p_quote_id text)
returns public.sales_orders language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_q public.quotes; v_o public.sales_orders;
  v_today date := (now() at time zone 'Asia/Jakarta')::date;
begin
  perform public._require_perm(p_actor, 'order:confirm');
  select * into v_q from public.quotes where id = p_quote_id for update;
  if not found then raise exception 'Quotation % tidak ditemukan', p_quote_id using errcode = 'P0002'; end if;
  if v_q.status <> 'Issued' then raise exception 'Hanya quotation berstatus Issued yang dapat dikonfirmasi' using errcode = 'P0001'; end if;
  if v_today > v_q.valid_until then raise exception 'Quotation sudah kedaluwarsa' using errcode = 'P0001'; end if;
  insert into public.sales_orders (id, quote_id, customer_id, status, confirmed_at, snapshot, subtotal, created_by)
  values ('SO/PAS/' || to_char(v_today, 'YYYY') || '/' || lpad(nextval('public.sales_order_seq')::text, 5, '0'),
          v_q.id, v_q.customer_id, 'Confirmed', now(), v_q.snapshot, v_q.subtotal, p_actor)
  returning * into v_o;
  update public.quotes set status = 'Accepted' where id = v_q.id;
  update public.customers set orders_count = orders_count + 1 where id = v_q.customer_id;
  perform public.write_audit(p_actor, 'order.confirm', 'sales_order', v_o.id, jsonb_build_object('quote', v_q.id, 'subtotal', v_o.subtotal));
  return v_o;
end $$;

create or replace function public.issue_invoice(p_actor uuid, p_order_id text, p_due_at date)
returns public.invoices language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_o public.sales_orders; v_i public.invoices;
  v_today date := (now() at time zone 'Asia/Jakarta')::date;
begin
  perform public._require_perm(p_actor, 'invoice:issue');
  select * into v_o from public.sales_orders where id = p_order_id for update;
  if not found then raise exception 'Order % tidak ditemukan', p_order_id using errcode = 'P0002'; end if;
  if v_o.status not in ('Confirmed','Processing') then raise exception 'Invoice hanya dapat dibuat dari order terkonfirmasi' using errcode = 'P0001'; end if;
  if p_due_at < v_today then raise exception 'Tanggal jatuh tempo tidak boleh sebelum tanggal invoice' using errcode = '22023'; end if;
  insert into public.invoices (id, order_id, customer_id, status, issued_at, due_at, snapshot, subtotal, created_by)
  values ('INV/PAS/' || to_char(v_today, 'YYYY') || '/' || lpad(nextval('public.invoice_seq')::text, 5, '0'),
          v_o.id, v_o.customer_id, 'Issued', v_today, p_due_at, v_o.snapshot, v_o.subtotal, p_actor)
  returning * into v_i;
  update public.customers set receivable = receivable + v_o.subtotal where id = v_o.customer_id;
  perform public.write_audit(p_actor, 'invoice.issue', 'invoice', v_i.id, jsonb_build_object('order', v_o.id, 'subtotal', v_i.subtotal));
  return v_i;
end $$;

revoke all on function public.issue_quote(uuid, text, jsonb, date), public.accept_quote(uuid, text),
  public.issue_invoice(uuid, text, date) from public, anon, authenticated;
grant execute on function public.issue_quote(uuid, text, jsonb, date), public.accept_quote(uuid, text),
  public.issue_invoice(uuid, text, date) to project_admin;
