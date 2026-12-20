-- Product reviews for B2C storefront (/produk/[slug]).
-- Public can read reviews; writes go through project_admin RPC with server-side validation.

create table public.product_reviews (
  id bigint primary key generated always as identity,
  product_id bigint not null references public.products(id) on delete cascade,
  author_name text not null check (length(trim(author_name)) between 2 and 60),
  rating integer not null check (rating between 1 and 5),
  comment text not null check (length(trim(comment)) between 5 and 600),
  verified boolean not null default false,
  created_at timestamptz not null default now()
);

create index product_reviews_product_idx on public.product_reviews (product_id, created_at desc);

alter table public.product_reviews enable row level security;
revoke all on public.product_reviews from anon, authenticated;
grant select on public.product_reviews to anon, authenticated;
create policy product_reviews_read on public.product_reviews for select to anon, authenticated using (true);

create or replace function public.create_product_review(
  p_product_id bigint, p_author_name text, p_rating integer, p_comment text
) returns public.product_reviews
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_name text := trim(coalesce(p_author_name, ''));
  v_comment text := trim(coalesce(p_comment, ''));
  v_row public.product_reviews;
begin
  if not exists (select 1 from public.products where id = p_product_id and active = true and storefront_visible = true) then
    raise exception 'Produk tidak ditemukan' using errcode = 'P0002';
  end if;
  if length(v_name) < 2 or length(v_name) > 60 then
    raise exception 'Nama pengulas harus 2–60 karakter' using errcode = '22023';
  end if;
  if p_rating is null or p_rating < 1 or p_rating > 5 then
    raise exception 'Rating harus antara 1 sampai 5' using errcode = '22023';
  end if;
  if length(v_comment) < 5 or length(v_comment) > 600 then
    raise exception 'Ulasan harus 5–600 karakter' using errcode = '22023';
  end if;

  insert into public.product_reviews (product_id, author_name, rating, comment, verified)
  values (p_product_id, v_name, p_rating, v_comment, false)
  returning * into v_row;

  return v_row;
end $$;

revoke all on function public.create_product_review(bigint, text, integer, text) from public, anon, authenticated;
grant execute on function public.create_product_review(bigint, text, integer, text) to project_admin;
