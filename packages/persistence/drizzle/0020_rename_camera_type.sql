-- Rename Camera Shape display label to Camera Type while preserving camera-shape slug for existing product compatibility
UPDATE "master_attributes"
SET
  "name" = 'Camera Type',
  "updated_at" = now()
WHERE "scope" = 'global'
  AND "slug" = 'camera-shape';
--> statement-breakpoint
UPDATE "product_form_templates"
SET
  "description" = 'Separates camera type, movement, connectivity (BNC, IP, Wi-Fi, SIM & hybrid), and power supply.',
  "updated_at" = now()
WHERE "scope" = 'global'
  AND "slug" = 'cctv-cameras';
