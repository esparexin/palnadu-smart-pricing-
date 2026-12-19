-- Add 2.4MP option to DVR / NVR Max Resolution Supported
UPDATE "master_attributes"
SET
  "options" = '[{"value":"1080p","label":"1080p (2MP)"},{"value":"2-4mp","label":"2.4MP"},{"value":"4mp","label":"4MP"},{"value":"5mp","label":"5MP"},{"value":"8mp-4k","label":"8MP (4K)"},{"value":"12mp","label":"12MP"}]'::jsonb,
  "updated_at" = now()
WHERE "scope" = 'global'
  AND "slug" = 'max-resolution-supported';
