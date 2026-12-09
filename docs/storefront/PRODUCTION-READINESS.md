# PASARI Frontend — Production Readiness Audit

## Included in this pass
- Next.js App Router metadata defaults, title template, Open Graph and Twitter cards.
- Canonical URLs for home, catalog, product and category routes.
- Dynamic sitemap and robots rules; checkout, cart, account, orders and search are excluded from indexing.
- Product and category routes statically generated from the mock catalog. Unknown slugs return 404.
- Responsive image sizes, AVIF/WebP output, bounded remote image host, and image cache TTL.
- Removed Google Fonts CSS network import; system font fallback avoids a third-party render-blocking font request.
- Skip link, visible keyboard focus, reduced-motion support, navigation labels and image alternative text.
- Security response headers, disabled powered-by header, compression and strict React mode.
- ESLint flat config, typecheck script and consolidated `npm run check`.

## Required before a public production launch
0. Generate and commit `package-lock.json` using `npm install`; use `npm ci` in CI/deployments for reproducible installs.
1. Set `NEXT_PUBLIC_SITE_URL` to the verified production HTTPS origin. This is required for sitemap URLs and canonical metadata base.
2. Replace Unsplash demo photography with licensed, approved PASARI product imagery; confirm every image URL and product representation.
3. Replace mock product, pricing, stock, shipping, payment and checkout behavior with validated production services. No order is currently sent to a server and no payment is processed.
4. Publish reviewed privacy policy, terms, returns/refunds, delivery coverage, customer support contacts and legal business identity.
5. Configure real analytics/consent policy, monitoring, error reporting, uptime alerts and backup/rollback process.
6. Run `npm ci`, `npm run check`, Lighthouse (mobile + desktop), keyboard/screen-reader checks, and browser E2E tests against staging.
7. Verify CSP strategy and any required third-party domains before adding a Content-Security-Policy header.

## Commands
```bash
cp .env.example .env.local
# Set NEXT_PUBLIC_SITE_URL in .env.local
npm install
# Commit the generated package-lock.json, then use npm ci in CI/deployments
npm run check
npm run start
```

## Important boundary
This is a production-readiness improvement of the frontend codebase, not a declaration that the demo store is commercially ready. Backend, payments, stock, shipping rates, customer data persistence, authentication, legal content and operational policies remain unimplemented.
- Branded not-found and route error boundaries are included for clearer recovery paths.
