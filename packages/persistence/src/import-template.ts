import { rupeesToPaise } from '@palnadu/contracts';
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
    'product_role',
    'model',
    'mpn',
    'barcode',
    'gtin',
    'description',
    'status',
    'mrp_paise',
    'selling_price_paise',
    'image_urls',
  ];
  const sampleRows = [
    {
      row_type: 'product',
      sku: 'CP-4MP-DOME-01',
      name: 'CP Plus 4MP Fixed Dome Camera',
      slug: 'cp-plus-4mp-fixed-dome-camera',
      brand_name: 'CP Plus',
      category_name: 'CCTV & Surveillance Systems',
      description: '4MP IP dome camera with 30m IR night vision',
      status: 'draft',
      mrp_paise: 420000,
      selling_price_paise: 345000,
    },
    {
      row_type: 'product',
      sku: 'HIK-8CH-NVR-01',
      name: 'Hikvision 8-Channel PoE NVR',
      slug: 'hikvision-8-channel-poe-nvr',
      brand_name: 'Hikvision',
      category_name: 'Network Video Recorders',
      description: '8-channel 4K PoE NVR supporting up to 8MP recording',
      status: 'draft',
      mrp_paise: 1250000,
      selling_price_paise: 980000,
    },
  ];
  return stringifyCsv(headers, sampleRows);
}

export function parsePaise(val: unknown, isRupees = false): number | undefined {
  if (val === null || val === undefined || val === '') return undefined;
  const text = String(val).trim();
  if (!(isRupees ? /^\d+(?:\.\d{1,2})?$/ : /^\d+$/).test(text)) return NaN;
  return isRupees ? rupeesToPaise(text) : Math.round(Number(text));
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
    productRole: findVal('product_role', 'role', 'Product Role')?.toLowerCase(),
    model: findVal('model', 'Model', 'model_number'),
    mpn: findVal('mpn', 'MPN'),
    barcode: findVal('barcode', 'Barcode'),
    gtin: findVal('gtin', 'GTIN'),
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
