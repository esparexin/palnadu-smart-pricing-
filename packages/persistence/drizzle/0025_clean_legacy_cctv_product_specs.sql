-- Remove deprecated CCTV camera spec keys and normalize legacy values on existing CCTV cameras
UPDATE "products" AS p
SET
  "specifications" = (
    p."specifications"
    - 'power-supply'
    - 'camera-movement'
    - 'bnc-signal-format'
    - 'lens-size'
  ),
  "updated_at" = now()
WHERE p."specifications" ?| ARRAY['power-supply', 'camera-movement', 'bnc-signal-format', 'lens-size']
  AND (
    p."specifications" ? 'camera-shape'
    OR EXISTS (
      SELECT 1
      FROM "product_categories" AS pc
      JOIN "categories" AS c ON c."id" = pc."category_id"
      WHERE pc."product_id" = p."id"
        AND c."slug" IN ('cctv-cameras', 'dome-cameras', 'bullet-cameras', 'ptz-wifi-4g-cameras')
    )
  );
--> statement-breakpoint
-- Normalize legacy IP ratings on Indoor / Outdoor field to 'outdoor'
UPDATE "products"
SET
  "specifications" = jsonb_set("specifications", '{weatherproof-rating}', '"outdoor"'::jsonb),
  "updated_at" = now()
WHERE "specifications"->>'weatherproof-rating' IN ('ip65', 'ip66', 'ip67', 'ip68', 'indoor-outdoor');
--> statement-breakpoint
-- Normalize legacy multi-select array camera-connectivity values into single Connection Type values
UPDATE "products"
SET
  "specifications" = jsonb_set(
    "specifications",
    '{camera-connectivity}',
    CASE
      WHEN ("specifications"->'camera-connectivity') @> '["wi-fi","ethernet-ip"]'::jsonb THEN '"wi-fi-lan"'::jsonb
      WHEN ("specifications"->'camera-connectivity') @> '["wi-fi","sim-4g-5g"]'::jsonb THEN '"wi-fi-sim"'::jsonb
      ELSE to_jsonb(COALESCE("specifications"->'camera-connectivity'->>0, ''))
    END
  ),
  "updated_at" = now()
WHERE jsonb_typeof("specifications"->'camera-connectivity') = 'array';
