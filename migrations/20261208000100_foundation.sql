-- PASARI foundation: identity helper, staff roles, permission matrix, audit log.
-- Conventions: RLS on every table; clients (anon/authenticated) are READ-ONLY on domain
-- tables; all writes go through server actions that use the project API key (project_admin).

-- Works whether auth.uid() returns uuid or text.
create or replace function public.current_uid() returns uuid
language sql stable
as $$ select nullif(auth.uid()::text, '')::uuid $$;

create table public.staff_profiles (
  user_id uuid primary key,
  email text not null unique,
  full_name text not null,
  role text not null check (role in ('admin','sales_manager','sales_rep','pricing_manager','finance_manager','viewer')),
  branch text not null default 'Head Office · Jakarta',
  status text not null default 'active' check (status in ('active','invited','disabled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.role_permissions (
  role text not null check (role in ('admin','sales_manager','sales_rep','pricing_manager','finance_manager','viewer')),
  permission text not null,
  primary key (role, permission)
);

-- GENERATED from lib/rbac.ts by scripts/gen-role-permissions.mjs (tests/migration-sync.test.mjs keeps it in sync)
insert into public.role_permissions (role, permission) values
  ('admin', 'dashboard:read'),
  ('admin', 'analytics:read'),
  ('admin', 'activity:read'),
  ('admin', 'orders:read'),
  ('admin', 'quote:create'),
  ('admin', 'order:confirm'),
  ('admin', 'checkout:use'),
  ('admin', 'products:read'),
  ('admin', 'products:manage'),
  ('admin', 'catalog:manage'),
  ('admin', 'price:read'),
  ('admin', 'price:manage'),
  ('admin', 'price:approve'),
  ('admin', 'customers:read'),
  ('admin', 'customers:manage'),
  ('admin', 'inventory:read'),
  ('admin', 'inventory:manage'),
  ('admin', 'delivery:manage'),
  ('admin', 'finance:read'),
  ('admin', 'receivables:manage'),
  ('admin', 'invoice:read'),
  ('admin', 'invoice:issue'),
  ('admin', 'documents:read'),
  ('admin', 'documents:manage'),
  ('admin', 'reports:read'),
  ('admin', 'users:manage'),
  ('admin', 'settings:manage'),
  ('admin', 'export:run'),
  ('sales_manager', 'dashboard:read'),
  ('sales_manager', 'analytics:read'),
  ('sales_manager', 'activity:read'),
  ('sales_manager', 'orders:read'),
  ('sales_manager', 'quote:create'),
  ('sales_manager', 'order:confirm'),
  ('sales_manager', 'checkout:use'),
  ('sales_manager', 'products:read'),
  ('sales_manager', 'catalog:manage'),
  ('sales_manager', 'customers:read'),
  ('sales_manager', 'customers:manage'),
  ('sales_manager', 'inventory:read'),
  ('sales_manager', 'delivery:manage'),
  ('sales_manager', 'documents:read'),
  ('sales_manager', 'documents:manage'),
  ('sales_manager', 'reports:read'),
  ('sales_manager', 'export:run'),
  ('sales_rep', 'dashboard:read'),
  ('sales_rep', 'orders:read'),
  ('sales_rep', 'quote:create'),
  ('sales_rep', 'order:confirm'),
  ('sales_rep', 'checkout:use'),
  ('sales_rep', 'products:read'),
  ('sales_rep', 'customers:read'),
  ('sales_rep', 'inventory:read'),
  ('sales_rep', 'delivery:manage'),
  ('sales_rep', 'documents:read'),
  ('sales_rep', 'documents:manage'),
  ('pricing_manager', 'dashboard:read'),
  ('pricing_manager', 'analytics:read'),
  ('pricing_manager', 'activity:read'),
  ('pricing_manager', 'products:read'),
  ('pricing_manager', 'products:manage'),
  ('pricing_manager', 'catalog:manage'),
  ('pricing_manager', 'price:read'),
  ('pricing_manager', 'price:manage'),
  ('pricing_manager', 'customers:read'),
  ('pricing_manager', 'inventory:read'),
  ('pricing_manager', 'documents:read'),
  ('pricing_manager', 'reports:read'),
  ('pricing_manager', 'export:run'),
  ('finance_manager', 'dashboard:read'),
  ('finance_manager', 'analytics:read'),
  ('finance_manager', 'activity:read'),
  ('finance_manager', 'orders:read'),
  ('finance_manager', 'price:read'),
  ('finance_manager', 'price:approve'),
  ('finance_manager', 'customers:read'),
  ('finance_manager', 'finance:read'),
  ('finance_manager', 'receivables:manage'),
  ('finance_manager', 'invoice:read'),
  ('finance_manager', 'invoice:issue'),
  ('finance_manager', 'documents:read'),
  ('finance_manager', 'documents:manage'),
  ('finance_manager', 'reports:read'),
  ('finance_manager', 'export:run'),
  ('viewer', 'dashboard:read'),
  ('viewer', 'analytics:read'),
  ('viewer', 'activity:read'),
  ('viewer', 'orders:read'),
  ('viewer', 'products:read'),
  ('viewer', 'price:read'),
  ('viewer', 'customers:read'),
  ('viewer', 'inventory:read'),
  ('viewer', 'finance:read'),
  ('viewer', 'invoice:read'),
  ('viewer', 'documents:read'),
  ('viewer', 'reports:read')
on conflict do nothing;

create or replace function public.staff_role() returns text
language sql stable security definer set search_path = public, pg_temp
as $$ select role from public.staff_profiles where user_id = public.current_uid() and status = 'active' $$;

create or replace function public.has_perm(p text) returns boolean
language sql stable security definer set search_path = public, pg_temp
as $$ select coalesce((select true from public.role_permissions rp where rp.role = public.staff_role() and rp.permission = p limit 1), false) $$;

revoke all on function public.current_uid(), public.staff_role(), public.has_perm(text) from public;
grant execute on function public.current_uid(), public.staff_role(), public.has_perm(text) to anon, authenticated, project_admin;

-- Never leave the system without an active Super Admin.
create or replace function public.guard_last_admin() returns trigger
language plpgsql security definer set search_path = public, pg_temp
as $$
begin
  if old.role = 'admin' and old.status = 'active'
     and (tg_op = 'DELETE' or new.role <> 'admin' or new.status <> 'active') then
    if not exists (select 1 from public.staff_profiles s where s.role = 'admin' and s.status = 'active' and s.user_id <> old.user_id) then
      raise exception 'Super Admin aktif terakhir tidak dapat dinonaktifkan, diubah, atau dihapus' using errcode = 'P0001';
    end if;
  end if;
  return coalesce(new, old);
end $$;
create trigger staff_profiles_guard_last_admin before update or delete on public.staff_profiles
  for each row execute function public.guard_last_admin();

create table public.audit_logs (
  id bigint primary key generated always as identity,
  at timestamptz not null default now(),
  actor_id uuid,
  actor_role text,
  action text not null,
  entity text not null,
  entity_id text,
  detail jsonb not null default '{}'::jsonb
);
create index audit_logs_at_idx on public.audit_logs (at desc);

create or replace function public.audit_logs_immutable() returns trigger language plpgsql as $$
begin raise exception 'audit_logs bersifat append-only' using errcode = 'P0001'; end $$;
create trigger audit_logs_no_update before update or delete on public.audit_logs
  for each row execute function public.audit_logs_immutable();

-- Internal helper used by RPCs only.
create or replace function public.write_audit(p_actor uuid, p_action text, p_entity text, p_entity_id text, p_detail jsonb default '{}'::jsonb)
returns void language sql security definer set search_path = public, pg_temp
as $$ insert into public.audit_logs (actor_id, actor_role, action, entity, entity_id, detail)
   values (p_actor, (select role from public.staff_profiles where user_id = p_actor), p_action, p_entity, p_entity_id, coalesce(p_detail,'{}'::jsonb)) $$;
revoke all on function public.write_audit(uuid, text, text, text, jsonb) from public, anon, authenticated;
grant execute on function public.write_audit(uuid, text, text, text, jsonb) to project_admin;

-- RLS
alter table public.staff_profiles enable row level security;
alter table public.role_permissions enable row level security;
alter table public.audit_logs enable row level security;

revoke all on public.staff_profiles, public.role_permissions, public.audit_logs from anon, authenticated;
grant select on public.staff_profiles, public.role_permissions, public.audit_logs to authenticated;

create policy staff_profiles_read on public.staff_profiles for select to authenticated
  using (user_id = (select public.current_uid()) or public.has_perm('users:manage'));
create policy role_permissions_read on public.role_permissions for select to authenticated using (true);
create policy audit_logs_read on public.audit_logs for select to authenticated using (public.has_perm('settings:manage'));
