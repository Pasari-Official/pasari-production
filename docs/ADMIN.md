> **Catatan:** dokumen ini berasal dari paket Admin v7.1 (era data mock). Sejak integrasi InsForge, lihat `docs/INSFORGE.md` untuk perilaku backend; bagian di bawah yang menyebut "state browser/mock" kini berlaku hanya untuk mode demo. Struktur terkini ada di `README.md` dan `docs/MERGE-REPORT.md`; perintah test sekarang `npm run test:admin`.

# PASARI Grocery Frontend Starter

Starter frontend PASARI menggunakan Next.js App Router, TypeScript, Tailwind CSS v4, dan Lucide icons. Tersedia homepage brand/website (`/`), pengalaman belanja app-like (`/belanja`), dan Admin Control Center (`/admin`). UI menggunakan mock data; belum ada backend, autentikasi, pembayaran, atau integrasi logistik.

## Kebutuhan
- Node.js 20.9+ (ikuti persyaratan versi Next.js yang digunakan)
- npm

## Menjalankan project
```bash
npm install
npm run dev
```

Default Next.js menggunakan port 3000. Untuk mengganti port tanpa mengubah source:
```bash
npm run dev -- -p 3100
```

Build production:
```bash
npm run build
npm run start -- -p 3100
```

## Struktur
```text
app/
  admin/page.tsx       # Admin Control Center dengan mock data dan navigasi modul
  belanja/page.tsx   # Shopping experience dengan layout app-like
  globals.css       # Design tokens dan responsive styles
  layout.tsx        # Root layout dan metadata
  page.tsx          # Homepage PASARI
components/
  Header.tsx
  ProductCard.tsx
lib/
  data.ts           # Mock kategori, produk, format harga
```

## Design tokens
- Forest: `#14532D`
- Green: `#2E8B45`
- Lime: `#A8D65E`
- Orange: `#F59E0B`
- Cream: `#F8F5EC`
- White: `#FFFFFF`
- Charcoal: `#252B27`

## Catatan pengembangan
- Produk dan kategori dikelola dari `lib/data.ts`.
- Tombol pencarian, favorit, keranjang, dan CTA saat ini adalah elemen UI; sambungkan ke state management/API saat tahap fungsional.
- Ilustrasi produk menggunakan emoji placeholder agar starter langsung tampil tanpa aset eksternal. Ganti dengan foto produk PASARI yang konsisten sebelum produksi.
- Font dimuat melalui Google Fonts; untuk deployment dengan kebutuhan self-hosted, unduh dan sajikan font secara lokal.
- Versi dependency menggunakan rentang semver. Jalankan instalasi dan verifikasi kompatibilitas versi package pada environment proyek sebelum deploy.


## Admin Control Center
Buka `/admin` untuk mengakses dashboard admin PASARI. Modul mencakup Executive Dashboard, Business Analytics, Activity Center, Orders, Quotations, Product Master, Catalog Management, Daily Price Update, Price Groups, Contract Pricing, Volume Discounts, Price Approval, All Customers, B2B Accounts, Stock Overview, Warehouse, Suppliers & PO, Delivery Management, Financial Overview, Receivables, Document Center, Reports, Users & Permissions, dan Settings & Audit Logs.

Seluruh data saat ini merupakan mock data. Form, modal, filter, navigasi, dan interaksi utama adalah simulasi frontend; belum ada autentikasi, penyimpanan permanen, API, invoice PDF final, atau integrasi backend.

## Admin dashboard enhancements (mock environment)

Open `/admin` after starting the Next.js app. This iteration adds:

- B2B account detail workspace with company profile, PIC, commercial terms, credit exposure, contract-price sample, and price-list PDF entry point.
- Dynamic pricing workspace with daily price editing, margin calculation, price groups, contract-pricing rules, volume tiers, rule priority, price history, and mock approval submission.
- Price approval inbox with review, approve, reject, pending counters, and approval policy summary.
- A4 invoice/catalog/price-list preview with editable document number, customer, and date. Use **Cetak / Save as PDF** and select **Save as PDF** in the browser print dialog.

All records and actions are local mock state. The document generator is a browser print-to-PDF workflow, not a server-generated or tax-authority e-Faktur. No backend, database, authentication, or payment integration is included.

## B2B pricing workflow (mock environment)

The admin now includes a shared pricing resolver in `lib/pricing.ts` and a **B2B Checkout Simulator**. The resolver is used by the simulator, customer contract detail, B2B price-list preview, quotation preview, and invoice preview.

Pricing order:
1. Published daily B2B price book as the base.
2. Customer-specific contract price overrides the price-group rule.
3. Eligible volume discount is applied to the resolved contract/group price.
4. Margin is recalculated against product cost; margin below 8% is flagged.

Operational flow:
- Daily price edits are drafts. Submitting them creates an approval item; approving the item publishes the price book for new simulations/documents.
- New price-group and volume rules remain drafts until their matching approval item is approved.
- Contract price edits are submitted to approval; active checkout prices remain unchanged until approval.
- A saved B2B checkout simulation can be converted into a quotation preview with the same SKUs, quantities, and unit prices.
- Quotation/invoice previews can lock a price snapshot. Once locked, subsequent price-book changes do not recalculate that document.

All state is local mock state and resets on refresh. Server-side authorization, durable audit history, tax calculation, persistence, and real PDF rendering still require backend implementation. The PDF action remains browser print / Save as PDF.

## B2B commercial workflow (mock environment)

- `lib/pricing.ts` is the shared B2B price resolver used by the checkout simulator and document preview. It applies active price book values, contract overrides, eligible price-group rules, then volume discounts. Optional `validFrom` / `validTo` dates are honored for price-group rules.
- `lib/commerce-workflow.ts` validates and snapshots commercial line items, issues quotations, accepts valid quotations into confirmed sales orders, and issues invoices only from confirmed/processing orders. Each stage deep-copies the snapshot so later price-book edits cannot mutate historical documents.
- The checkout simulator blocks quotation creation when any selected line has margin below 8%. The user must adjust the basket/pricing or resolve the exception through an approved pricing workflow.
- Daily price submissions capture the exact edited values at submission time. Later edits in the price editor do not silently alter the pending approval batch; approval publishes the captured batch.
- Invoice printing is disabled unless an invoice is linked to a confirmed sales order.

Run deterministic workflow tests with `npm run test:workflow`. This test compiles the pure TypeScript domain modules and runs Node's built-in test runner. All data and approvals remain client-side mock state; production still requires server-side authorization, transactional persistence, immutable audit logs, and API integration.

## Transaction security controls (mock domain / test harness)

`lib/security-workflow.ts` adds a role permission matrix and a stateful security test harness:
- Role-based permissions for sales, pricing, finance, admin, and read-only users.
- Maker-checker separation: the submitter cannot approve or reject their own price batch.
- Optimistic approval version checks and one-time Pending → Approved/Rejected transitions.
- Price approval publishes only the immutable submitted batch.
- Quote creation validates line data/subtotal and calls an injected authoritative price verifier; a client-provided price that does not match the server verifier is rejected.
- One quotation can create at most one order; one order can receive at most one invoice; document IDs are unique.
- Ledger getters return deep copies to prevent caller mutation of stored records.

Run security and workflow tests with `npm run test:security`, or both suites with `npm run test:all`.

**Production security boundary:** this class is an in-memory domain/test harness, not an authentication system or a database transaction. Never trust a role, actor ID, price, approval decision, or idempotency key supplied by the browser. Production must derive the actor from a verified server session, execute permission checks and state transitions in server-side services, enforce unique constraints (invoice.order_id, quote/order IDs), and use database transactions/row locks or compare-and-swap on approval version. Store append-only audit events and protect price-book/quote/order/invoice records from direct client writes. The injected authoritative price verifier must call the server-side pricing engine using server-owned product costs, price books, contracts, and effective dates.

## RBAC Dashboard (v6)

The admin workspace now includes a role-switching demonstration and a centralized permission matrix in `lib/rbac.ts`.

Supported demo roles:
- `admin`: full operational and system administration access.
- `sales_manager`: sales, customer, order, delivery and commercial document workflows.
- `sales_rep`: checkout, quotation and order confirmation; no price approval or invoice issuance.
- `pricing_manager`: product and price-rule maintenance; cannot approve their own price changes.
- `finance_manager`: price approval, finance, receivables and invoice issuance; cannot edit the price book.
- `viewer`: read-only operational visibility; no mutation or export privileges.

`canOpenPage()` controls sidebar visibility and page access. `hasPermission()` controls action-level permissions. The dashboard disables or guards sensitive actions including price edits, price-rule creation, approval decisions, quote creation, order confirmation, invoice issuance, inventory mutations, customer contract edits, exports and system configuration.

The role selector in the top bar is a **demo-only identity switcher**. It is not authentication. Production must derive the actor and role from a trusted server session, enforce authorization inside every API/server action, and apply row-level/data-scope rules in the database. Client-side hiding and disabled controls are UX controls, not a security boundary.

Run RBAC tests with `npm run test:rbac`; run all domain, security and RBAC tests with `npm run test:all`.


## User Management & Permission Matrix (v7)

Menu **Users & Permissions** now contains four work areas:
- **Pengguna**: directory, search, edit user identity, role and branch scope, invite status, activate/deactivate account.
- **Roles**: built-in role overview, custom role creation, member count, permission count, and safe deletion guard when a role is still assigned.
- **Permission Matrix**: module/action-level grants across dashboard, orders, products, pricing, customers, inventory, delivery, finance, documents, reports and system administration.
- **Tambah Pengguna**: invite a staff member with work email, role and branch scope.

The Super Admin permission set is protected from accidental revocation in the demo UI. The current experience uses local React state and mock records only; it does not send invitations, persist changes, or enforce custom permissions on server endpoints. Production must connect users/roles/permissions to a trusted identity provider and database, enforce every action in API/server actions, scope records by branch/warehouse, and write immutable audit events. Do not treat menu/button visibility as an authorization boundary.

## PASARI v7.1 — User Management UI Audit

Responsive and workflow hardening applied to the v7 User Management & Permission Matrix:

- Mobile user directory now switches from a wide horizontal table to readable user cards at 560px and below.
- Permission matrix switches to stacked module rows on small screens; permission chips wrap and remain touch-friendly.
- Search empty state is shown when no users match.
- User emails are normalized and validated; duplicate email addresses are rejected (while allowing the current user to keep their own address during edits).
- Duplicate role names are rejected case-insensitively.
- New user IDs are generated from the highest existing sequence, preventing collisions after a user record is removed.
- Role member counts are derived from the user directory instead of stale seeded counters.
- The last active Super Admin cannot be deactivated or moved to another role.
- Canceling user edits resets the form state.
- Added focused unit tests for the user-management validation helpers.

Validation performed:

- `npm run test:all`: 31 assertions across commerce workflow, security, RBAC, and user-management helper suites passed.
- TypeScript TSX transpilation for the main application pages and shared components: no syntax diagnostics.
- Browser-based screenshot/E2E and full `next build` were not completed in this environment. Dependency installation timed out while reaching the npm registry. Responsive CSS was reviewed and adjusted, but the final React page still needs browser verification after dependencies are installed.

Production caveat remains unchanged: user records, invitations, roles, and permissions are mock client-side state. Production access control must be enforced by trusted server sessions and API/database authorization, not by frontend visibility alone.
