-- Allow 2.4MP, 3.2MP, and custom resolution entries while keeping existing preset values compatible
UPDATE "master_attributes"
SET
  "value_type" = 'text',
  "options" = '[{"value":"2mp","label":"2MP (1080p)"},{"value":"2-4mp","label":"2.4MP"},{"value":"3mp","label":"3MP"},{"value":"3-2mp","label":"3.2MP"},{"value":"4mp","label":"4MP"},{"value":"5mp","label":"5MP"},{"value":"6mp","label":"6MP"},{"value":"8mp-4k","label":"8MP (4K)"},{"value":"12mp","label":"12MP"}]'::jsonb,
  "updated_at" = now()
WHERE "scope" = 'global'
  AND "slug" = 'resolution';
--> statement-breakpoint
-- Keep DVR / NVR Support labels concise so they fit cleanly in 4-column dropdowns
UPDATE "master_attributes"
SET
  "options" = '[{"value":"dvr-xvr","label":"DVR / XVR"},{"value":"nvr-ip","label":"NVR (IP / ONVIF)"},{"value":"dvr-nvr-hybrid","label":"DVR / NVR (Hybrid)"},{"value":"standalone-app","label":"App-Based Only"}]'::jsonb,
  "updated_at" = now()
WHERE "scope" = 'global'
  AND "slug" = 'recorder-compatibility';
--> statement-breakpoint
-- Keep Indoor & Outdoor explicit alongside IP ratings in Weatherproof Rating
UPDATE "master_attributes"
SET
  "options" = '[{"value":"indoor","label":"Indoor"},{"value":"outdoor","label":"Outdoor"},{"value":"indoor-outdoor","label":"Indoor & Outdoor"},{"value":"ip65","label":"Outdoor (IP65)"},{"value":"ip66","label":"Outdoor (IP66)"},{"value":"ip67","label":"Outdoor (IP67)"},{"value":"ip68","label":"Outdoor (IP68)"}]'::jsonb,
  "updated_at" = now()
WHERE "scope" = 'global'
  AND "slug" = 'weatherproof-rating';
--> statement-breakpoint
-- Trim unnecessary fields from the global CCTV Cameras template while preserving master attributes & existing products
DO $$
DECLARE
  v_tpl uuid;
BEGIN
  SELECT id INTO v_tpl FROM "product_form_templates" WHERE "scope" = 'global' AND "slug" = 'cctv-cameras' LIMIT 1;

  IF v_tpl IS NOT NULL THEN
    DELETE FROM "product_form_template_fields" AS f
    USING "master_attributes" AS a
    WHERE f."template_id" = v_tpl
      AND f."attribute_id" = a."id"
      AND a."slug" IN (
        'camera-movement',
        'power-supply',
        'lens-size',
        'bnc-signal-format',
        'ir-night-vision-range',
        'storage-slot',
        'color'
      );

    UPDATE "product_form_template_fields" AS f
    SET "sort_order" = v.ord, "updated_at" = now()
    FROM (VALUES
      ('camera-shape', 1),
      ('camera-connectivity', 2),
      ('recorder-compatibility', 3),
      ('resolution', 4),
      ('wifi-band', 5),
      ('cellular-network', 6),
      ('optical-zoom', 7),
      ('night-vision-mode', 8),
      ('weatherproof-rating', 9),
      ('audio-support', 10),
      ('warranty', 11)
    ) AS v(slug, ord)
    JOIN "master_attributes" AS a ON a."scope" = 'global' AND a."slug" = v.slug
    WHERE f."template_id" = v_tpl AND f."attribute_id" = a."id";
  END IF;
END $$;
