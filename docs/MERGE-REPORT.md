# Merge Report — Storefront v6.1 + Admin v7.1

## 1. Hasil analisis kedua paket

| | `pasari-frontend-baseline-v6_1` | `PASARI-admin-dashboard-mock-v7_1-responsive-audit` |
|---|---|---|
| File | 70 | 32 |
| Fokus | Storefront B2C lengkap (11 rute) | Admin dashboard + domain logic B2B |
| Katalog | 12 produk, 8 kategori, slug, gambar | 4 produk, 6 kategori (versi awal) |
| Halaman publik | home, belanja, produk, keranjang, checkout, dll. | hanya home & belanja versi awal |
| Admin | — | `/admin` (±95 KB) + 5 modul `lib/` + 4 test |
| Test | 8 (mjs, strip-types) | 25 (cjs, kompilasi tsc) |
| Dokumen | 7 file QA/UX/readiness | 1 README panjang (v6→v7.1) |
| CSS | 57 KB, 422 selector | 59 KB, 629 selector |

**Kesimpulan:** v7.1 dibangun di atas storefront versi lama (jauh di bawah v6.1). v6.1 adalah *superset* untuk sisi storefront; v7.1 hanya menambah lapisan admin. Maka v6.1 dipakai sebagai dasar dan lapisan admin ditempelkan.

## 2. Peta file

| Kategori | File | Keputusan |
|---|---|---|
| Hanya di v6.1 | 38 file storefront (rute, `ShopProvider`, `SiteHeader`, `ProductTile`, `checkout-utils`, SEO, eslint, staging script) | Dipertahankan |
| Hanya di v7.1 | `app/admin/page.tsx`, `lib/{pricing,commerce-workflow,security-workflow,rbac,user-management}.ts`, 4 test `.cjs` | Dimasukkan |
| Identik | `Header.tsx`, `ProductCard.tsx`, `tsconfig.json`, `postcss.config.mjs`, `next-env.d.ts` | Satu salinan |
| Bentrok | `lib/data.ts`, `app/layout.tsx`, `app/page.tsx`, `app/belanja/page.tsx`, `globals.css`, `next.config.ts`, `package.json`, `README.md`, `.gitignore` | v6.1 menang (lebih lengkap), kecuali yang digabung manual (lihat 3) |
| Dibuang | `package.json.tmp` (kosong), `tsconfig.tsbuildinfo` (artefak build 208 KB) | Dihapus; `*.tsbuildinfo` masuk `.gitignore` |

`app/admin/page.tsx` punya data produk sendiri (SKU, cost, wholesale) dan **tidak** memakai `lib/data.ts`, sehingga perbedaan katalog tidak berdampak.

## 3. Titik bentrok dan solusinya

1. **CSS (risiko terbesar).** 48 selector sama di kedua file dengan definisi berbeda (`.container`, `.btn-primary`, `.site-header`, `.search-field`, `.form-grid`, `body`, `:root`, …). Digabung mentah, salah satu sisi pasti rusak.
   → CSS admin dipindah ke `app/admin/admin.css` dan **di-scope** ke `.pasari-admin` (`:root`/`body` → wrapper; `@media print` → `body:has(.pasari-admin)`). Dimuat hanya oleh `app/admin/layout.tsx`. Terverifikasi: halaman `/` dan `/belanja` tidak memuat CSS admin.
2. **Layout/metadata.** Root layout v6.1 dipakai; admin mendapat `layout.tsx` sendiri (wrapper + `noindex`). `/admin` ditambahkan ke `robots.txt`.
3. **`package.json`.** Digabung: dependensi identik; script test disatukan (`test`, `test:storefront`, `test:admin`, `check`). Project ber-`"type":"module"` membuat output `tsc` CommonJS admin gagal jalan, jadi dibuat `scripts/run-admin-tests.mjs` yang menandai `.test-build` sebagai CommonJS.
4. **README.** README root baru; README v7.1 dipindah ke `docs/ADMIN.md`; dokumen QA v6.1 ke `docs/storefront/`.
5. **ESLint.** Override untuk test `.cjs`; `no-explicit-any` jadi warning hanya di `app/admin`.

## 4. Bug yang ditemukan di v6.1 dan diperbaiki

Kedua paket sebelumnya **tidak pernah** typecheck/build penuh (dokumentasi mereka mengakui `npm install` gagal). Setelah install, ditemukan:

| File | Masalah | Perbaikan |
|---|---|---|
| `app/checkout/page.tsx` | `Truck` dipakai tapi tidak di-import → build gagal | Tambah import |
| `components/SectionTitle.tsx` | `app/page.tsx` mengirim prop `linkText` & `description` yang tidak ada → build gagal | Komponen menerima kedua prop (kompatibel dengan pemakaian lama `link`) |

## 5. Verifikasi

| Pemeriksaan | Hasil |
|---|---|
| `npm install` | OK (366 paket) |
| `tsc --noEmit` | Bersih |
| `eslint .` | 0 error, 14 warning |
| `npm run test:storefront` | 8/8 lulus |
| `npm run test:admin` | 25/25 lulus |
| `next build` | Sukses, 35 halaman statis, termasuk `/admin` |
| Isolasi CSS | Terbukti per-halaman |

**Belum diverifikasi:** tampilan di browser (visual/responsif), staging HTTP smoke test, Lighthouse.

## 6. Utang teknis yang disarankan

- 14 warning lint (`any` di admin, 2 `setState` di effect untuk hidrasi localStorage, variabel tak terpakai).
- `components/Header.tsx` dan `ProductCard.tsx` sisa v7.1 tidak dipakai storefront; aman dihapus.
- `app/admin/page.tsx` berupa satu file ±95 KB dengan kode satu baris; pecah per modul sebelum dikembangkan lebih jauh.
- `docs/ADMIN.md` masih menyebut struktur/versi lama di bagian atas.
- Font admin (DM Sans) dimuat via Google Fonts `@import`; self-host untuk production.

## 7. Tahap 2 — Utang teknis & integrasi InsForge

**Utang teknis (selesai):** lint 14 warning → 0 (termasuk 1 bug nyata: context `ShopProvider` memakai memo basi); `Header.tsx`/`ProductCard.tsx` dihapus; `app/admin/page.tsx` ±95 KB dipecah menjadi `page.tsx` (server), `AdminApp.tsx`, `ui.tsx`, `UserAccessPage.tsx`, `actions.ts`, `demo-data.ts`; shipping fee satu sumber (`SHIPPING_FEE`).

**InsForge:** lihat [`INSFORGE.md`](INSFORGE.md). Total test kini 77 (25 + 25 + 27), seluruhnya lulus; `next build` lolos.

**Stok B2C (tahap 3):** reservasi atomik saat checkout, batas bayar 24 jam, pembatalan/kedaluwarsa mengembalikan stok sekali, ledger `stock_movements`; detail di `INSFORGE.md` §3.
