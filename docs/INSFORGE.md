# Integrasi InsForge

Backend PASARI memakai [InsForge](https://insforge.dev) (Postgres + PostgREST + Auth) lewat `@insforge/sdk@1.5.2` (versi dipin).
Seluruh aturan bisnis penting berada di **database** (RLS + fungsi SQL), bukan di browser.

## 1. Arsitektur singkat

```text
Browser ──(anon key, RLS)──────────────▶ InsForge   : tidak ada. Browser TIDAK memanggil InsForge langsung.
Browser ──▶ Next.js (server) ──────────▶ InsForge
              ├─ getCatalog()            anon key        → katalog publik (RLS: active + storefront_visible)
              ├─ /api/orders, /track     admin API key   → RPC create_store_order, baca store_orders
              ├─ loadAdminData()         token staf      → RLS menentukan data yang terlihat per peran
              └─ server actions admin    admin API key   → setelah requireStaff(permission) lolos
```

| Lapisan | File |
|---|---|
| Env & mode | `lib/insforge/config.ts` |
| Klien (publik / user / admin) + `requireStaff` | `lib/insforge/server.ts` |
| Sesi staf | `proxy.ts`, `app/api/auth/refresh`, `app/masuk/*` |
| Katalog | `lib/catalog.ts`, `lib/catalog-mappers.ts` |
| Pesanan B2C | `lib/orders.ts`, `app/api/orders/*`, `app/pesanan/*` |
| Admin | `lib/admin-data.ts`, `lib/admin-mappers.ts`, `app/admin/actions.ts` |
| Skema | `migrations/*.sql` |

## 2. Model keamanan

1. **Klien read-only.** Role `anon`/`authenticated` hanya punya `SELECT` pada tabel domain. Semua tulis lewat fungsi SQL yang hanya bisa dieksekusi `project_admin` (kunci API server).
2. **Harga tidak dipercaya dari browser.** `create_store_order` menghitung harga dari tabel `products`; quotation dihitung ulang di server (`resolveB2BPrice`) lalu divalidasi lagi di SQL (margin ≥ 8%, subtotal, kuantitas).
3. **RBAC satu sumber.** Matriks izin di `lib/rbac.ts` → `role_permissions` (digenerate: `npm run db:perms`; `tests/migration-sync.test.mjs` menggagalkan test bila berbeda). Server action memanggil `requireStaff(permission)`; RLS memakai `has_perm()` untuk baca.
4. **Maker-checker di database.** `decide_price_change` menolak persetujuan oleh pengaju sendiri, status yang sudah diputuskan, versi usang, dan harga di bawah modal; penerapan harga atomik.
5. **Data sensitif terpisah.** `cost`, `wholesale_price`, `stock` ada di `product_internal` (staf saja), bukan di `products` yang publik.
6. **Dokumen tak bisa diubah.** Snapshot quotation/order/invoice immutable (trigger); 1 order per quotation, 1 invoice per order (unique); `audit_logs` append-only.
7. **Super Admin terakhir** tidak bisa dinonaktifkan/dihapus (trigger).
8. **Tracking tamu**: butuh nomor pesanan **dan** nomor WhatsApp; jawaban sama untuk salah ref/salah nomor; rate limit.

## 3. Logika stok B2C

| Kejadian | Efek pada stok | Catatan |
|---|---|---|
| Checkout | Kunci baris stok (urut id) → cek semua baris → buat pesanan → kurangi stok, dalam **satu transaksi** | Kurang di salah satu baris = seluruh pesanan ditolak, tidak ada stok/ref yang berubah |
| Bayar online (transfer/QRIS/e-wallet) | Stok **ditahan 24 jam** (`reserved_until`) | Lewat batas & belum dibayar → dibatalkan otomatis, stok kembali |
| COD | Stok langsung terpotong, tanpa batas waktu | Status `Perlu diproses` |
| `mark_store_order_paid` | Menghapus batas waktu | Izin `invoice:issue`; ditolak bila sudah dibatalkan |
| `cancel_store_order` | Stok kembali **tepat sekali** | Izin `order:confirm`; alasan wajib; tidak bisa jika sudah dikirim/selesai |
| `adjust_stock` | ± stok (opname, rusak, dll.) | Izin `inventory:manage` (admin); catatan wajib; tidak boleh negatif |
| Produk baru / tanpa stok diisi | Dianggap **0** (tidak bisa dibeli) | Aman secara default; isi stok dulu |

- Setiap perubahan tercatat di `stock_movements` (append-only; unique `(ref, product, reason)` mencegah pengembalian ganda). `stok = stok awal + Σ delta` — diuji.
- Batas bawah 0 dijaga constraint database, bukan hanya kode.
- Publik hanya melihat `storefront_stock()` (maks. 99, tanpa modal/harga grosir). Halaman memakai ISR 5 menit, jadi angka di layar bisa sedikit tertinggal; **kebenaran ada di checkout**. Bila stok habis saat checkout, API membalas 409 dan keranjang otomatis disesuaikan.
- Pelepasan reservasi juga dipicu setiap checkout. Untuk menyegarkan angka ketersediaan publik, jadwalkan `GET /api/cron/expire-reservations` tiap 5–15 menit dengan header `Authorization: Bearer $CRON_SECRET`.
- Seed demo (`…0800_seed_demo_stock.sql`) mengisi 100 unit per produk storefront. **Lewati di production** dan isi stok nyata lewat `adjust_stock`/dashboard.

## 4. Setup (urutan)

1. Buat project di InsForge. Aktifkan sign-in email + kata sandi.
2. Isi `.env.local` dari `.env.example` (`NEXT_PUBLIC_INSFORGE_URL`, `NEXT_PUBLIC_INSFORGE_ANON_KEY`, `INSFORGE_API_KEY`).
3. **Pra-cek** di SQL editor InsForge (sekali saja):
   ```sql
   select pg_typeof(auth.uid());                                   -- uuid atau text, keduanya didukung oleh public.current_uid()
   select rolname from pg_roles where rolname in ('anon','authenticated','project_admin');   -- harus 3 baris
   ```
4. Jalankan migrasi berurutan: `npm run db:migrate` (atau tempel file `migrations/*.sql` satu per satu).
   `20261208000600_seed_demo.sql` adalah data demo — **lewati di production**.
5. Daftarkan akun staf pertama di InsForge, ambil `id`-nya, lalu:
   ```bash
   npm run db:bootstrap-admin -- --user-id <uuid> --email anda@perusahaan.com --name "Nama Anda" --role admin
   ```
6. Isi stok awal produk (production), set `CRON_SECRET` dan jadwalkan endpoint cron di atas.
7. `npm run dev` → buka `/masuk`.

## 5. Peta tabel → fitur

| Tabel | Dipakai oleh | Ditulis oleh |
|---|---|---|
| `categories`, `products` | Storefront, admin | (belum ada UI; kelola via dashboard InsForge/SQL) |
| `product_internal` | Product Master admin | idem |
| `store_orders`, `store_order_items` | Checkout, tracking, Orders admin | `create_store_order`, `mark_store_order_paid`, `cancel_store_order`, `expire_store_reservations` |
| `product_internal` (stok), `stock_movements` | Katalog (ketersediaan), admin | `_move_stock` via checkout/cancel/expire/`adjust_stock` |
| `customers` | Admin | idem |
| `published_prices`, `contract_prices`, `price_rules`, `volume_rules` | Simulator, pricing | `decide_price_change` (aktivasi), server action (draft) |
| `price_change_requests` | Approval Center | `submit_price_change`, `decide_price_change` |
| `quotes`, `sales_orders`, `invoices` | Simulator, Document Center | `issue_quote`, `accept_quote`, `issue_invoice` |
| `staff_profiles`, `role_permissions` | Login, RBAC | `bootstrap-admin`, dashboard |
| `audit_logs` | (baca: izin `settings:manage`) | semua fungsi di atas |

## 6. Verifikasi yang sudah dilakukan

| Pemeriksaan | Cara | Hasil |
|---|---|---|
| Skema, RLS, RPC, stok | 27 test pada Postgres nyata (PGlite) dengan shim role `anon/authenticated/project_admin` + `auth.uid()` | Lulus |
| Izin SQL = `lib/rbac.ts` | `tests/migration-sync.test.mjs` | Lulus |
| Validasi pesanan, mapper, rate limit, label stok | 17 test unit | Lulus |
| Bentuk permintaan SDK → HTTP | Server dev diarahkan ke stub HTTP: path `/api/database/rpc/…`, header `Authorization: Bearer <kunci>`, parameter, filter PostgREST | Sesuai |
| Gerbang admin | `/admin` tanpa sesi → 307 ke `/masuk?next=/admin` | Sesuai |
| `tsc`, `eslint`, `next build` | CI lokal | Bersih (0 warning) |

## 7. Belum diverifikasi (butuh project InsForge sungguhan)

- Eksekusi migrasi dan seluruh alur login pada instance InsForge asli (diuji pada Postgres lokal + stub, bukan server InsForge).
- Perilaku `auth.getCurrentUser()` pada mode SSR dengan cookie asli dan rotasi refresh token.
- Embed relasi PostgREST di bawah RLS pada InsForge (`categories!inner`, `product_internal`, `customers`).
- **Balapan checkout nyata (dua koneksi bersamaan).** PGlite satu koneksi, jadi pengujian berurutan; jaminan konkurensi mengandalkan `SELECT … FOR UPDATE` + `UPDATE … WHERE stock + delta >= 0` (dikunci urut id).
- Kode error khusus `PS001` melewati PostgREST/InsForge (API juga mengenali dari pola `[pid=…;avail=…]` pada pesan, sehingga tetap bekerja bila kode tidak diteruskan).
- Penamaan role `project_admin` (sesuai dokumentasi InsForge; pra-cek no. 3 di atas membuktikannya).

## 8. Batasan yang diketahui

- **Pembayaran belum terintegrasi.** Pesanan transfer/QRIS/e-wallet berstatus `Menunggu pembayaran`; tidak ada gateway. COD langsung `Perlu diproses`.
- Rate limit pesanan hanya di memori per instance — pasang WAF/Turnstile di depan untuk produksi.
- Admin yang belum tersambung ke database (masih ilustrasi): angka dashboard & analytics, Activity Center, CRUD Product Master/Customer, Users & Permissions (data peran/pengguna), pengiriman email dokumen.
- Katalog B2C hanya bisa dikelola lewat dashboard InsForge/SQL; belum ada UI admin untuk produk storefront.
- Belum ada tombol di UI admin untuk **batalkan pesanan / konfirmasi bayar / sesuaikan stok** — logikanya sudah ada sebagai server action (`cancelStoreOrder`, `markStoreOrderPaid`, `adjustStock`) dan fungsi SQL; tinggal dihubungkan ke halaman Orders/Inventory.
- Stok B2B (quotation/order B2B) tidak ikut dipotong; hanya alur B2C.
- Pengembalian dana pelanggan yang membayar setelah pesanan kedaluwarsa harus ditangani manual.
- Pembuatan akun staf dan penetapan peran dilakukan manual (`bootstrap-admin` / SQL).
