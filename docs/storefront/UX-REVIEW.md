# PASARI B2C — UX Refinement Notes

## Product decisions
- Delivery modes: same-day (future slots only for the current day) and scheduled (from the next day onward).
- Checkout: guest-first; account is optional and must not block purchase.
- Payment choices: bank transfer, QRIS, e-wallet, COD. These are presentation-only mock choices.

## Five key screens

### 1. Homepage
- Strong grocery proposition and one primary CTA.
- Delivery flexibility communicated without promising coverage.
- Realistic produce photography rather than emoji as the main hero visual.
- Category discovery, product selection, value propositions, and business cross-link.

### 2. Catalogue
- Search across product name, category, and description.
- Category selection, price ceiling, promotion filter, and sorting.
- Active filters can be removed and empty results can be reset.
- Product cards show category, pack size, price, and add action; no fabricated review/sales metrics.

### 3. Product detail
- Product image, category, name, price, unit, description, pack details, add quantity, and related products.
- Ratings and real stock claims are not surfaced as facts while no verified data source exists.
- Image is explicitly labelled illustrative in this demo.

### 4. Cart
- Browser persistence through localStorage.
- Quantity controls, remove action, subtotal, demo delivery estimate, and clear guest-checkout reassurance.
- Empty and loading states included.

### 5. Checkout
- Guest checkout; name and WhatsApp contact; structured address; delivery note.
- Same-day slots are filtered to future time windows; scheduled delivery starts tomorrow.
- Mixed payment UI: bank transfer, QRIS, e-wallet, COD.
- Basic client-side validation and clear demo confirmation state.
- Delivery fee is a fixed illustrative amount and is not a live quote.

## Cross-screen UX
- Responsive desktop and mobile layouts.
- Mobile bottom navigation with home, browse, search, cart, and account.
- Keyboard focus styles and reduced-motion handling.
- Consistent PASARI palette and typography.
- Optimized Next.js Image configuration for Unsplash image host.

## Acceptance checklist before production
- Replace all sample product data, prices, pack sizes, images, category counts, and product claims with verified PASARI data.
- Replace illustrative flat delivery fee and sample slots with serviceability, capacity, and pricing APIs.
- Integrate payment provider; never treat the mock payment selection as proof of payment.
- Add order API, order status, notification, guest order lookup, and account system if needed.
- Verify image rights and move approved assets to a controlled CDN.
- Run `npm install`, `npm run lint`, `npx tsc --noEmit`, and `npm run build` in a network-enabled development environment.
- Test on real iOS/Android viewport sizes, keyboard navigation, screen readers, and slow connections.
