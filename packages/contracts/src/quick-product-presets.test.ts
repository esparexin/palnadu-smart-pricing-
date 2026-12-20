import { describe, expect, it } from 'vitest';
import {
  PRODUCT_GROUPS,
  ProductGroupSchema,
  QUICK_PRODUCT_PRESETS,
  QuickProductPresetSchema,
} from './quick-product-presets.js';
import {
  getRelatedCategoryIds,
  inferProductGroupFromSelection,
  resolveMatchedQuickPresets,
} from './quick-product-presets-helpers.js';

describe('Quick product presets SSOT', () => {
  it('validates all groups and presets with unique identifiers', () => {
    const groupIds = new Set(PRODUCT_GROUPS.map((g) => g.id));
    expect(groupIds.size).toBe(PRODUCT_GROUPS.length);
    for (const g of PRODUCT_GROUPS) {
      expect(ProductGroupSchema.parse(g)).toEqual(g);
    }

    const presetIds = new Set(QUICK_PRODUCT_PRESETS.map((p) => p.id));
    expect(presetIds.size).toBe(QUICK_PRODUCT_PRESETS.length);
    for (const p of QUICK_PRODUCT_PRESETS) {
      expect(QuickProductPresetSchema.parse(p)).toEqual(p);
      expect(groupIds.has(p.group)).toBe(true);
    }
  });

  it('infers group and collects related categories including descendants', () => {
    const categories = [
      { id: 'c-cctv', slug: 'cctv-cameras', parentId: null },
      { id: 'c-dome', slug: 'dome-cameras', parentId: 'c-cctv' },
      { id: 'c-dome-sub', slug: 'indoor-dome', parentId: 'c-dome' },
      { id: 'c-laptop', slug: 'laptops-desktops', parentId: null },
    ];
    const matched = resolveMatchedQuickPresets(categories);
    expect(
      inferProductGroupFromSelection(matched, ['c-dome'], categories, {
        'camera-shape': 'dome',
        'camera-connectivity': 'bnc',
        'recorder-compatibility': 'dvr-xvr',
        'weatherproof-rating': 'indoor',
      }),
    ).toBe('cctv-cameras');

    const related = getRelatedCategoryIds('cctv-cameras', categories, []);
    expect(related).not.toBeNull();
    expect(related!.has('c-dome-sub')).toBe(true);
    expect(related!.has('c-laptop')).toBe(false);
  });
});
