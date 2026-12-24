-- Rename storefront categories 'Telur & Susu' -> 'Protein' and 'Frozen & Olahan' -> 'Frozen'

update public.categories
set name = 'Protein',
    slug = 'protein',
    description = 'Telur, susu, dan pilihan sumber protein harian keluarga.'
where slug = 'telur-susu';

update public.categories
set name = 'Frozen',
    slug = 'frozen',
    description = 'Pilihan makanan beku praktis untuk stok di rumah.'
where slug = 'frozen-olahan';
