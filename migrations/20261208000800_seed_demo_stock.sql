-- DEMO SEED: initial stock for the 12 storefront demo products. Skip in production and set real stock instead
-- (staff: adjust_stock / dashboard). Without stock a product cannot be ordered.
update public.product_internal set stock = 100
where product_id in (select id from public.products where storefront_visible);
