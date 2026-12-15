import { stringifyCsv } from './csv.js';

export function getImportTemplateCsv(): string {
  const headers = [
    'row_type',
    'product_id',
    'variant_id',
    'sku',
    'name',
    'slug',
    'brand_name',
    'category_name',
    'description',
    'status',
    'mrp_paise',
    'selling_price_paise',
    'image_urls',
  ];
  const sampleRows = [
    {
      sku: 'PROD-001',
      name: 'Industrial Widget A',
      slug: 'industrial-widget-a',
      brand_name: 'Acme Heavy',
      category_name: 'Tools & Machinery',
      description: 'Heavy-duty industrial widget for high torque applications',
      status: 'draft',
      mrp_paise: 150000,
      selling_price_paise: 120000,
    },
    {
      row_type: 'product',
      name: 'Standard Precision Drill',
      slug: 'standard-precision-drill',
      brand_name: 'Acme Heavy',
      category_name: 'Tools & Machinery',
      description: 'Precision electric drill 500W',
      status: 'draft',
      mrp_paise: 250000,
      selling_price_paise: 210000,
    },
  ];
  return stringifyCsv(headers, sampleRows);
}

export function parsePaise(val: unknown, isRupees = false): number | undefined {
  if (val === null || val === undefined || val === '') return undefined;
  const text = String(val).trim();
  if (!(isRupees ? /^\d+(?:\.\d{1,2})?$/ : /^\d+$/).test(text)) return NaN;
  const num = Number(text);

  return isRupees ? Math.round(num * 100) : Math.round(num);
}

function parseAmount(
  raw: Record<string, string>,
  paiseKeys: string[],
  rupeeKeys: string[],
): number | undefined {
  for (const k of paiseKeys) {
    if (raw[k] !== undefined && raw[k] !== '') {
      return parsePaise(raw[k], false);
    }
  }
  for (const k of rupeeKeys) {
    if (raw[k] !== undefined && raw[k] !== '') {
      return parsePaise(raw[k], true);
    }
  }
  return undefined;
}

export function normalizeRow(raw: Record<string, string>): Record<string, unknown> {
  const findVal = (...keys: string[]) => {
    for (const k of keys) {
      if (raw[k]?.trim()) return raw[k].trim();
    }
    return undefined;
  };
  return {
    rowType: findVal('row_type')?.toLowerCase(),
    productId: findVal('product_id')?.toLowerCase(),
    variantId: findVal('variant_id')?.toLowerCase(),
    sku: findVal('sku', 'SKU', 'Sku'),
    name: findVal('name', 'Name', 'product_name', 'Product Name'),
    slug: findVal('slug', 'Slug'),
    brandName: findVal('brand_name', 'brand', 'Brand', 'Brand Name'),
    categoryName: findVal('category_name', 'category', 'Category', 'Category Name'),
    description: findVal('description', 'Description', 'desc'),
    status: findVal('status', 'Status')?.toLowerCase(),
    mrpPaise: parseAmount(raw, ['mrp_paise'], ['mrp', 'MRP']),
    sellingPricePaise: parseAmount(
      raw,
      ['selling_price_paise'],
      ['selling_price', 'price', 'Price'],
    ),
    imageUrls: (() => {
      const v = (findVal('image_urls', 'images', 'image_url', 'Image URLs', 'Images') ?? '').trim();
      if (!v) return undefined;
      const urls = v
        .split(/[;|]/)
        .map((u) => u.trim())
        .filter(Boolean);
      return urls.length > 0 ? urls : undefined;
    })(),
  };
}
