# PASARI — Staging Test Plan

## Status

This file defines the staging gate; it does not claim a staging deployment has been tested. The current workspace could not install dependencies because the npm registry hostname was not resolvable. Run the steps below from CI or a machine with registry access before accepting the release candidate.

## 1. Reproducible install and build

```bash
npm install
# Commit package-lock.json
npm ci
npm run lint
npm run typecheck
npm run test:flow
npm run build
npm run start
```

Use Node.js >=20.9.0. Deploy only from the exact commit whose lockfile-backed checks pass.

## 2. Staging environment

- Set `NEXT_PUBLIC_SITE_URL` to the exact HTTPS staging origin before build.
- Keep all catalog, stock, delivery, payment and order data in demo/mock mode.
- Do not configure production payment credentials or real customer-data destinations.
- Verify image host access and confirm no unexpected external requests.

## 3. Automated HTTP smoke test

With the staging site running:

```bash
STAGING_URL=https://staging.example.com npm run test:staging
```

The script checks the homepage, catalog, one product, one category, help, private-route noindex, robots.txt and sitemap.xml.

## 4. Manual browser QA matrix

| Area | Test | Expected result |
|---|---|---|
| Responsive | 360px, 390px, 768px, 1024px, 1440px | No horizontal overflow; layout remains readable |
| Navigation | Header, mobile menu, footer links | Correct destinations; keyboard operable |
| Search | Empty, matching, non-matching query | Clear results and empty state |
| Catalog | Category navigation, product cards | Correct products and prices from mock catalog |
| Product | Open detail, change quantity, add to cart | Correct item and quantity in cart |
| Cart | Increase/decrease/remove items | Subtotal updates accurately |
| Guest checkout | Continue without account | Checkout flow remains usable without sign-in |
| Delivery | Same-day and scheduled dates/slots | Invalid or expired slots cannot be selected |
| Payment | Transfer, QRIS, e-wallet, COD selection | Demo selection only; no payment is initiated |
| Forms | Required/optional fields and invalid values | Inline validation and understandable errors |
| Accessibility | Keyboard-only, focus order, screen reader labels, zoom 200% | No keyboard trap; focus visible; controls named |
| SEO | Title, canonical, robots, sitemap, social metadata | Correct staging origin; private pages noindex |
| Errors | Unknown route and simulated route error | Branded 404/error recovery |

## 5. Performance and release evidence

- Run Lighthouse on mobile and desktop for `/`, `/belanja`, `/produk/bayam-hijau`, and `/checkout`.
- Record LCP, INP, CLS, accessibility, best-practices and SEO scores.
- Inspect image dimensions/format, console errors, failed requests and hydration warnings.
- Test a clean browser session and repeat with throttled mobile network/CPU.
- Attach CI build logs, smoke-test output and Lighthouse reports to the release candidate.

## 6. Release gate

Do not mark staging as passed until dependency install, lint, full typecheck, production build, HTTP smoke test and manual browser QA all pass. This frontend is still a demo: no real order persistence, stock reservation, delivery pricing, payment processing or customer account service is enabled.
