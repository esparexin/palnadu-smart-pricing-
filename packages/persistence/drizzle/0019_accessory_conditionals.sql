-- Refine CCTV Accessories conditional fields so passive connectors & cables do not prompt for Voltage/Current
UPDATE "product_form_template_fields" AS f
SET
  "conditional_rule_override" = '{"dependsOnAttributeSlug":"cctv-accessory-type","operator":"in","value":["smps","dc-adapter"]}'::jsonb,
  "updated_at" = now()
FROM "product_form_templates" AS t, "master_attributes" AS a
WHERE f."template_id" = t."id"
  AND f."attribute_id" = a."id"
  AND t."scope" = 'global'
  AND t."slug" = 'cctv-accessories-power-connectors'
  AND a."slug" IN ('output-voltage', 'current-rating');
--> statement-breakpoint
-- Clarify cable option label for shop owners looking for Network Cable
UPDATE "master_attributes"
SET
  "options" = '[{"value":"smps","label":"SMPS Power Supply"},{"value":"dc-adapter","label":"DC Power Adapter"},{"value":"bnc-connector","label":"BNC Connector"},{"value":"dc-pin","label":"DC Pin"},{"value":"coaxial-cable","label":"Coaxial Cable (3+1 / RG6)"},{"value":"cat6-cable","label":"Network / Cat6 / LAN Cable"},{"value":"pvc-rack-box","label":"PVC Box / Rack"},{"value":"balun","label":"Video Balun"}]'::jsonb,
  "updated_at" = now()
WHERE "scope" = 'global'
  AND "slug" = 'cctv-accessory-type';
--> statement-breakpoint
-- Add intuitive starter subcategories under existing global parent categories (inherited templates apply automatically)
INSERT INTO "categories" ("shop_id", "scope", "visibility", "parent_id", "name", "slug")
SELECT NULL, 'global', 'approved_global', p."id", v."name", v."slug"
FROM (VALUES
  ('cctv-cameras', 'Dome Cameras', 'dome-cameras'),
  ('cctv-cameras', 'Bullet Cameras', 'bullet-cameras'),
  ('cctv-cameras', 'PTZ & Wi-Fi / 4G Cameras', 'ptz-wifi-4g-cameras'),
  ('dvr-nvr-xvr', 'DVR Recorders', 'dvr-recorders'),
  ('dvr-nvr-xvr', 'NVR (IP Recorders)', 'nvr-recorders'),
  ('dvr-nvr-xvr', 'XVR (Hybrid Recorders)', 'xvr-recorders'),
  ('cctv-accessories-power-connectors', 'SMPS Power Supplies', 'smps-power-supplies'),
  ('cctv-accessories-power-connectors', 'BNC & DC Connectors', 'bnc-dc-connectors'),
  ('cctv-accessories-power-connectors', 'CCTV & Network Cables', 'cctv-network-cables'),
  ('other-custom-products', 'Storage (HDD / SSD / MicroSD)', 'storage-hdd-ssd-microsd')
) AS v("parent_slug", "name", "slug")
JOIN "categories" AS p ON p."scope" = 'global' AND p."slug" = v."parent_slug"
ON CONFLICT DO NOTHING;
