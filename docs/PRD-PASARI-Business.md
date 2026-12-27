# PRD: PASARI Business (Portal Pembeli B2B)

Dokumen sumber kebenaran untuk AI agent (Antigravity). Repo: `pasari-platform-unified`.

## 0. Aturan kerja agent
1. **Audit dulu, baru menulis kode.** Baca struktur repo, versi Next.js, komponen, tema, dan modul Admin B2B (pricing, quotation, invoice, RBAC). Laporkan apa yang bisa dipakai ulang. Jangan ubah versi framework.
2. **Frontend dulu.** Dilarang membuat schema atau query backend sebelum UI disetujui.
3. Data dummy di `/lib/mock-data`, diakses hanya lewat `/lib/data-access` dengan fungsi async dan tipe yang siap dipetakan ke database.
4. Rujuk dokumentasi terbaru lewat Context7 (MCP) dan PRD ini.
5. Satu fase = satu branch. Selesai jika lint, type-check, dan build lolos. Berhenti dan minta review di akhir tiap fase.
6. Jangan merusak alur B2C yang sudah ada.
7. Jika ada aturan bisnis yang belum jelas, tanyakan. Jangan mengarang.

## 1. Tujuan
Warung, restoran, katering, dan toko bisa belanja grosir berulang dengan cepat, harga jelas, dan tagihan rapi.

Ukuran keberhasilan: pesan ulang selesai dalam 3 ketukan dari beranda; persentase usaha yang order lagi dalam 30 hari; waktu jawab penawaran.

## 2. Peran
Satu akun pengguna bisa punya profil pribadi (B2C) dan menjadi anggota satu atau lebih usaha.

| Aksi | Owner | Purchaser | Approver | Finance |
|---|---|---|---|---|
| Buat pesanan | ya | ya | tidak | tidak |
| Setujui pesanan | ya | tidak | ya | tidak |
| Lihat invoice dan bayar | ya | tidak | tidak | ya |
| Kelola anggota dan cabang | ya | tidak | tidak | tidak |

Sisi PASARI memakai RBAC admin yang sudah ada.

## 3. Halaman (prefix `/business`)
| Route | Isi |
|---|---|
| `/business` | Landing dan tombol daftar |
| `/business/register` | Wizard: data usaha, penanggung jawab, alamat, dokumen opsional |
| `/business/status` | Menunggu, perlu perbaikan, disetujui, ditolak |
| `/business/dashboard` | Pesan ulang, pesanan aktif, tagihan jatuh tempo, ringkasan belanja |
| `/business/catalog` | Harga bertingkat, MOQ, satuan, stok, filter |
| `/business/quick-order` | Tabel input qty cepat dan impor CSV (SKU, qty) |
| `/business/cart` | Pilih cabang, jadwal kirim, catatan, metode bayar |
| `/business/orders`, `/[id]` | Timeline status, pesan ulang, komplain |
| `/business/approvals` | Antrean persetujuan |
| `/business/quotes`, `/[id]` | Minta, negosiasi, terima atau tolak |
| `/business/lists` | Daftar belanja rutin dan jadwal otomatis |
| `/business/invoices`, `/[id]` | Status, unggah bukti bayar, unduh PDF |
| `/business/analytics` | Belanja per bulan, produk, dan cabang |
| `/business/settings` | Profil, cabang, anggota, batas persetujuan |

## 4. Aturan bisnis
- Uang disimpan sebagai integer rupiah. Harga dan total final dihitung di server.
- Prioritas harga: kontrak khusus usaha, lalu tier qty, lalu harga grosir dasar.
- Harga dan nama produk dibekukan (snapshot) di item pesanan.
- Pesanan di atas batas persetujuan masuk `pending_approval`.
- Status pesanan: `draft → pending_approval → submitted → confirmed → packing → shipped → delivered → completed`; `cancelled` hanya sebelum `packing`.
- Status penawaran: `requested → offered → (revision ↔ offered) → accepted | rejected | expired`. Yang diterima menjadi pesanan satu kali saja.
- Status invoice: `unpaid → in_review → partial | paid`; `overdue` jika lewat jatuh tempo.
- Pesanan rutin membuat **draft** dan mengirim pengingat, tidak langsung memesan.
- Tempo (7/14 hari) di balik feature flag, default mati. Hanya admin yang memberi limit. Order ditolak jika melewati limit atau ada tagihan overdue.
- PPN dan ongkir berupa konfigurasi, nilainya ditentukan pemilik bisnis.

## 5. Model data (tipe TypeScript dulu)
`Business`, `BusinessMember`, `Branch`, `Product`, `ProductUnit`, `PriceTier`, `ContractPrice`, `Cart`, `Order`, `OrderItem`, `Approval`, `Quote`, `QuoteRevision`, `Invoice`, `Payment`, `ShoppingList`, `Schedule`, `Complaint`, `CreditLimit`, `AuditLog`, `Notification`.

Semua data usaha membawa `businessId`. Di fase backend, akses dibatasi per usaha di level database, bukan hanya di UI.

## 6. UX
- Mobile-first, ikuti logo dan warna hijau-oranye PASARI, bahasa Indonesia.
- Tombol beralih Pribadi / Bisnis di halaman Akun.
- Setiap halaman punya state loading, kosong, error, dan tanpa izin.

## 7. Fase dan kriteria selesai
1. **Fondasi:** tipe, mock data, data-access, layout, role switcher. *Selesai:* bisa ganti peran dan menu ikut berubah.
2. **Alur inti:** daftar, verifikasi admin, katalog, cart, order. *Selesai:* dari daftar sampai order muncul di admin mock.
3. **Retensi:** pesan ulang, quick order, daftar rutin. *Selesai:* pesan ulang maksimal 3 ketukan.
4. **Negosiasi dan kontrol:** penawaran, approval, cabang, anggota. *Selesai:* semua transisi status punya unit test.
5. **Keuangan:** invoice, bukti bayar, tempo (flag), analitik.
6. **Backend (teknologi ditentukan pemilik, agent wajib bertanya dulu):** audit semua field UI terhadap tipe, rancang schema, auth, aturan akses, fungsi server untuk harga dan status. *Selesai:* usaha A terbukti tidak bisa membaca data usaha B.

Di luar lingkup awal: aplikasi native, payment gateway otomatis, integrasi akuntansi.
