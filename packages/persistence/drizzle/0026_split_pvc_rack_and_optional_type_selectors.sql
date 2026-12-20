-- Split PVC Box and Rack as distinct CCTV accessory options and make Camera Type / Accessory Type optional
-- since Quick Setup selects item types directly without requiring redundant form dropdowns.

UPDATE "master_attributes"
SET
  "options" = '[{"value":"smps","label":"SMPS Power Supply"},{"value":"dc-adapter","label":"DC Power Adapter"},{"value":"bnc-connector","label":"BNC Connector"},{"value":"dc-pin","label":"DC Pin"},{"value":"coaxial-cable","label":"Coaxial Cable (3+1 / RG6)"},{"value":"cat6-cable","label":"Network / Cat6 / LAN Cable"},{"value":"pvc-box","label":"PVC Box"},{"value":"rack","label":"DVR / Network Rack"},{"value":"balun","label":"Video Balun"}]'::jsonb,
  "updated_at" = now()
WHERE "scope" = 'global'
  AND "slug" = 'cctv-accessory-type';
--> statement-breakpoint

UPDATE "products"
SET
  "specifications" = jsonb_set("specifications", '{cctv-accessory-type}', '"pvc-box"'::jsonb, false),
  "updated_at" = now()
WHERE "specifications"->>'cctv-accessory-type' = 'pvc-rack-box';
--> statement-breakpoint

UPDATE "product_form_template_fields" AS f
SET
  "is_required" = false,
  "updated_at" = now()
FROM "master_attributes" AS a
WHERE f."attribute_id" = a."id"
  AND a."scope" = 'global'
  AND a."slug" IN ('camera-shape', 'cctv-accessory-type');
