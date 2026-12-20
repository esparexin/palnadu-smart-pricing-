-- Add PTZ and clarify Turret / Eyeball under Camera Type while preserving existing slugs
UPDATE "master_attributes"
SET
  "options" = '[{"value":"dome","label":"Dome"},{"value":"bullet","label":"Bullet"},{"value":"ptz","label":"PTZ"},{"value":"turret","label":"Turret / Eyeball"},{"value":"cube","label":"Cube"},{"value":"box","label":"Box"},{"value":"fish-eye","label":"Fish-Eye"},{"value":"pinhole","label":"Pinhole"}]'::jsonb,
  "updated_at" = now()
WHERE "scope" = 'global'
  AND "slug" = 'camera-shape';
--> statement-breakpoint
-- Make Connection Type a clean single-select dropdown with Wired vs Wireless & Wi-Fi+LAN options
UPDATE "master_attributes"
SET
  "name" = 'Connection Type',
  "value_type" = 'select',
  "allow_multiple" = false,
  "options" = '[{"value":"bnc","label":"Wired (BNC)"},{"value":"ethernet-ip","label":"Wired Network (IP / LAN)"},{"value":"wi-fi","label":"Wireless (Wi-Fi)"},{"value":"wi-fi-lan","label":"Wireless with LAN (Wi-Fi + Ethernet)"},{"value":"sim-4g-5g","label":"4G / 5G SIM"},{"value":"wi-fi-sim","label":"Wi-Fi + 4G/5G SIM"}]'::jsonb,
  "updated_at" = now()
WHERE "scope" = 'global'
  AND "slug" = 'camera-connectivity';
--> statement-breakpoint
-- Update Wi-Fi, SIM, and Optical Zoom conditional triggers for the simplified Connection Type & Camera Type
UPDATE "master_attributes"
SET
  "conditional_rule" = '{"dependsOnAttributeSlug":"camera-connectivity","operator":"in","value":["wi-fi","wi-fi-lan","wi-fi-sim"]}'::jsonb,
  "updated_at" = now()
WHERE "scope" = 'global'
  AND "slug" = 'wifi-band';
--> statement-breakpoint
UPDATE "master_attributes"
SET
  "conditional_rule" = '{"dependsOnAttributeSlug":"camera-connectivity","operator":"in","value":["sim-4g-5g","wi-fi-sim"]}'::jsonb,
  "updated_at" = now()
WHERE "scope" = 'global'
  AND "slug" = 'cellular-network';
--> statement-breakpoint
UPDATE "master_attributes"
SET
  "conditional_rule" = '{"dependsOnAttributeSlug":"camera-shape","operator":"eq","value":"ptz"}'::jsonb,
  "updated_at" = now()
WHERE "scope" = 'global'
  AND "slug" = 'optical-zoom';
--> statement-breakpoint
-- Add DVR / NVR Support master attribute
INSERT INTO "master_attributes" (
  "shop_id", "scope", "visibility", "name", "slug", "value_type", "unit_id", "allow_multiple", "options", "conditional_rule"
)
VALUES (
  NULL,
  'global',
  'approved_global',
  'DVR / NVR Support',
  'recorder-compatibility',
  'select',
  NULL,
  false,
  '[{"value":"dvr-xvr","label":"Supports DVR / XVR"},{"value":"nvr-ip","label":"Supports NVR (IP / ONVIF)"},{"value":"dvr-nvr-hybrid","label":"Supports DVR / NVR (Hybrid)"},{"value":"standalone-app","label":"App-Based Only (No DVR / NVR)"}]'::jsonb,
  NULL
)
ON CONFLICT DO NOTHING;
--> statement-breakpoint
-- Keep CCTV Cameras Essential section focused on Camera Type, Connection Type, DVR/NVR Support, and Resolution
DO $$
DECLARE
  v_tpl uuid;
  v_rec uuid;
BEGIN
  SELECT id INTO v_tpl FROM "product_form_templates" WHERE "scope" = 'global' AND "slug" = 'cctv-cameras' LIMIT 1;
  SELECT id INTO v_rec FROM "master_attributes" WHERE "scope" = 'global' AND "slug" = 'recorder-compatibility' LIMIT 1;

  IF v_tpl IS NOT NULL THEN
    -- Move secondary fields to Additional Specifications (still pre-filled via defaults / presets)
    UPDATE "product_form_template_fields" AS f
    SET "section" = 'additional', "is_required" = false, "updated_at" = now()
    FROM "master_attributes" AS a
    WHERE f."template_id" = v_tpl
      AND f."attribute_id" = a."id"
      AND a."slug" IN ('camera-movement', 'power-supply', 'lens-size');

    -- Re-order Essential fields cleanly
    UPDATE "product_form_template_fields" AS f
    SET "sort_order" = v.ord, "updated_at" = now()
    FROM (VALUES
      ('camera-shape', 1),
      ('camera-connectivity', 2),
      ('resolution', 4),
      ('bnc-signal-format', 5),
      ('wifi-band', 6),
      ('cellular-network', 7),
      ('optical-zoom', 8)
    ) AS v(slug, ord)
    JOIN "master_attributes" AS a ON a."scope" = 'global' AND a."slug" = v.slug
    WHERE f."template_id" = v_tpl AND f."attribute_id" = a."id";

    IF v_rec IS NOT NULL THEN
      INSERT INTO "product_form_template_fields" ("template_id", "attribute_id", "section", "is_required", "sort_order", "default_value", "is_variant_option")
      VALUES (v_tpl, v_rec, 'essential', true, 3, 'null'::jsonb, false)
      ON CONFLICT ("template_id", "attribute_id") DO UPDATE
      SET "section" = 'essential', "is_required" = true, "sort_order" = 3, "updated_at" = now();
    END IF;
  END IF;
END $$;
