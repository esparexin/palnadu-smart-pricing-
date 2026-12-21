-- Phase 1: Idempotent CCTV & multi-business master data remediation without deleting IDs or fabricating missing specs.

-- 1. Extra global units for storage, bandwidth, and electrical/network specs
INSERT INTO "master_units" ("shop_id", "scope", "visibility", "name", "symbol", "slug")
VALUES
  (NULL, 'global', 'approved_global', 'Megabit Per Second', 'Mbps', 'mbps'),
  (NULL, 'global', 'approved_global', 'Terabyte', 'TB', 'terabyte'),
  (NULL, 'global', 'approved_global', 'Gigabyte', 'GB', 'gigabyte'),
  (NULL, 'global', 'approved_global', 'Channel', 'Ch', 'channel'),
  (NULL, 'global', 'approved_global', 'RPM', 'RPM', 'rpm')
ON CONFLICT DO NOTHING;
--> statement-breakpoint
-- 2. Separate camera attributes: Form Factor vs Movement vs Technology vs Multi-Value Connectivity vs Environment vs IP Rating

-- Safely preserve camera-movement='pan-tilt-zoom-ptz' for any existing product that stored 'ptz' in camera-shape before cleaning camera-shape options
UPDATE "products"
SET
  "specifications" = jsonb_set("specifications", '{camera-movement}', '"pan-tilt-zoom-ptz"'::jsonb, true),
  "updated_at" = now()
WHERE "specifications"->>'camera-shape' = 'ptz'
  AND NOT ("specifications" ? 'camera-movement');
--> statement-breakpoint
UPDATE "master_attributes"
SET
  "name" = 'Camera Form Factor',
  "options" = '[{"value":"bullet","label":"Bullet"},{"value":"dome","label":"Dome"},{"value":"turret","label":"Turret / Eyeball"},{"value":"box","label":"Box"},{"value":"cube","label":"Cube"},{"value":"fish-eye","label":"Fish-Eye"},{"value":"pinhole","label":"Pinhole"}]'::jsonb,
  "display_group" = 'Camera Architecture',
  "is_filterable" = true,
  "is_searchable" = true,
  "updated_at" = now()
WHERE "scope" = 'global'
  AND "slug" = 'camera-shape';
--> statement-breakpoint
UPDATE "master_attributes"
SET
  "name" = 'Camera Movement',
  "display_group" = 'Camera Architecture',
  "is_filterable" = true,
  "updated_at" = now()
WHERE "scope" = 'global'
  AND "slug" = 'camera-movement';
--> statement-breakpoint
UPDATE "master_attributes"
SET
  "conditional_rule" = '{"dependsOnAttributeSlug":"camera-movement","operator":"in","value":["pan-tilt-zoom-ptz","motorized-varifocal"]}'::jsonb,
  "updated_at" = now()
WHERE "scope" = 'global'
  AND "slug" = 'optical-zoom';
--> statement-breakpoint
-- Restore multi-value connectivity & normalize single legacy composite strings into multi-value arrays cleanly
UPDATE "products"
SET
  "specifications" = jsonb_set(
    "specifications",
    '{camera-connectivity}',
    CASE "specifications"->>'camera-connectivity'
      WHEN 'wi-fi-lan' THEN '["wi-fi","ethernet-ip"]'::jsonb
      WHEN 'wi-fi-sim' THEN '["wi-fi","sim-4g-5g"]'::jsonb
      WHEN '' THEN '[]'::jsonb
      ELSE jsonb_build_array("specifications"->>'camera-connectivity')
    END,
    false
  ),
  "updated_at" = now()
WHERE jsonb_typeof("specifications"->'camera-connectivity') = 'string';
--> statement-breakpoint
UPDATE "master_attributes"
SET
  "name" = 'Connectivity',
  "value_type" = 'multi_select',
  "allow_multiple" = true,
  "options" = '[{"value":"bnc","label":"Coaxial (BNC)"},{"value":"ethernet-ip","label":"LAN / Ethernet (IP)"},{"value":"wi-fi","label":"Wi-Fi"},{"value":"sim-4g-5g","label":"4G SIM"},{"value":"5g","label":"5G SIM"}]'::jsonb,
  "display_group" = 'Connectivity & Signals',
  "is_filterable" = true,
  "updated_at" = now()
WHERE "scope" = 'global'
  AND "slug" = 'camera-connectivity';
--> statement-breakpoint
UPDATE "master_attributes"
SET
  "conditional_rule" = '{"dependsOnAttributeSlug":"camera-connectivity","operator":"in","value":["bnc"]}'::jsonb,
  "updated_at" = now()
WHERE "scope" = 'global'
  AND "slug" = 'bnc-signal-format';
--> statement-breakpoint
UPDATE "master_attributes"
SET
  "conditional_rule" = '{"dependsOnAttributeSlug":"camera-connectivity","operator":"in","value":["wi-fi"]}'::jsonb,
  "updated_at" = now()
WHERE "scope" = 'global'
  AND "slug" = 'wifi-band';
--> statement-breakpoint
UPDATE "master_attributes"
SET
  "conditional_rule" = '{"dependsOnAttributeSlug":"camera-connectivity","operator":"in","value":["sim-4g-5g","5g"]}'::jsonb,
  "updated_at" = now()
WHERE "scope" = 'global'
  AND "slug" = 'cellular-network';
--> statement-breakpoint
-- Separate Installation Environment from IP Protection Rating
UPDATE "master_attributes"
SET
  "name" = 'Installation Environment',
  "options" = '[{"value":"indoor","label":"Indoor"},{"value":"outdoor","label":"Outdoor"},{"value":"indoor-outdoor","label":"Indoor & Outdoor"}]'::jsonb,
  "display_group" = 'Protection & Compliance',
  "is_filterable" = true,
  "updated_at" = now()
WHERE "scope" = 'global'
  AND "slug" = 'weatherproof-rating';
--> statement-breakpoint
INSERT INTO "master_attributes" (
  "shop_id", "scope", "visibility", "name", "slug", "value_type", "unit_id", "allow_multiple", "options", "conditional_rule",
  "display_group", "is_searchable", "is_filterable", "is_displayable", "schema_version"
)
VALUES
  (
    NULL, 'global', 'approved_global', 'Camera Technology', 'camera-technology', 'select', NULL, false,
    '[{"value":"analog-hd","label":"Analog HD"},{"value":"ip","label":"IP (Network)"},{"value":"hybrid-hd-ip","label":"Hybrid (HD / IP)"},{"value":"standalone-wireless","label":"Wireless Standalone"}]'::jsonb,
    NULL, 'Camera Architecture', true, true, true, 1
  ),
  (
    NULL, 'global', 'approved_global', 'IP Protection Rating', 'ip-rating', 'select', NULL, false,
    '[{"value":"none","label":"Unrated / None"},{"value":"ip65","label":"IP65"},{"value":"ip66","label":"IP66"},{"value":"ip67","label":"IP67"},{"value":"ip68","label":"IP68"}]'::jsonb,
    NULL, 'Protection & Compliance', true, true, true, 1
  )
ON CONFLICT DO NOTHING;
--> statement-breakpoint
UPDATE "master_attributes"
SET
  "min_value" = 0,
  "max_value" = 500,
  "step_value" = 5,
  "display_group" = 'Optics & Night Vision',
  "updated_at" = now()
WHERE "scope" = 'global'
  AND "slug" = 'ir-night-vision-range';
--> statement-breakpoint
-- 3. Convert channels & output-channels to validated numeric attributes and convert unambiguous '-ch' values safely
UPDATE "products"
SET
  "specifications" = jsonb_set(
    "specifications",
    '{channels}',
    to_jsonb(substring("specifications"->>'channels' FROM '^([0-9]+)-ch$')::int),
    false
  ),
  "updated_at" = now()
WHERE ("specifications"->>'channels') ~ '^[0-9]+-ch$';
--> statement-breakpoint
UPDATE "products"
SET
  "specifications" = jsonb_set(
    "specifications",
    '{output-channels}',
    to_jsonb(substring("specifications"->>'output-channels' FROM '^([0-9]+)-ch$')::int),
    false
  ),
  "updated_at" = now()
WHERE ("specifications"->>'output-channels') ~ '^[0-9]+-ch$';
--> statement-breakpoint
UPDATE "master_attributes"
SET
  "value_type" = 'number',
  "unit_id" = (SELECT id FROM "master_units" WHERE "scope" = 'global' AND "slug" = 'channel' LIMIT 1),
  "options" = '[]'::jsonb,
  "min_value" = 1,
  "max_value" = 256,
  "step_value" = 1,
  "display_group" = 'Recorder Capacity',
  "is_filterable" = true,
  "updated_at" = now()
WHERE "scope" = 'global'
  AND "slug" IN ('channels', 'output-channels');
--> statement-breakpoint
-- Ensure warranty & freeform text fields do not clutter faceted filters while remaining searchable & displayable
UPDATE "master_attributes"
SET
  "is_filterable" = false,
  "is_searchable" = true,
  "is_displayable" = true,
  "updated_at" = now()
WHERE "scope" = 'global'
  AND "slug" IN ('warranty', 'material-enclosure', 'display-output', 'dimensions-size', 'key-specification');
--> statement-breakpoint
-- 4. Restore complete CCTV Camera template fields (preserving existing camera template ID & assignments)
DO $$
DECLARE
  v_tpl uuid;
BEGIN
  SELECT id INTO v_tpl FROM "product_form_templates" WHERE "scope" = 'global' AND "slug" = 'cctv-cameras' LIMIT 1;
  IF v_tpl IS NOT NULL THEN
    INSERT INTO "product_form_template_fields" ("template_id", "attribute_id", "section", "is_required", "sort_order", "default_value", "is_variant_option")
    SELECT v_tpl, a.id, v.sec, v.req, v.ord, v.def::jsonb, v.var
    FROM (VALUES
      ('camera-shape', 'essential', false, 1, 'null', false),
      ('camera-technology', 'essential', false, 2, 'null', false),
      ('camera-movement', 'essential', false, 3, '"fixed"', false),
      ('camera-connectivity', 'essential', false, 4, 'null', false),
      ('recorder-compatibility', 'essential', false, 5, 'null', false),
      ('resolution', 'essential', true, 6, 'null', true),
      ('lens-size', 'additional', false, 7, '"3-6mm"', true),
      ('bnc-signal-format', 'additional', false, 8, '"4-in-1"', false),
      ('wifi-band', 'additional', false, 9, '"2-4-ghz"', false),
      ('cellular-network', 'additional', false, 10, '"4g-lte"', false),
      ('optical-zoom', 'additional', false, 11, 'null', false),
      ('ir-night-vision-range', 'additional', false, 12, 'null', false),
      ('night-vision-mode', 'additional', false, 13, 'null', false),
      ('power-supply', 'additional', false, 14, '["12v-dc"]', false),
      ('audio-support', 'additional', false, 15, 'null', false),
      ('storage-slot', 'additional', false, 16, 'null', false),
      ('weatherproof-rating', 'additional', false, 17, 'null', false),
      ('ip-rating', 'additional', false, 18, 'null', false),
      ('color', 'additional', false, 19, 'null', true),
      ('warranty', 'additional', false, 20, 'null', false)
    ) AS v(slug, sec, req, ord, def, var)
    JOIN "master_attributes" a ON a."scope" = 'global' AND a."slug" = v.slug
    ON CONFLICT ("template_id", "attribute_id") DO UPDATE
    SET "section" = EXCLUDED."section",
        "sort_order" = EXCLUDED."sort_order",
        "updated_at" = now();
  END IF;
END $$;
--> statement-breakpoint
-- 5. Add Recorder, Storage, Networking, and Cable/Accessory Global Attributes & Subcategories
INSERT INTO "master_attributes" (
  "shop_id", "scope", "visibility", "name", "slug", "value_type", "unit_id", "allow_multiple", "options", "conditional_rule",
  "min_value", "max_value", "step_value", "display_group", "is_searchable", "is_filterable", "is_displayable", "schema_version"
)
VALUES
  (
    NULL, 'global', 'approved_global', 'Incoming Bandwidth', 'recording-bandwidth-mbps', 'number',
    (SELECT id FROM "master_units" WHERE "scope" = 'global' AND "slug" = 'mbps' LIMIT 1),
    false, '[]'::jsonb, NULL, 1, 2000, 1, 'Recorder Capacity', true, true, true, 1
  ),
  (
    NULL, 'global', 'approved_global', 'Max Storage Capacity', 'max-storage-capacity-tb', 'number',
    (SELECT id FROM "master_units" WHERE "scope" = 'global' AND "slug" = 'terabyte' LIMIT 1),
    false, '[]'::jsonb, NULL, 1, 256, 1, 'Storage', true, true, true, 1
  ),
  (
    NULL, 'global', 'approved_global', 'Storage Form Factor', 'storage-form-factor', 'select', NULL, false,
    '[{"value":"3-5-inch","label":"3.5-inch (Desktop / NVR)"},{"value":"2-5-inch","label":"2.5-inch (Laptop / SATA)"},{"value":"m2-2280","label":"M.2 2280"},{"value":"microsd","label":"microSD Card"},{"value":"sd-card","label":"SD Card"}]'::jsonb,
    NULL, NULL, NULL, NULL, 'Storage Specifications', true, true, true, 1
  ),
  (
    NULL, 'global', 'approved_global', 'Storage Interface', 'storage-interface', 'select', NULL, false,
    '[{"value":"sata-iii","label":"SATA III (6Gbps)"},{"value":"nvme-pcie","label":"NVMe PCIe"},{"value":"uhs-i","label":"UHS-I / Class 10"},{"value":"usb-3","label":"USB 3.x"}]'::jsonb,
    NULL, NULL, NULL, NULL, 'Storage Specifications', true, true, true, 1
  ),
  (
    NULL, 'global', 'approved_global', 'Endurance / Workload Rating', 'endurance-rating', 'select', NULL, false,
    '[{"value":"surveillance-24x7","label":"Surveillance 24x7"},{"value":"enterprise","label":"Enterprise / NAS"},{"value":"standard-desktop","label":"Standard Desktop / Client"}]'::jsonb,
    NULL, NULL, NULL, NULL, 'Storage Specifications', true, true, true, 1
  ),
  (
    NULL, 'global', 'approved_global', 'Speed Class', 'speed-class', 'select', NULL, false,
    '[{"value":"class-10-u1","label":"Class 10 / U1"},{"value":"u3-v30","label":"U3 / V30"},{"value":"v60-v90","label":"V60 / V90"}]'::jsonb,
    NULL, NULL, NULL, NULL, 'Storage Specifications', true, true, true, 1
  ),
  (
    NULL, 'global', 'approved_global', 'Uplink Ports', 'uplink-ports', 'number', NULL, false, '[]'::jsonb, NULL,
    0, 16, 1, 'Networking Ports & PoE', true, true, true, 1
  ),
  (
    NULL, 'global', 'approved_global', 'PoE Standard', 'poe-standard', 'select', NULL, false,
    '[{"value":"802-3af","label":"IEEE 802.3af (PoE)"},{"value":"802-3at","label":"IEEE 802.3at (PoE+)"},{"value":"802-3bt","label":"IEEE 802.3bt (PoE++)"},{"value":"passive-poe","label":"Passive PoE"}]'::jsonb,
    NULL, NULL, NULL, NULL, 'Networking Ports & PoE', true, true, true, 1
  ),
  (
    NULL, 'global', 'approved_global', 'Connector Type', 'connector-type', 'select', NULL, false,
    '[{"value":"bnc","label":"BNC"},{"value":"dc-barrel","label":"DC Barrel (5.5x2.1mm)"},{"value":"rj45","label":"RJ45"},{"value":"hdmi","label":"HDMI"},{"value":"fiber-sc-lc","label":"Fiber (SC / LC)"}]'::jsonb,
    NULL, NULL, NULL, NULL, 'Cables & Connectors', true, true, true, 1
  ),
  (
    NULL, 'global', 'approved_global', 'Conductor Material', 'conductor-material', 'select', NULL, false,
    '[{"value":"pure-copper","label":"Pure Copper (CU)"},{"value":"cca","label":"CCA (Copper Clad Aluminum)"},{"value":"ccs","label":"CCS (Copper Clad Steel)"}]'::jsonb,
    NULL, NULL, NULL, NULL, 'Cables & Connectors', true, true, true, 1
  ),
  (
    NULL, 'global', 'approved_global', 'Mounting Type', 'mounting-type', 'select', NULL, false,
    '[{"value":"wall-mount","label":"Wall Mount"},{"value":"ceiling-mount","label":"Ceiling / Pendant Mount"},{"value":"pole-mount","label":"Pole Mount"},{"value":"junction-box","label":"Junction / PVC Box"}]'::jsonb,
    NULL, NULL, NULL, NULL, 'Installation & Mounting', true, true, true, 1
  )
ON CONFLICT DO NOTHING;
--> statement-breakpoint
-- 6. Dedicated Storage root category (promoting Storage out of other-custom-products without breaking IDs/links)
INSERT INTO "categories" ("shop_id", "scope", "visibility", "parent_id", "name", "slug")
VALUES (NULL, 'global', 'approved_global', NULL, 'Storage & Memory', 'storage-memory')
ON CONFLICT DO NOTHING;
--> statement-breakpoint
-- Re-parent existing global storage-hdd-ssd-microsd subcategory under Storage & Memory root if currently under other-custom-products
UPDATE "categories" AS child
SET
  "parent_id" = root."id",
  "updated_at" = now()
FROM "categories" AS root, "categories" AS old_parent
WHERE child."scope" = 'global'
  AND child."slug" = 'storage-hdd-ssd-microsd'
  AND root."scope" = 'global'
  AND root."slug" = 'storage-memory'
  AND child."parent_id" = old_parent."id"
  AND old_parent."slug" = 'other-custom-products';
--> statement-breakpoint
-- Seed dedicated subcategories cleanly under Storage, Networking, and CCTV Accessories/Cables
INSERT INTO "categories" ("shop_id", "scope", "visibility", "parent_id", "name", "slug")
SELECT NULL, 'global', 'approved_global', p."id", v."name", v."slug"
FROM (VALUES
  ('storage-memory', 'Surveillance HDDs', 'surveillance-hdd'),
  ('storage-memory', 'General HDDs', 'general-hdd'),
  ('storage-memory', 'Solid State Drives (SSD)', 'ssd-drives'),
  ('storage-memory', 'Memory Cards', 'memory-cards'),
  ('networking-equipment', 'PoE Switches', 'poe-switches'),
  ('networking-equipment', 'Network Switches', 'network-switches'),
  ('networking-equipment', 'Wi-Fi Routers', 'routers'),
  ('networking-equipment', 'Access Points', 'access-points'),
  ('networking-equipment', 'PoE Injectors', 'poe-injectors'),
  ('cctv-accessories-power-connectors', 'HDMI Cables', 'hdmi-cables'),
  ('cctv-accessories-power-connectors', 'DC Power Cables', 'dc-power-cables'),
  ('cctv-accessories-power-connectors', 'RJ45 Connectors', 'rj45-connectors'),
  ('cctv-accessories-power-connectors', 'PVC & Junction Boxes', 'pvc-junction-boxes'),
  ('cctv-accessories-power-connectors', 'Camera Mounts & Brackets', 'camera-mounts-brackets'),
  ('laptops-desktops', 'Laptops', 'laptops'),
  ('laptops-desktops', 'Desktops & Workstations', 'desktops-workstations'),
  ('laptops-desktops', 'Computer Components', 'computer-components'),
  ('laptops-desktops', 'Computer Accessories', 'computer-accessories')
) AS v("parent_slug", "name", "slug")
JOIN "categories" AS p ON p."scope" = 'global' AND p."slug" = v."parent_slug"
ON CONFLICT DO NOTHING;
--> statement-breakpoint
-- Seed reusable Global Storage & Memory template and wire new Networking / Recorder / Accessory fields
INSERT INTO "product_form_templates" ("shop_id", "scope", "visibility", "name", "slug", "description")
VALUES (
  NULL, 'global', 'approved_global', 'Storage & Memory', 'storage-memory',
  'Reusable storage specifications for Surveillance HDDs, General HDDs, SSDs, and microSD cards.'
)
ON CONFLICT DO NOTHING;
--> statement-breakpoint
DO $$
DECLARE
  v_storage_tpl uuid;
  v_storage_cat uuid;
  v_rec_tpl uuid;
  v_net_tpl uuid;
  v_acc_tpl uuid;
BEGIN
  SELECT id INTO v_storage_tpl FROM "product_form_templates" WHERE "scope" = 'global' AND "slug" = 'storage-memory' LIMIT 1;
  SELECT id INTO v_storage_cat FROM "categories" WHERE "scope" = 'global' AND "slug" = 'storage-memory' LIMIT 1;
  IF v_storage_tpl IS NOT NULL THEN
    INSERT INTO "product_form_template_fields" ("template_id", "attribute_id", "section", "is_required", "sort_order", "default_value", "is_variant_option")
    SELECT v_storage_tpl, a.id, v.sec, v.req, v.ord, v.def::jsonb, v.var
    FROM (VALUES
      ('storage-capacity', 'essential', true, 1, 'null', true),
      ('storage-interface', 'essential', true, 2, 'null', false),
      ('storage-form-factor', 'essential', true, 3, 'null', false),
      ('endurance-rating', 'additional', false, 4, 'null', false),
      ('speed-class', 'additional', false, 5, 'null', false),
      ('warranty', 'additional', false, 6, 'null', false)
    ) AS v(slug, sec, req, ord, def, var)
    JOIN "master_attributes" a ON a."scope" = 'global' AND a."slug" = v.slug
    ON CONFLICT ("template_id", "attribute_id") DO NOTHING;
    IF v_storage_cat IS NOT NULL THEN
      INSERT INTO "category_template_assignments" ("shop_id", "scope", "category_id", "template_id")
      VALUES (NULL, 'global', v_storage_cat, v_storage_tpl)
      ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  SELECT id INTO v_rec_tpl FROM "product_form_templates" WHERE "scope" = 'global' AND "slug" = 'dvr-nvr-xvr' LIMIT 1;
  IF v_rec_tpl IS NOT NULL THEN
    INSERT INTO "product_form_template_fields" ("template_id", "attribute_id", "section", "is_required", "sort_order", "default_value", "is_variant_option")
    SELECT v_rec_tpl, a.id, 'additional', false, v.ord, 'null'::jsonb, false
    FROM (VALUES ('recording-bandwidth-mbps', 10), ('max-storage-capacity-tb', 11)) AS v(slug, ord)
    JOIN "master_attributes" a ON a."scope" = 'global' AND a."slug" = v.slug
    ON CONFLICT ("template_id", "attribute_id") DO NOTHING;
  END IF;

  SELECT id INTO v_net_tpl FROM "product_form_templates" WHERE "scope" = 'global' AND "slug" = 'networking-equipment' LIMIT 1;
  IF v_net_tpl IS NOT NULL THEN
    INSERT INTO "product_form_template_fields" ("template_id", "attribute_id", "section", "is_required", "sort_order", "default_value", "is_variant_option")
    SELECT v_net_tpl, a.id, 'additional', false, v.ord, 'null'::jsonb, false
    FROM (VALUES ('poe-ports', 9), ('uplink-ports', 10), ('poe-standard', 11)) AS v(slug, ord)
    JOIN "master_attributes" a ON a."scope" = 'global' AND a."slug" = v.slug
    ON CONFLICT ("template_id", "attribute_id") DO NOTHING;
  END IF;

  SELECT id INTO v_acc_tpl FROM "product_form_templates" WHERE "scope" = 'global' AND "slug" = 'cctv-accessories-power-connectors' LIMIT 1;
  IF v_acc_tpl IS NOT NULL THEN
    INSERT INTO "product_form_template_fields" ("template_id", "attribute_id", "section", "is_required", "sort_order", "default_value", "is_variant_option")
    SELECT v_acc_tpl, a.id, 'additional', false, v.ord, 'null'::jsonb, false
    FROM (VALUES ('connector-type', 8), ('conductor-material', 9), ('mounting-type', 10)) AS v(slug, ord)
    JOIN "master_attributes" a ON a."scope" = 'global' AND a."slug" = v.slug
    ON CONFLICT ("template_id", "attribute_id") DO NOTHING;
  END IF;
END $$;
--> statement-breakpoint
-- 7. Safely flag ambiguous / malformed specs for seller confirmation without fabricating specs or deleting product IDs
UPDATE "products"
SET
  "spec_review_required" = true,
  "updated_at" = now()
WHERE (
  "specifications"->>'warranty' IN ('`', '-', 'N/A', 'na')
  OR (
    "specifications"->>'weatherproof-rating' = 'outdoor'
    AND NOT ("specifications" ? 'ip-rating')
  )
  OR (
    ("name" ILIKE '%Box Camera%' AND "specifications"->>'camera-shape' IN ('dome', 'bullet'))
    OR ("name" ILIKE '%5MP%' AND "specifications"->>'resolution' = '4mp')
    OR ("name" ILIKE '%Built-in Mic%' AND "specifications"->>'audio-support' = 'none')
  )
);
