CREATE INDEX IF NOT EXISTS "products_specifications_gin_idx" ON "products" USING gin ("specifications");
