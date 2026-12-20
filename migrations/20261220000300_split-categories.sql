-- Split Sayur & Buah, unify Daging (ikan, ayam, sapi, bebek), Bumbu (kering, basah), and Sembako.

-- 1. Rename sayur-buah -> sayur
update public.categories
set name = 'Sayur',
    slug = 'sayur',
    icon = '🥬',
    description = 'Sayuran daun, umbi, dan sayur segar pilihan untuk masakan harian.',
    sort_order = 1
where slug = 'sayur-buah';

-- 2. Ensure buah exists as a separate storefront category
insert into public.categories (name, slug, icon, description, storefront_visible, sort_order)
values ('Buah', 'buah', '🍎', 'Buah segar lokal dan impor pilihan untuk camilan dan nutrisi keluarga.', true, 2)
on conflict (slug) do update set
  name = excluded.name,
  icon = excluded.icon,
  description = excluded.description,
  storefront_visible = true,
  sort_order = 2;

-- 3. Rename daging-ayam -> daging (ikan, ayam, sapi, bebek)
update public.categories
set name = 'Daging',
    slug = 'daging',
    icon = '🥩',
    description = 'Pilihan daging segar: ikan, ayam, sapi, dan bebek.',
    sort_order = 3
where slug = 'daging-ayam';

-- 4. Move products from ikan-seafood into daging, then remove redundant ikan-seafood category
update public.products
set category_id = (select id from public.categories where slug = 'daging')
where category_id = (select id from public.categories where slug = 'ikan-seafood');

delete from public.categories where slug = 'ikan-seafood';

-- 5. Rename bumbu-dapur -> bumbu (kering, basah)
update public.categories
set name = 'Bumbu',
    slug = 'bumbu',
    icon = '🌶️',
    description = 'Bumbu kering dan bumbu basah lengkap untuk dapur.',
    sort_order = 4
where slug = 'bumbu-dapur';

-- 6. Rename beras-sembako -> sembako
update public.categories
set name = 'Sembako',
    slug = 'sembako',
    icon = '🌾',
    description = 'Beras, minyak, gula, dan kebutuhan pokok dapur dalam satu tempat.',
    sort_order = 5
where slug = 'beras-sembako';

-- 7. Update sort order of remaining storefront categories
update public.categories set sort_order = 6 where slug = 'telur-susu';
update public.categories set sort_order = 7 where slug = 'frozen-olahan';
update public.categories set sort_order = 8 where slug = 'minuman';

-- 8. Assign fruit products to Buah
update public.products
set category_id = (select id from public.categories where slug = 'buah')
where slug in ('pisang-cavendish', 'jeruk-sunkist');
