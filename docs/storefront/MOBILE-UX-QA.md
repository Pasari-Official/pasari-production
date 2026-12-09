# PASARI B2C — Mobile UX QA

Tanggal pemeriksaan: 8 Desember 2026  
Cakupan: homepage, katalog, detail produk, keranjang, checkout/konfirmasi.

## Status pengujian

Pemeriksaan source/CSS dan tes logika lokal berhasil dijalankan. Browser-based runtime test belum dapat diselesaikan: dependency Next.js tidak tersedia di lingkungan ini dan `npm install --no-audit --no-fund` mengalami timeout. Karena itu tidak ada screenshot perangkat, pengukuran overflow DOM, atau klaim bahwa klik/tap sudah tervalidasi langsung di browser.

## Hasil audit responsivitas dari stylesheet

- Breakpoint mobile utama tersedia pada `max-width: 640px`; breakpoint tablet tersedia pada `max-width: 900px`.
- Kontainer mobile memakai lebar viewport dikurangi 32px.
- Navigasi desktop disembunyikan pada mobile dan digantikan bottom navigation lima item.
- Ruang bawah halaman disediakan untuk bottom navigation tetap.
- Grid katalog berubah menjadi dua kolom; filter kategori menjadi bar horizontal yang dapat digulir.
- Detail produk dan checkout berubah menjadi satu kolom.
- Ringkasan keranjang/checkout tidak lagi menggunakan posisi sticky pada mobile, kecuali CTA checkout yang berada di atas bottom navigation.
- Gambar produk menggunakan `next/image`, `sizes`, dan `object-fit: cover` pada mobile. Host gambar Unsplash telah diizinkan pada konfigurasi Next.js.

## Temuan dan perbaikan

### P1 — Total konfirmasi berubah setelah keranjang dibersihkan

Pada saat checkout berhasil, keranjang dikosongkan. Sebelumnya total konfirmasi masih dihitung dari subtotal keranjang aktif sehingga nilainya dapat berubah menjadi hanya ongkir. Diperbaiki dengan menyimpan `confirmedTotal` sebelum `clear()` dan memakai snapshot tersebut di halaman konfirmasi.

## Pemeriksaan lima halaman

| Halaman | Pemeriksaan source/CSS | Catatan |
|---|---|---|
| Homepage | Hero satu kolom, gambar responsif, CTA belanja, kategori dua kolom | Perlu validasi visual langsung untuk crop gambar dan tinggi hero |
| Katalog | Grid dua kolom, pencarian, filter kategori horizontal, sort | Perlu uji swipe filter dan keyboard mobile |
| Detail produk | Gambar full-width, konten satu kolom, kontrol jumlah dan tambah keranjang | Perlu uji tap target dan posisi CTA pada viewport pendek |
| Keranjang | Baris item disusun ulang, ringkasan satu kolom, kontrol jumlah | Perlu uji teks nama produk panjang dan total pada layar 320px |
| Checkout/konfirmasi | Form satu kolom, pilihan pengiriman/pembayaran ditumpuk, CTA di atas bottom nav | Perbaikan snapshot total; perlu uji scroll keyboard dan sticky CTA di Safari iOS/Chrome Android |

## Tes yang dijalankan

- `node --experimental-strip-types --test tests/*.test.mjs`: 8/8 lulus.
- Transpilasi sintaks semua file TS/TSX menggunakan TypeScript `transpileModule`: lulus.
- Pemeriksaan browser nyata dan `next build`: belum dijalankan karena dependency install timeout.

## Langkah verifikasi sebelum rilis

1. Jalankan `npm install` lalu `npm run dev`.
2. Uji lebar 320, 360, 375, 390, 414, 768, dan 1024 px.
3. Di Safari iOS dan Chrome Android, uji bottom nav, pencarian, filter swipe, tambah produk, ubah kuantitas, validasi form, radio delivery/payment, dan konfirmasi.
4. Pastikan tidak ada horizontal scroll, gambar gagal dimuat, elemen tertutup keyboard, atau CTA tertutup bottom navigation.
5. Jalankan `npm run build` dan `npm run test:flow` sebelum integrasi backend.

Seluruh data dan transaksi tetap simulasi; tidak ada integrasi backend.
