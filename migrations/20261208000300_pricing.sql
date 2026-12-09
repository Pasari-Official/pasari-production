-- B2B customers, price book, rules, contract prices and the maker-checker approval workflow.

create table public.customers (
  id bigint primary key generated always as identity,
  code text not null unique,
  name text not null unique,
  type text not null check (type in ('HORECA','Institusi','Grosir','Retail')),
  price_group text not null,
  status text not null default 'Menunggu' check (status in ('Terverifikasi','Menunggu','Nonaktif')),
  credit_limit bigint not null default 0 check (credit_limit >= 0),
  orders_count integer not null default 0,   -- opening balance carried from legacy/mock data
  receivable bigint not null default 0,      -- opening balance carried from legacy/mock data
  created_at timestamptz not null default now()
);

create table public.published_prices (
  sku text primary key references public.products(sku) on update cascade,
  price integer not null check (price > 0),
  published_at timestamptz not null default now(),
  published_by uuid
);

create table public.price_rules (
  id bigint primary key generated always as identity,
  name text not null unique,
  segment text not null,
  basis text not null,
  priority integer not null check (priority > 0),
  valid_from date,
  valid_to date,
  status text not null default 'Draft' check (status in ('Draft','Aktif','Ditolak','Nonaktif')),
  created_by uuid,
  created_at timestamptz not null default now(),
  check (valid_to is null or valid_from is null or valid_to >= valid_from)
);

create table public.volume_rules (
  id bigint primary key generated always as identity,
  sku text not null,                 -- product sku, or '*' for all products
  tiers text not null,
  segment text not null,
  status text not null default 'Draft' check (status in ('Draft','Aktif','Ditolak','Nonaktif')),
  created_by uuid,
  created_at timestamptz not null default now()
);

create table public.contract_prices (
  customer_id bigint not null references public.customers(id) on delete cascade,
  sku text not null references public.products(sku) on update cascade,
  price integer not null check (price > 0),
  valid_from date,
  valid_to date,
  approved_by uuid,
  approved_at timestamptz not null default now(),
  primary key (customer_id, sku)
);

create sequence public.price_change_seq;
create table public.price_change_requests (
  id text primary key default ('APR-' || lpad(nextval('public.price_change_seq')::text, 4, '0')),
  kind text not null check (kind in ('daily_price','contract_price','price_rule','volume_rule')),
  title text not null,
  scope text not null,
  risk text not null default '',
  payload jsonb not null,
  status text not null default 'Menunggu' check (status in ('Menunggu','Disetujui','Ditolak')),
  submitted_by uuid not null,
  submitted_by_name text not null default '',
  submitted_at timestamptz not null default now(),
  decided_by uuid,
  decided_at timestamptz,
  decision_note text,
  version integer not null default 1
);
create index price_change_requests_status_idx on public.price_change_requests (status, submitted_at desc);

-- RLS: staff read; no client writes at all (server actions use project_admin).
alter table public.customers enable row level security;
alter table public.published_prices enable row level security;
alter table public.price_rules enable row level security;
alter table public.volume_rules enable row level security;
alter table public.contract_prices enable row level security;
alter table public.price_change_requests enable row level security;

revoke all on public.customers, public.published_prices, public.price_rules, public.volume_rules,
  public.contract_prices, public.price_change_requests from anon, authenticated;
grant select on public.customers, public.published_prices, public.price_rules, public.volume_rules,
  public.contract_prices, public.price_change_requests to authenticated;
revoke all on sequence public.price_change_seq from anon, authenticated;

create policy customers_read on public.customers for select to authenticated using (public.has_perm('customers:read'));
create policy published_prices_read on public.published_prices for select to authenticated using (public.has_perm('price:read'));
create policy price_rules_read on public.price_rules for select to authenticated using (public.has_perm('price:read'));
create policy volume_rules_read on public.volume_rules for select to authenticated using (public.has_perm('price:read'));
create policy contract_prices_read on public.contract_prices for select to authenticated using (public.has_perm('price:read'));
create policy price_change_requests_read on public.price_change_requests for select to authenticated
  using (public.has_perm('price:read'));

-- Submit a change for approval. Server-side only (project_admin); actor is verified by the caller.
create or replace function public.submit_price_change(
  p_actor uuid, p_kind text, p_title text, p_scope text, p_risk text, p_payload jsonb
) returns public.price_change_requests
language plpgsql security definer set search_path = public, pg_temp
as $$
declare
  v_req public.price_change_requests;
  v_name text;
begin
  if p_actor is null or not exists (select 1 from public.staff_profiles where user_id = p_actor and status = 'active') then
    raise exception 'Aktor tidak valid' using errcode = '42501';
  end if;
  select full_name into v_name from public.staff_profiles where user_id = p_actor;
  insert into public.price_change_requests (kind, title, scope, risk, payload, submitted_by, submitted_by_name)
  values (p_kind, p_title, p_scope, p_risk, p_payload, p_actor, coalesce(v_name, ''))
  returning * into v_req;
  perform public.write_audit(p_actor, 'price_change.submit', 'price_change_request', v_req.id, jsonb_build_object('kind', p_kind, 'scope', p_scope));
  return v_req;
end $$;

-- Maker-checker decision. Applies the approved payload atomically.
create or replace function public.decide_price_change(
  p_actor uuid, p_id text, p_decision text, p_note text default null, p_expected_version integer default null
) returns public.price_change_requests
language plpgsql security definer set search_path = public, pg_temp
as $$
declare
  v_req public.price_change_requests;
  v_role text;
  v_sku text;
  v_price integer;
  v_cost integer;
  v_customer bigint;
begin
  select role into v_role from public.staff_profiles where user_id = p_actor and status = 'active';
  if v_role is null or not exists (select 1 from public.role_permissions where role = v_role and permission = 'price:approve') then
    raise exception 'Peran tidak memiliki izin price:approve' using errcode = '42501';
  end if;
  if p_decision not in ('Disetujui','Ditolak') then
    raise exception 'Keputusan harus Disetujui atau Ditolak' using errcode = '22023';
  end if;

  select * into v_req from public.price_change_requests where id = p_id for update;
  if not found then raise exception 'Permintaan % tidak ditemukan', p_id using errcode = 'P0002'; end if;
  if v_req.status <> 'Menunggu' then raise exception 'Permintaan % sudah diputuskan (%)', p_id, v_req.status using errcode = 'P0001'; end if;
  if p_expected_version is not null and v_req.version <> p_expected_version then
    raise exception 'Versi permintaan sudah berubah, muat ulang data' using errcode = '40001';
  end if;
  if v_req.submitted_by = p_actor then
    raise exception 'Maker-checker: pengaju tidak boleh menyetujui/menolak permintaannya sendiri' using errcode = '42501';
  end if;

  if p_decision = 'Disetujui' then
    if v_req.kind = 'daily_price' then
      for v_sku, v_price in select key, value::integer from jsonb_each_text(v_req.payload->'values') loop
        select pi.cost into v_cost from public.products p join public.product_internal pi on pi.product_id = p.id where p.sku = v_sku;
        if not exists (select 1 from public.products where sku = v_sku) then
          raise exception 'SKU % tidak ditemukan', v_sku using errcode = 'P0002';
        end if;
        if v_cost is not null and v_price < v_cost then
          raise exception 'Harga % berada di bawah harga modal', v_sku using errcode = '23514';
        end if;
        insert into public.published_prices (sku, price, published_at, published_by) values (v_sku, v_price, now(), p_actor)
        on conflict (sku) do update set price = excluded.price, published_at = now(), published_by = p_actor;
      end loop;
    elsif v_req.kind = 'contract_price' then
      select id into v_customer from public.customers where code = v_req.payload->>'customer_code';
      if v_customer is null then raise exception 'Pelanggan kontrak tidak ditemukan' using errcode = 'P0002'; end if;
      v_sku := v_req.payload->>'sku'; v_price := (v_req.payload->>'price')::integer;
      select pi.cost into v_cost from public.products p join public.product_internal pi on pi.product_id = p.id where p.sku = v_sku;
      if v_cost is not null and v_price < v_cost then raise exception 'Harga kontrak % berada di bawah harga modal', v_sku using errcode = '23514'; end if;
      insert into public.contract_prices (customer_id, sku, price, approved_by, approved_at) values (v_customer, v_sku, v_price, p_actor, now())
      on conflict (customer_id, sku) do update set price = excluded.price, approved_by = p_actor, approved_at = now();
    elsif v_req.kind = 'price_rule' then
      update public.price_rules set status = 'Aktif' where id = (v_req.payload->>'rule_id')::bigint and status = 'Draft';
    elsif v_req.kind = 'volume_rule' then
      update public.volume_rules set status = 'Aktif' where id = (v_req.payload->>'rule_id')::bigint and status = 'Draft';
    end if;
  else
    if v_req.kind = 'price_rule' then
      update public.price_rules set status = 'Ditolak' where id = (v_req.payload->>'rule_id')::bigint and status = 'Draft';
    elsif v_req.kind = 'volume_rule' then
      update public.volume_rules set status = 'Ditolak' where id = (v_req.payload->>'rule_id')::bigint and status = 'Draft';
    end if;
  end if;

  update public.price_change_requests
     set status = p_decision, decided_by = p_actor, decided_at = now(), decision_note = p_note, version = version + 1
   where id = p_id returning * into v_req;
  perform public.write_audit(p_actor, 'price_change.' || lower(p_decision), 'price_change_request', p_id, jsonb_build_object('kind', v_req.kind, 'note', p_note));
  return v_req;
end $$;

revoke all on function public.submit_price_change(uuid, text, text, text, text, jsonb),
  public.decide_price_change(uuid, text, text, text, integer) from public, anon, authenticated;
grant execute on function public.submit_price_change(uuid, text, text, text, text, jsonb),
  public.decide_price_change(uuid, text, text, text, integer) to project_admin;
