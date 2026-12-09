-- DEMO SEED. Storefront catalog comes from lib/data.ts; B2B master data from the admin mock. Safe to skip in production.

insert into public.categories (name, slug, icon, description, storefront_visible, sort_order) values
  ('Sayur & Buah', 'sayur-buah', '🥬', 'Pilihan sayur dan buah segar untuk kebutuhan harian.', true, 1),
  ('Daging & Ayam', 'daging-ayam', '🥩', 'Protein pilihan, disiapkan dengan standar kebersihan.', true, 2),
  ('Ikan & Seafood', 'ikan-seafood', '🐟', 'Hasil laut pilihan untuk menu keluarga.', true, 3),
  ('Beras & Sembako', 'beras-sembako', '🌾', 'Kebutuhan pokok dan stok dapur dalam satu tempat.', true, 4),
  ('Telur & Susu', 'telur-susu', '🥚', 'Pelengkap nutrisi dan kebutuhan sarapan.', true, 5),
  ('Bumbu Dapur', 'bumbu-dapur', '🌶️', 'Bumbu dan pelengkap masak agar dapur selalu siap.', true, 6),
  ('Frozen & Olahan', 'frozen-olahan', '🧊', 'Pilihan praktis untuk stok makanan di rumah.', true, 7),
  ('Minuman', 'minuman', '🥛', 'Minuman dan kebutuhan pelengkap sehari-hari.', true, 8),
  ('Minyak & Lemak', 'minyak-lemak', '', '', false, 100),
  ('Telur & Dairy', 'telur-dairy', '', '', false, 101),
  ('Bahan Kue', 'bahan-kue', '', '', false, 102);

insert into public.products (id, sku, slug, name, category_id, unit, price, old_price, badge, emoji, tone, image_url, description, rating, sold_label, storefront_visible) values
  (1, 'PSR-BAYAM-HIJAU', 'bayam-hijau', 'Bayam Hijau Segar', (select id from public.categories where name = 'Sayur & Buah'), 'Ikat · 250 g', 8500, 10000, 'Segar hari ini', '🥬', 'mint', 'https://images.unsplash.com/photo-1576045057995-568f588f82fb?w=800&q=85', 'Bayam pilihan dengan daun hijau segar. Cocok untuk sayur bening, tumisan, dan menu keluarga.', 4.9, '1,2 rb', true),
  (2, 'PSR-TOMAT-MERAH', 'tomat-merah', 'Tomat Merah Pilihan', (select id from public.categories where name = 'Sayur & Buah'), 'Pack · 500 g', 14000, null, 'Pilihan pasar', '🍅', 'peach', 'https://images.unsplash.com/photo-1546094096-0df4bcaaa337?w=800&q=85', 'Tomat merah dengan tekstur segar untuk sambal, sup, dan masakan harian.', 4.8, '860', true),
  (3, 'PSR-PISANG-CAVENDISH', 'pisang-cavendish', 'Pisang Cavendish', (select id from public.categories where name = 'Sayur & Buah'), 'Pack · 1 kg', 26000, null, 'Favorit', '🍌', 'yellow', 'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=800&q=85', 'Pisang manis dengan tekstur lembut, cocok untuk camilan dan bekal keluarga.', 4.9, '2,1 rb', true),
  (4, 'PSR-WORTEL-SEGAR', 'wortel-segar', 'Wortel Segar', (select id from public.categories where name = 'Sayur & Buah'), 'Pack · 500 g', 12000, 14000, 'Hemat', '🥕', 'orange', 'https://images.unsplash.com/photo-1445282768818-728615cc910a?w=800&q=85', 'Wortel segar dan renyah untuk sup, tumisan, dan MPASI.', 4.8, '740', true),
  (5, 'PSR-DADA-AYAM', 'dada-ayam', 'Fillet Dada Ayam', (select id from public.categories where name = 'Daging & Ayam'), 'Pack · 500 g', 34500, null, 'Protein pilihan', '🍗', 'peach', 'https://images.unsplash.com/photo-1604503468506-a8da13d82791?w=800&q=85', 'Fillet dada ayam praktis untuk berbagai menu rumahan. Disimpan dingin.', 4.9, '530', true),
  (6, 'PSR-TELUR-NEGERI', 'telur-negeri', 'Telur Ayam Negeri', (select id from public.categories where name = 'Telur & Susu'), 'Pack · 10 butir', 24500, null, null, '🥚', 'yellow', 'https://images.unsplash.com/photo-1506976785307-8732e854ad03?w=800&q=85', 'Telur pilihan untuk kebutuhan protein harian keluarga.', 4.8, '1,5 rb', true),
  (7, 'PSR-BERAS-PREMIUM', 'beras-premium', 'Beras Premium', (select id from public.categories where name = 'Beras & Sembako'), 'Karung · 5 kg', 78500, null, 'Stok dapur', '🍚', 'cream', 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=800&q=85', 'Beras pilihan dengan bulir pulen untuk hidangan sehari-hari.', 4.9, '920', true),
  (8, 'PSR-CABAI-MERAH', 'cabai-merah', 'Cabai Merah Keriting', (select id from public.categories where name = 'Bumbu Dapur'), 'Pack · 250 g', 18500, null, null, '🌶️', 'peach', 'https://images.unsplash.com/photo-1588252303782-cb80119abd6d?w=800&q=85', 'Cabai merah segar untuk sambal dan masakan bercita rasa kuat.', 4.7, '680', true),
  (9, 'PSR-JERUK-SUNKIST', 'jeruk-sunkist', 'Jeruk Sunkist', (select id from public.categories where name = 'Sayur & Buah'), 'Pack · 1 kg', 39000, null, 'Vitamin C', '🍊', 'orange', 'https://images.unsplash.com/photo-1547514701-42782101795e?w=800&q=85', 'Jeruk segar dengan rasa manis sedikit asam, cocok dinikmati kapan saja.', 4.8, '410', true),
  (10, 'PSR-IKAN-KEMBUNG', 'ikan-kembung', 'Ikan Kembung Segar', (select id from public.categories where name = 'Ikan & Seafood'), 'Pack · 500 g', 32000, null, null, '🐟', 'mint', 'https://images.unsplash.com/photo-1510130387422-82bed34b37e9?w=800&q=85', 'Ikan kembung pilihan untuk digoreng, dibakar, atau dimasak kuah.', 4.8, '350', true),
  (11, 'PSR-SUSU-UHT', 'susu-uht', 'Susu UHT Full Cream', (select id from public.categories where name = 'Telur & Susu'), '1 Liter', 19800, null, null, '🥛', 'cream', 'https://images.unsplash.com/photo-1563636619-e9143da7973b?w=800&q=85', 'Susu UHT untuk sarapan dan pelengkap menu keluarga.', 4.9, '1,1 rb', true),
  (12, 'PSR-BAWANG-MERAH', 'bawang-merah', 'Bawang Merah', (select id from public.categories where name = 'Bumbu Dapur'), 'Pack · 500 g', 22000, null, null, '🧅', 'peach', 'https://images.unsplash.com/photo-1618512496248-a07fe83aa8cb?w=800&q=85', 'Bawang merah pilihan untuk bumbu dasar masakan.', 4.8, '610', true);

select setval(pg_get_serial_sequence('public.products','id'), 12);

insert into public.products (sku, slug, name, category_id, unit, price, storefront_visible) values
  ('PAS-BRS-001', 'b2b-beras-premium-setra-ramos', 'Beras Premium Setra Ramos', (select id from public.categories where name = 'Beras & Sembako'), '5 kg / pack', 74500, false),
  ('PAS-MNY-002', 'b2b-minyak-goreng-tropical', 'Minyak Goreng Tropical', (select id from public.categories where name = 'Minyak & Lemak'), '2 L / pouch', 35900, false),
  ('PAS-GUL-003', 'b2b-gula-pasir-kristal-putih', 'Gula Pasir Kristal Putih', (select id from public.categories where name = 'Beras & Sembako'), '1 kg / pack', 17900, false),
  ('PAS-TLR-004', 'b2b-telur-ayam-negeri', 'Telur Ayam Negeri', (select id from public.categories where name = 'Telur & Dairy'), '1 kg', 29900, false),
  ('PAS-TEP-005', 'b2b-tepung-terigu-serbaguna', 'Tepung Terigu Serbaguna', (select id from public.categories where name = 'Bahan Kue'), '1 kg / pack', 12900, false),
  ('PAS-AIR-006', 'b2b-air-mineral-600-ml', 'Air Mineral 600 ml', (select id from public.categories where name = 'Minuman'), 'Dus / 24 botol', 43900, false);

insert into public.product_internal (product_id, cost, wholesale_price, stock, min_stock) values
  ((select id from public.products where sku = 'PAS-BRS-001'), 66500, 71500, 284, 50),
  ((select id from public.products where sku = 'PAS-MNY-002'), 31500, 34200, 96, 50),
  ((select id from public.products where sku = 'PAS-GUL-003'), 15800, 16900, 42, 50),
  ((select id from public.products where sku = 'PAS-TLR-004'), 26500, 28400, 18, 50),
  ((select id from public.products where sku = 'PAS-TEP-005'), 11200, 12100, 163, 50),
  ((select id from public.products where sku = 'PAS-AIR-006'), 38500, 41500, 8, 50);

insert into public.customers (code, name, type, price_group, status, credit_limit, orders_count, receivable) values
  ('B2B-00081', 'Dapur Nusantara Group', 'HORECA', 'HORECA Gold', 'Terverifikasi', 50000000, 42, 18500000),
  ('B2B-00080', 'Koperasi Sejahtera Bersama', 'Institusi', 'Corporate', 'Terverifikasi', 50000000, 18, 7250000),
  ('B2B-00079', 'Toko Berkah Jaya', 'Grosir', 'Wholesale A', 'Terverifikasi', 50000000, 27, 3100000),
  ('B2B-00078', 'Catering Ibu Rina', 'HORECA', 'HORECA Silver', 'Menunggu', 50000000, 9, 950000),
  ('B2B-00077', 'CV Pangan Makmur', 'Institusi', 'Corporate', 'Terverifikasi', 50000000, 31, 12800000);

insert into public.published_prices (sku, price) values ('PAS-BRS-001', 74500), ('PAS-MNY-002', 35900), ('PAS-GUL-003', 17900), ('PAS-TLR-004', 29900);

insert into public.price_rules (name, segment, basis, priority, valid_from, valid_to, status) values
  ('Wholesale A', 'Grosir / Reseller', 'Harga dasar - 4%', 20, '2026-12-01', '2026-12-31', 'Aktif'),
  ('HORECA Gold', 'HORECA', 'Harga dasar - 6%', 30, '2026-12-01', '2026-12-31', 'Aktif'),
  ('Corporate Contract', 'Institusi / Corporate', 'Harga kontrak', 50, null, null, 'Aktif');

insert into public.volume_rules (sku, tiers, segment, status) values
  ('PAS-BRS-001', '10–24 pack: 2% · 25–49: 3,5% · ≥50: 5%', 'Grosir / HORECA', 'Aktif'),
  ('PAS-MNY-002', '5–9 dus: 1,5% · ≥10 dus: 3%', 'Semua B2B', 'Aktif');

insert into public.contract_prices (customer_id, sku, price) values
  ((select id from public.customers where name = 'Dapur Nusantara Group'), 'PAS-BRS-001', 69000),
  ((select id from public.customers where name = 'Dapur Nusantara Group'), 'PAS-MNY-002', 33000);
