-- Fase 6: PASARI Business (B2B) Postgres Schema & Tenant Isolation (RLS)

create table if not exists public.businesses (
  id text primary key,
  name text not null,
  legal_name text,
  category text not null,
  npwp text,
  pic_name text not null,
  pic_phone text not null,
  pic_email text not null,
  status text not null default 'pending' check (status in ('pending','needs_revision','approved','rejected')),
  approval_threshold bigint not null default 2500000,
  vat_rate_pct integer not null default 11,
  default_shipping_fee bigint not null default 25000,
  tempo_enabled boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.business_members (
  id text primary key,
  business_id text not null references public.businesses(id) on delete cascade,
  user_id uuid not null,
  name text not null,
  email text not null,
  phone text not null,
  role text not null check (role in ('owner','purchaser','approver','finance')),
  active boolean not null default true,
  unique (business_id, user_id)
);

create table if not exists public.branches (
  id text primary key,
  business_id text not null references public.businesses(id) on delete cascade,
  name text not null,
  address text not null,
  city text not null,
  postal_code text not null,
  pic_name text not null,
  pic_phone text not null,
  is_default boolean not null default false
);

create table if not exists public.b2b_orders (
  id text primary key,
  business_id text not null references public.businesses(id) on delete cascade,
  branch_id text not null references public.branches(id),
  ref text not null unique,
  status text not null check (status in ('draft','pending_approval','submitted','confirmed','packing','shipped','delivered','completed','cancelled')),
  created_by text not null,
  subtotal bigint not null check (subtotal >= 0),
  vat_amount bigint not null check (vat_amount >= 0),
  shipping_fee bigint not null check (shipping_fee >= 0),
  total bigint not null check (total = subtotal + vat_amount + shipping_fee),
  delivery_date date not null,
  delivery_slot text not null,
  payment_method text not null check (payment_method in ('transfer','qris','tempo_7','tempo_14')),
  created_at timestamptz not null default now()
);

create table if not exists public.b2b_order_items (
  id text primary key,
  order_id text not null references public.b2b_orders(id) on delete cascade,
  business_id text not null references public.businesses(id) on delete cascade,
  product_id bigint not null,
  sku text not null,
  product_name text not null,
  unit text not null,
  unit_price bigint not null check (unit_price > 0),
  qty integer not null check (qty > 0),
  line_total bigint not null check (line_total = unit_price * qty)
);

create table if not exists public.b2b_invoices (
  id text primary key,
  business_id text not null references public.businesses(id) on delete cascade,
  order_id text not null references public.b2b_orders(id) on delete cascade,
  invoice_number text not null unique,
  status text not null check (status in ('unpaid','in_review','partial','paid','overdue')),
  subtotal bigint not null,
  vat_amount bigint not null,
  shipping_fee bigint not null,
  total bigint not null,
  paid_amount bigint not null default 0,
  due_date date not null,
  created_at timestamptz not null default now()
);

-- Tenant isolation via RLS: a user can only read rows belonging to a business they are an active member of.
alter table public.businesses enable row level security;
alter table public.business_members enable row level security;
alter table public.branches enable row level security;
alter table public.b2b_orders enable row level security;
alter table public.b2b_order_items enable row level security;
alter table public.b2b_invoices enable row level security;

create or replace function public.is_business_member(p_business_id text)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists (
    select 1 from public.business_members bm
    where bm.business_id = p_business_id
      and bm.user_id = auth.uid()
      and bm.active = true
  );
$$;

create policy biz_member_select_businesses on public.businesses
  for select to authenticated using (public.is_business_member(id));

create policy biz_member_select_branches on public.branches
  for select to authenticated using (public.is_business_member(business_id));

create policy biz_member_select_orders on public.b2b_orders
  for select to authenticated using (public.is_business_member(business_id));

create policy biz_member_select_order_items on public.b2b_order_items
  for select to authenticated using (public.is_business_member(business_id));

create policy biz_member_select_invoices on public.b2b_invoices
  for select to authenticated using (public.is_business_member(business_id));
