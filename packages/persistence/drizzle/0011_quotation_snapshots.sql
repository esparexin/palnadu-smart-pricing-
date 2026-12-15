ALTER TABLE "quotation_items" ADD COLUMN "product_name" text;
--> statement-breakpoint
ALTER TABLE "quotation_items" ADD COLUMN "product_slug" text;
--> statement-breakpoint
ALTER TABLE "quotation_items" ADD COLUMN "variant_model" text;
--> statement-breakpoint
ALTER TABLE "quotation_items" ADD COLUMN "sku" text;
--> statement-breakpoint
-- Legacy descriptions can only be frozen from current master data; original values are unavailable.
UPDATE quotation_items AS item SET product_name = product.name, product_slug = product.slug
FROM products AS product WHERE item.product_id = product.id;
--> statement-breakpoint
UPDATE quotation_items AS item SET variant_model = variant.model, sku = variant.sku
FROM product_variants AS variant WHERE item.variant_id = variant.id;
--> statement-breakpoint
ALTER TABLE "quotation_items" ALTER COLUMN "product_name" SET NOT NULL;
--> statement-breakpoint
ALTER TABLE "quotation_items" ALTER COLUMN "product_slug" SET NOT NULL;
