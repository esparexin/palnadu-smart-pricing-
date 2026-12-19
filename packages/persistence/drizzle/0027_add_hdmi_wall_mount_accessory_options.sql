-- Add HDMI Cable and Wall Mount / Bracket to CCTV accessory types and enable Cable Length on HDMI cables.

UPDATE "master_attributes"
SET
  "options" = '[{"value":"smps","label":"SMPS Power Supply"},{"value":"dc-adapter","label":"DC Power Adapter"},{"value":"bnc-connector","label":"BNC Connector"},{"value":"dc-pin","label":"DC Pin"},{"value":"coaxial-cable","label":"Coaxial Cable (3+1 / RG6)"},{"value":"cat6-cable","label":"Network / Cat6 / LAN Cable"},{"value":"hdmi-cable","label":"HDMI / Display Cable"},{"value":"pvc-box","label":"PVC Box"},{"value":"rack","label":"DVR / Network Rack"},{"value":"wall-mount","label":"Wall Mount / Bracket"},{"value":"balun","label":"Video Balun"}]'::jsonb,
  "updated_at" = now()
WHERE "scope" = 'global'
  AND "slug" = 'cctv-accessory-type';
--> statement-breakpoint

UPDATE "master_attributes"
SET
  "conditional_rule" = '{"dependsOnAttributeSlug":"cctv-accessory-type","operator":"in","value":["coaxial-cable","cat6-cable","hdmi-cable"]}'::jsonb,
  "updated_at" = now()
WHERE "scope" = 'global'
  AND "slug" = 'cable-length';
