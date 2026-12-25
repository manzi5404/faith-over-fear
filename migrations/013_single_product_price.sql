-- Keep one price on products. Run after taking a database backup.
-- Existing product.price wins; legacy-only prices are used only when it is empty/zero.
BEGIN;

UPDATE products AS p
SET price = COALESCE(
  NULLIF(p.price, 0),
  (
    SELECT qpp.price
    FROM product_quality_prices AS qpp
    WHERE qpp.product_id = p.id
      AND qpp.quality_level_id = p.default_quality_level_id
    LIMIT 1
  ),
  (
    SELECT qpp.price
    FROM product_quality_prices AS qpp
    WHERE qpp.product_id = p.id
    ORDER BY qpp.quality_level_id
    LIMIT 1
  ),
  (
    SELECT pc.price
    FROM price_categories AS pc
    WHERE pc.id = p.price_category_id
  ),
  0
);

ALTER TABLE products DROP CONSTRAINT IF EXISTS fk_products_price_category;
ALTER TABLE products DROP COLUMN IF EXISTS price_category_id;
ALTER TABLE products DROP COLUMN IF EXISTS default_quality_level_id;
ALTER TABLE IF EXISTS product_variants DROP COLUMN IF EXISTS price_override;

DROP TABLE IF EXISTS product_quality_prices CASCADE;
DROP TABLE IF EXISTS price_categories CASCADE;

COMMIT;
