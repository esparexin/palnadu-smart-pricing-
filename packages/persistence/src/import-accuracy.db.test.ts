import { parseCsv, stringifyCsv } from './csv.js';
import { exportProductsToCsv } from './export-service.js';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { eq } from 'drizzle-orm';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { parseServerConfig } from '@palnadu/server-config';
import { createDatabase } from './client.js';
import { products, productVariants, productImages } from './schema.js';
import { validateAndPreviewImport } from './import-service.js';
import { commitImportBatch } from './import-commit-service.js';
import { createQuotationEnquiry, findQuotationById } from './quotations.js';
import { DEFAULT_SHOP_ID } from './shops.schema.js';

const url = process.env.TEST_DATABASE_URL;
if (!url) throw new Error('Disposable TEST_DATABASE_URL required');
const database = createDatabase(parseServerConfig({ DATABASE_URL: url, NODE_ENV: 'test' }));
const db = database.db;
beforeAll(() =>
  migrate(db, { migrationsFolder: fileURLToPath(new URL('../drizzle', import.meta.url)) }),
);
afterAll(() => database.close());

async function fixture() {
  const slug = randomUUID();
  const [product] = await db
    .insert(products)
    .values({
      name: 'Camera',
      slug,
      status: 'published',
      description: 'Preserve',
      mrpPaise: 2000,
      offerPricePaise: 1200,
    })
    .returning();
  const productId = product.id;
  await db
    .insert(productImages)
    .values([1, 2].map((i) => ({ productId, url: 'https://example.test/' + i })));
  const [target, sibling, inherited] = await db
    .insert(productVariants)
    .values([
      { productId, sku: slug, offerPricePaise: 1100 },
      { productId, offerPricePaise: 1000 },
      { productId },
    ])
    .returning();
  return { product, target, sibling, inherited };
}

const preview = (csvContent: string) =>
  validateAndPreviewImport(db, DEFAULT_SHOP_ID, { csvContent, mode: 'update_existing' });
const variant = (id: string) =>
  db
    .select()
    .from(productVariants)
    .where(eq(productVariants.id, id))
    .then((rows) => rows[0]);

it('targets only one variant and preserves the historical quotation', async () => {
  const { product, target, sibling, inherited } = await fixture();
  const quote = await createQuotationEnquiry(db, DEFAULT_SHOP_ID, {
    customerName: 'Test Buyer',
    items: [{ productId: product.id, variantId: target.id, quantity: 2 }],
  });
  const original = await findQuotationById(db, DEFAULT_SHOP_ID, quote.id);
  const batch = await preview(
    ['sku,name,selling_price_paise', [target.sku, product.name, 900].join(',')].join('\n'),
  );
  expect(batch.errors).toEqual([]);
  await commitImportBatch(db, DEFAULT_SHOP_ID, batch.batchId);
  expect((await variant(target.id)).offerPricePaise).toBe(900);
  expect(await variant(sibling.id)).toEqual(sibling);
  expect(await variant(inherited.id)).toEqual(inherited);
  expect(await db.select().from(products).where(eq(products.id, product.id))).toEqual([product]);
  expect(await findQuotationById(db, DEFAULT_SHOP_ID, quote.id)).toEqual(original);
});

it('round-trips exported prices and IDs without SKU, preserving zero and inheritance', async () => {
  const { product, sibling, inherited } = await fixture();
  const { headers, rows } = parseCsv(
    await exportProductsToCsv(db, DEFAULT_SHOP_ID, { includePricing: true }),
  );
  const selected = rows.filter((r) => r.product_id === product.id);
  expect(selected).toHaveLength(4);
  const base = selected.find((r) => r.row_type === 'product')!;
  const override = selected.find((r) => r.variant_id === sibling.id)!;
  expect(base.selling_price_paise).toBe('1200');
  expect(override.sku).toBe('');
  expect(selected.find((r) => r.variant_id === inherited.id)?.selling_price_paise).toBe('');
  base.selling_price_paise = '1300';
  override.selling_price_paise = '0';
  const batch = await preview(stringifyCsv(headers, selected));
  expect(batch.errors).toEqual([]);
  expect(batch.previewRows[0].changes.join()).toContain('inherit');
  const run = () => commitImportBatch(db, DEFAULT_SHOP_ID, batch.batchId);
  const [first, second] = await Promise.all([run(), run()]);
  expect(first).toEqual(second);
  expect(first).toMatchObject({ appliedRows: 2, skippedRows: 2 });
  expect((await variant(sibling.id)).offerPricePaise).toBe(0);
  expect(await variant(inherited.id)).toEqual(inherited);
  expect(
    (await db.select().from(products).where(eq(products.id, product.id)))[0].offerPricePaise,
  ).toBe(1300);
});

it('blocks every write for conflicts, foreign variants, unknown targets, duplicates and bad amounts', async () => {
  const { product, target, sibling } = await fixture();
  const other = await fixture();
  const batch = await preview(
    [
      'product_id,variant_id,sku,selling_price_paise',
      [product.id, target.id, '', 900],
      [other.product.id, target.id, '', 1],
      [product.id, target.id, 'wrong', 1],
      [randomUUID(), '', '', 1],
      [product.id, sibling.id, '', 'bad'],
      [product.id, '', '', 1],
      [product.id, '', '', 2],
    ]
      .map((r) => (typeof r === 'string' ? r : r.join(',')))
      .join('\n'),
  );
  expect(batch.invalidRows).toBe(6);
  await expect(commitImportBatch(db, DEFAULT_SHOP_ID, batch.batchId)).rejects.toThrow(
    /every row valid/,
  );
  expect(await variant(target.id)).toEqual(target);
  expect(await variant(other.target.id)).toEqual(other.target);
});

it('blocks stale slug previews and leaves the updated master intact', async () => {
  const { product } = await fixture();
  const batch = await preview('slug,selling_price_paise\n' + product.slug + ',950');
  expect(batch.errors).toEqual([]);
  await db.update(products).set({ offerPricePaise: 1050 }).where(eq(products.id, product.id));
  await expect(commitImportBatch(db, DEFAULT_SHOP_ID, batch.batchId)).rejects.toThrow(
    /changed after preview/,
  );
  expect(
    (await db.select().from(products).where(eq(products.id, product.id)))[0].offerPricePaise,
  ).toBe(1050);
});

it('creates a base product once, without a synthetic variant', async () => {
  const slug = randomUUID();
  const batch = await validateAndPreviewImport(db, DEFAULT_SHOP_ID, {
    mode: 'create_only',
    csvContent: 'name,slug,price\nBasic,' + slug + ',12.35',
  });
  const run = () => commitImportBatch(db, DEFAULT_SHOP_ID, batch.batchId);
  await Promise.all([run(), run()]);
  const created = await db.select().from(products).where(eq(products.slug, slug));
  expect(created).toHaveLength(1);
  expect(created[0].offerPricePaise).toBe(1235);
  expect(
    await db.select().from(productVariants).where(eq(productVariants.productId, created[0].id)),
  ).toHaveLength(0);
});

it('rolls back earlier writes if a later insert fails', async () => {
  const slug = randomUUID();
  const batch = await validateAndPreviewImport(db, DEFAULT_SHOP_ID, {
    mode: 'create_only',
    csvContent: 'name,slug,brand_name\nFirst,' + slug + ',\nSecond,' + randomUUID() + ',!!!',
  });
  expect(batch.errors).toEqual([]);
  await expect(commitImportBatch(db, DEFAULT_SHOP_ID, batch.batchId)).rejects.toThrow(
    /slug for brand/,
  );
  expect(await db.select().from(products).where(eq(products.slug, slug))).toHaveLength(0);
});

it('rejects invalid amounts and effective prices, and preserves blank fields', async () => {
  const { product, target } = await fixture();
  const bad = await preview(
    'product_id,variant_id,mrp_paise,selling_price_paise\n' +
      product.id +
      ',' +
      target.id +
      ',,not-a-price',
  );
  expect(bad.invalidRows).toBe(1);
  const invalid = await preview(
    'product_id,variant_id,selling_price_paise\n' + product.id + ',' + target.id + ',2100',
  );
  expect(invalid.errors[0]?.field).toBe('pricing');
  const batch = await preview(
    'product_id,name,status,description,mrp_paise,selling_price_paise\n' +
      product.id +
      ',Renamed,,,,',
  );
  expect(batch.errors).toEqual([]);
  await commitImportBatch(db, DEFAULT_SHOP_ID, batch.batchId);
  expect((await db.select().from(products).where(eq(products.id, product.id)))[0]).toMatchObject({
    name: 'Renamed',
    status: 'published',
    description: 'Preserve',
    mrpPaise: 2000,
    offerPricePaise: 1200,
  });
  expect(await variant(target.id)).toEqual(target);
  const csv = await exportProductsToCsv(db, DEFAULT_SHOP_ID, { includePricing: false });
  expect(parseCsv(csv).headers).not.toContain('selling_price_paise');
});
