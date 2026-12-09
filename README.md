# PASARI Platform — Unified (Storefront v6.1 + Admin v7.1)

Satu codebase Next.js (App Router, React 19, TypeScript, Tailwind v4) yang menggabungkan:

| Area | Rute | Sumber | Isi |
|---|---|---|---|
| **Storefront B2C** | `/`, `/belanja`, `/produk/[slug]`, `/kategori/[slug]`, `/keranjang`, `/checkout`, `/pencarian`, `/akun`, `/pesanan`, `/bantuan`, `/kebijakan` | `pasari-frontend-baseline-v6_1` | Katalog 12 produk / 8 kategori, keranjang (localStorage), guest checkout simulasi, SEO (sitemap, robots, OG) |
| **Admin Control Center** | `/admin` | `PASARI-admin-dashboard-mock-v7_1-responsive-audit` | Dashboard, pricing & approval, B2B simulator, quotation/invoice, RBAC, user management |

> **Backend: InsForge** (Postgres + RLS + Auth). Tanpa konfigurasi, project tetap jalan dalam mode demo (data lokal, admin read-only). Panduan lengkap: [`docs/INSFORGE.md`](docs/INSFORGE.md). Pembayaran online belum terintegrasi.

## Menjalankan

```bash
npm install
cp .env.example .env.local   # isi kredensial InsForge (kosongkan untuk mode demo)
npm run dev                  # http://localhost:3000   (admin: /admin, login staf: /masuk)
npm run check                # lint + typecheck + semua test + build
```

| Script | Fungsi |
|---|---|
| `npm test` | Storefront/logika (25) + Admin domain (25) + Database (27) |
| `npm run test:db` | Skema, RLS, dan RPC pada Postgres nyata (PGlite) |
| `npm run db:migrate` / `db:perms` / `db:bootstrap-admin` | Migrasi, generate izin dari `lib/rbac.ts`, akun staf pertama |
| `npm run test:storefront` | `tests/*.test.mjs` |
| `npm run test:admin` | `tests/*.test.cjs` via `scripts/run-admin-tests.mjs` |
| `npm run test:staging` | Smoke test HTTP (butuh `STAGING_URL`) |

## Struktur

```text
app/
  (storefront routes)        # dari v6.1
  admin/
    page.tsx                 # server: gerbang sesi/peran + muat data (RLS)
    AdminApp.tsx, ui.tsx, UserAccessPage.tsx   # UI (client)
    actions.ts               # server actions: izin + hitung ulang harga + RPC
    layout.tsx, admin.css    # wrapper .pasari-admin (CSS ter-scope) + noindex
    demo-data.ts             # hanya untuk mode demo
  api/orders/, api/auth/     # checkout B2C, tracking, refresh sesi
  masuk/                     # login staf
migrations/                  # skema InsForge (SQL) + seed demo
components/                  # ShopProvider, SiteHeader, ProductTile, SectionTitle, ...
lib/
  insforge/                                  # config, klien server, requireStaff
  catalog*.ts, orders.ts, data.ts, checkout-utils.ts   # storefront
  admin-data/types/mappers.ts                # loader & pemetaan admin
  pricing, commerce-workflow, security-workflow, rbac, user-management   # domain admin
tests/                       # .test.mjs (storefront) + .test.cjs (admin)
scripts/                     # staging-smoke.mjs, run-admin-tests.mjs, scope-admin-css.mjs
docs/
  MERGE-REPORT.md            # analisis & keputusan penggabungan
  ADMIN.md                   # dokumentasi lengkap admin (v6–v7.1)
  storefront/                # QA, UX review, production readiness, staging plan
```

## Catatan penting

- `/admin` memerlukan login staf aktif; izin diperiksa di server dan di database (RLS). Role switcher hanya muncul di mode demo.
- `/admin` `noindex` dan `Disallow` di `robots.txt`.
- Detail keputusan merge: lihat [`docs/MERGE-REPORT.md`](docs/MERGE-REPORT.md).
