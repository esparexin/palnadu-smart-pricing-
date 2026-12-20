-- Keep only Indoor and Outdoor under Indoor / Outdoor placement while preserving slug compatibility
UPDATE "master_attributes"
SET
  "name" = 'Indoor / Outdoor',
  "options" = '[{"value":"indoor","label":"Indoor"},{"value":"outdoor","label":"Outdoor"}]'::jsonb,
  "updated_at" = now()
WHERE "scope" = 'global'
  AND "slug" = 'weatherproof-rating';
