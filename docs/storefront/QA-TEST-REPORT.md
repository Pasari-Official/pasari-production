# PASARI B2C — QA Scenario & Regression Report

## Scope
Manual source-flow review of the B2C journey: homepage → category/catalogue → product detail → cart → guest checkout → order confirmation. No backend, payment gateway, courier API, or account service is connected.

## Defects found and fixed

1. **Checkout email validation bypassed** — the form uses `noValidate`, but optional email had no custom validation. Added validation that accepts a blank optional email and rejects malformed non-empty values.
2. **WhatsApp number format too restrictive** — only local `08…` numbers were accepted. Validation now accepts local `08…` and international `+628…` / `628…` formats, while rejecting malformed values.
3. **Same-day time slots used hour-only filtering** — availability now compares the full hour and minute, and only offers same-day slots for the current local date. A minute-level clock refresh keeps options current while the checkout page remains open.
4. **Scheduled delivery date guard** — scheduled slots are unavailable before tomorrow; same-day is limited to today. Submission revalidates date and selected slot.
5. **Cart persistence could crash when browser storage is unavailable** — localStorage reads/writes/removal are now guarded. Invalid rows are discarded, duplicate product rows are merged, and quantities are capped at 99.
6. **Order confirmation lost the cart detail after clearing the cart** — the confirmation now keeps an in-memory snapshot of ordered products and displays recipient, destination address, delivery, payment, item breakdown, and total.
7. **Header address shortcut led to an empty checkout** — when the cart is empty, the shortcut now directs customers to browse products; when the cart has items, it leads to checkout.
7. **Search behavior differed from catalogue** — search now also matches product descriptions and trims the query.

## Regression scenarios

| Scenario | Expected result | Result |
|---|---|---|
| Open homepage and browse featured products | Product links open matching detail pages | Source route and slug mapping reviewed |
| Browse category and catalogue | Each category maps to its products | Automated data integrity test passed |
| Search by product name/category/description | Matching products appear | Search logic aligned with catalogue |
| Add product and increase quantity | Cart count/subtotal update | Provider logic reviewed; quantity capped at 99 |
| Reload with persisted cart | Cart is restored after hydration | Storage parsing and unavailable-storage handling hardened |
| Open checkout with empty cart | Empty-cart guidance and browse CTA | Source logic reviewed |
| Checkout as guest | No account creation required | Confirmed in form and copy |
| Enter invalid email/WhatsApp | Submission is blocked with clear errors | Automated validation tests passed |
| Select same-day near slot boundary | Only future slots appear | Automated minute-boundary test passed |
| Select scheduled delivery | Earliest date is tomorrow | Automated date-rule tests passed |
| Choose transfer/QRIS/e-wallet/COD | Choice is reflected in demo confirmation | Source flow reviewed; no real payment processed |
| Submit valid demo order | Confirmation appears and cart clears | Source flow reviewed; no server order is created |

## Automated checks

- `npm run test:flow`: **8 tests passed**, including a representative cart subtotal + shipping calculation.
- TypeScript/TSX syntax transpilation: **21 files transpiled with zero syntax errors**.
- `npm install` did not complete within the available environment timeout. Therefore a full Next.js production build and browser-based end-to-end test could not be run here.

## Remaining production prerequisites

- Replace mock products, prices, images, coverage, shipping fees, and time slots with verified data.
- Connect stock reservation, order persistence, payment, delivery coverage/rates, and order notifications only after API contracts are approved.
- Add browser E2E tests (e.g. Playwright) once dependencies and a runnable environment are available.
