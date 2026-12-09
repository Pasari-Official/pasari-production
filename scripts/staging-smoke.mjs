const origin = process.env.STAGING_URL;
if (!origin) {
  console.error('STAGING_URL belum diatur. Contoh: STAGING_URL=https://staging.example.com npm run test:staging');
  process.exit(2);
}

let base;
try {
  base = new URL(origin);
  if (base.protocol !== 'https:' && base.hostname !== 'localhost' && base.hostname !== '127.0.0.1') {
    throw new Error('URL staging harus menggunakan HTTPS (kecuali localhost).');
  }
} catch (error) {
  console.error(`STAGING_URL tidak valid: ${error.message}`);
  process.exit(2);
}

const checks = [
  { path: '/', label: 'Homepage', expect: 200, contains: /<title[^>]*>.*PASARI/i },
  { path: '/belanja', label: 'Katalog', expect: 200 },
  { path: '/produk/bayam-hijau', label: 'Detail produk', expect: 200 },
  { path: '/kategori/sayur-buah', label: 'Kategori', expect: 200 },
  { path: '/bantuan', label: 'Bantuan', expect: 200 },
  { path: '/keranjang', label: 'Keranjang', expect: 200, noindex: true },
  { path: '/checkout', label: 'Checkout', expect: 200, noindex: true },
  { path: '/akun', label: 'Akun', expect: 200, noindex: true },
  { path: '/robots.txt', label: 'Robots', expect: 200, contains: /Disallow:\s*\/checkout/i },
  { path: '/sitemap.xml', label: 'Sitemap', expect: 200, contains: /<urlset/i },
];

let failed = 0;
for (const check of checks) {
  try {
    const response = await fetch(new URL(check.path, base), { redirect: 'manual', signal: AbortSignal.timeout(15000) });
    const body = await response.text();
    const problems = [];
    if (response.status !== check.expect) problems.push(`HTTP ${response.status} (expected ${check.expect})`);
    if (check.contains && !check.contains.test(body)) problems.push('konten wajib tidak ditemukan');
    if (check.noindex && !/noindex/i.test(body)) problems.push('meta noindex tidak ditemukan');
    if (problems.length) {
      failed++;
      console.error(`FAIL ${check.label} ${check.path}: ${problems.join('; ')}`);
    } else {
      console.log(`PASS ${check.label} ${check.path}`);
    }
  } catch (error) {
    failed++;
    console.error(`FAIL ${check.label} ${check.path}: ${error.message}`);
  }
}
console.log(`\nStaging smoke test: ${checks.length - failed}/${checks.length} passed.`);
process.exit(failed ? 1 : 0);
