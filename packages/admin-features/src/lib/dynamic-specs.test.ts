import { describe, expect, it } from 'vitest';
import type {
  AdminProductDetailResponse,
  CategoryAttributeDto,
  CategoryResponse,
  ResolvedProductFieldDto,
} from '@palnadu/contracts';
import {
  applyFieldDefaultValues,
  buildDuplicateDraft,
  cleanSpecificationsForSave,
  isConditionalRuleSatisfied,
  validateDynamicRequiredSpecs,
  validateProductCore,
} from './dynamic-specs.js';
import {
  buildCategoryTreeRows,
  collectCategoryBranchIds,
  getCategoryAncestorChain,
  getInheritedParentAttributes,
  mergeCategoryAttributes,
  resolveInheritedCategoryAttributes,
} from './category-hierarchy.js';

function makeAttr(
  overrides: Partial<CategoryAttributeDto['attribute']> & {
    id: string;
    name: string;
    slug: string;
  },
  isRequired = false,
  sortOrder = 0,
): CategoryAttributeDto {
  return {
    attributeId: overrides.id,
    isRequired,
    sortOrder,
    attribute: {
      shopId: null,
      scope: 'shop',
      visibility: 'private',
      canonicalId: null,
      valueType: 'text',
      unitId: null,
      allowMultiple: false,
      options: [],
      conditionalRule: null,
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
      ...overrides,
    },
  };
}

describe('dynamic-specs helpers', () => {
  it('merges category attributes across multiple categories and keeps stricter required flag', () => {
    const a1 = makeAttr({ id: 'attr-1', name: 'Resolution', slug: 'resolution' }, false, 2);
    const a1Req = makeAttr({ id: 'attr-1', name: 'Resolution', slug: 'resolution' }, true, 1);
    const a2 = makeAttr({ id: 'attr-2', name: 'Storage', slug: 'storage' }, false, 5);

    const merged = mergeCategoryAttributes([[a1, a2], [a1Req]]);
    expect(merged.map((m) => [m.attribute.slug, m.isRequired, m.sortOrder])).toEqual([
      ['resolution', true, 1],
      ['storage', false, 5],
    ]);
  });

  it('evaluates eq, neq, and in conditional rules across scalar and multi_select specs', () => {
    expect(
      isConditionalRuleSatisfied(
        { dependsOnAttributeSlug: 'connection', operator: 'eq', value: 'poe' },
        { connection: 'poe' },
      ),
    ).toBe(true);
    expect(
      isConditionalRuleSatisfied(
        { dependsOnAttributeSlug: 'connection', operator: 'neq', value: 'wifi' },
        { connection: 'wifi' },
      ),
    ).toBe(false);
    expect(
      isConditionalRuleSatisfied(
        { dependsOnAttributeSlug: 'bands', operator: 'in', value: ['5g', 'dual-band'] },
        { bands: ['2-4g', '5g'] },
      ),
    ).toBe(true);
  });

  it('skips hidden conditional fields in required validation and save cleanup', () => {
    const attrs = [
      makeAttr({ id: 'a1', name: 'Camera Type', slug: 'camera-type' }, true, 1),
      makeAttr(
        {
          id: 'a2',
          name: 'WiFi Band',
          slug: 'wifi-band',
          conditionalRule: { dependsOnAttributeSlug: 'camera-type', operator: 'eq', value: 'wifi' },
        },
        true,
        2,
      ),
    ];

    expect(validateDynamicRequiredSpecs(attrs, { 'camera-type': 'poe' })).toBeNull();
    expect(validateDynamicRequiredSpecs(attrs, { 'camera-type': 'wifi' })).toContain('WiFi Band');
    expect(
      cleanSpecificationsForSave(
        { 'camera-type': 'poe', 'wifi-band': '2.4GHz', notes: '  Indoor  ', blank: '   ' },
        attrs,
      ),
    ).toEqual({ 'camera-type': 'poe', notes: 'Indoor' });
  });

  it('builds a clean duplicate draft resetting status to draft and copying pricing and master links', () => {
    const product = {
      id: 'prod-1',
      brandId: 'brand-1',
      name: 'Hikvision 2MP Dome',
      slug: 'hikvision-2mp-dome',
      model: 'DS-2MP',
      modelId: 'model-1',
      compatibleModelIds: ['model-2'],
      description: 'HD Camera',
      unit: 'pc',
      unitId: 'unit-1',
      specifications: { resolution: '2MP' },
      status: 'published',
      mrpPaise: 300000,
      offerPricePaise: 250000,
      discountType: 'percentage',
      discountValue: 1000,
      brand: null,
      categories: [
        {
          id: 'cat-1',
          name: 'CCTV',
          slug: 'cctv',
          parentId: null,
          createdAt: '2026-12-01T00:00:00.000Z',
          updatedAt: '2026-12-01T00:00:00.000Z',
        },
      ],
      variants: [],
      images: [],
      relationships: [],
      effectivePricing: {
        mrpPaise: 300000,
        offerPricePaise: 250000,
        discountType: 'percentage',
        discountValue: 1000,
        discountAmountPaise: 25000,
        finalUnitPricePaise: 225000,
        savingsAgainstMrpPaise: 75000,
        quantity: 1,
        lineTotalPaise: 225000,
      },
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
    } as unknown as AdminProductDetailResponse;

    const draft = buildDuplicateDraft(product);
    expect(draft.name).toBe('Hikvision 2MP Dome (Copy)');
    expect(draft.slug).toBe('hikvision-2mp-dome-copy');
    expect(draft.brandId).toBe('brand-1');
    expect(draft.selectedCategoryIds).toEqual(['cat-1']);
    expect(draft.compatibleModelIds).toEqual(['model-2']);
    expect(draft.specifications).toEqual({ resolution: '2MP' });
    expect(draft.pricing.mrpRupees).toBe('3000.00');
    expect(draft.pricing.discountValueInput).toBe('10');
  });

  it('resolves category ancestor chains safely and inherits parent attributes with child override', () => {
    const cats: CategoryResponse[] = [
      {
        id: 'c-root',
        name: 'CCTV',
        slug: 'cctv',
        parentId: null,
        scope: 'global',
        createdAt: '',
        updatedAt: '',
      },
      {
        id: 'c-child',
        name: 'Dome Cameras',
        slug: 'dome',
        parentId: 'c-root',
        scope: 'shop',
        createdAt: '',
        updatedAt: '',
      },
      {
        id: 'c-cyc1',
        name: 'Cycle 1',
        slug: 'cyc1',
        parentId: 'c-cyc2',
        scope: 'shop',
        createdAt: '',
        updatedAt: '',
      },
      {
        id: 'c-cyc2',
        name: 'Cycle 2',
        slug: 'cyc2',
        parentId: 'c-cyc1',
        scope: 'shop',
        createdAt: '',
        updatedAt: '',
      },
    ];
    expect(getCategoryAncestorChain('c-child', cats).map((c) => c.id)).toEqual([
      'c-root',
      'c-child',
    ]);
    expect(getCategoryAncestorChain('c-cyc1', cats).map((c) => c.id)).toEqual(['c-cyc2', 'c-cyc1']);
    expect(collectCategoryBranchIds(['c-child'], cats)).toEqual(['c-root', 'c-child']);

    const attrMap = new Map<string, CategoryAttributeDto[]>([
      [
        'c-root',
        [
          makeAttr({ id: 'a-res', name: 'Resolution', slug: 'resolution' }, true, 1),
          makeAttr({ id: 'a-night', name: 'Night Vision', slug: 'night-vision' }, false, 2),
        ],
      ],
      [
        'c-child',
        [
          makeAttr({ id: 'a-res', name: 'Resolution', slug: 'resolution' }, false, 0),
          makeAttr({ id: 'a-lens', name: 'Lens Size', slug: 'lens-size' }, true, 3),
        ],
      ],
    ]);

    const resolved = resolveInheritedCategoryAttributes(['c-child'], cats, attrMap);
    expect(resolved.map((r) => [r.attribute.slug, r.isRequired])).toEqual([
      ['resolution', false],
      ['night-vision', false],
      ['lens-size', true],
    ]);

    const inherited = getInheritedParentAttributes(cats[1]!, cats, attrMap);
    expect(inherited.map((i) => [i.entry.attribute.slug, i.sourceCategoryName])).toEqual([
      ['resolution', 'CCTV'],
      ['night-vision', 'CCTV'],
    ]);
  });

  it('orders categories hierarchically and keeps filtered orphans visible', () => {
    const cats: CategoryResponse[] = [
      { id: 'c2', name: 'Dome', slug: 'dome', parentId: 'c1', createdAt: '', updatedAt: '' },
      {
        id: 'c1',
        name: 'Surveillance',
        slug: 'surveillance',
        parentId: null,
        createdAt: '',
        updatedAt: '',
      },
      {
        id: 'c3',
        name: 'Accessories',
        slug: 'accessories',
        parentId: null,
        createdAt: '',
        updatedAt: '',
      },
      {
        id: 'c4',
        name: 'Orphan Child',
        slug: 'orphan',
        parentId: 'missing',
        createdAt: '',
        updatedAt: '',
      },
    ];
    expect(buildCategoryTreeRows(cats).map((r) => [r.category.id, r.depth])).toEqual([
      ['c3', 0],
      ['c4', 0],
      ['c1', 0],
      ['c2', 1],
    ]);
  });

  it('validates product core fields while keeping pricing optional for quote-based products', () => {
    expect(
      validateProductCore({
        name: 'Dome Camera',
        slug: 'dome-camera',
        requireSlug: true,
        status: 'draft',
        imageCount: 0,
        mrpPaise: 0,
        offerPricePaise: 0,
        dynamicAttrs: [],
        specifications: {},
      }),
    ).toBeNull();

    expect(
      validateProductCore({
        name: 'Dome Camera',
        status: 'published',
        imageCount: 1,
        mrpPaise: 0,
        offerPricePaise: 0,
        dynamicAttrs: [],
        specifications: {},
      }),
    ).toContain('at least 2 images');

    expect(
      validateProductCore({
        name: 'Dome Camera',
        status: 'draft',
        imageCount: 0,
        mrpPaise: 1000,
        offerPricePaise: 1200,
        dynamicAttrs: [],
        specifications: {},
      }),
    ).toBe('Offer price cannot exceed MRP.');
  });

  it('allows incomplete drafts, enforces required visible fields on publish, and applies defaults without overwriting', () => {
    const resolvedFields: ResolvedProductFieldDto[] = [
      {
        attributeId: 'attr-shape',
        slug: 'camera-shape',
        name: 'Camera Shape',
        valueType: 'select',
        unitId: null,
        unitSymbol: null,
        options: [
          { value: 'dome', label: 'Dome' },
          { value: 'bullet', label: 'Bullet' },
        ],
        conditionalRule: null,
        isRequired: true,
        section: 'essential',
        sortOrder: 1,
        defaultValue: null,
        isVariantOption: false,
        source: 'template',
        sourceTemplateId: null,
        sourceCategoryId: null,
      },
      {
        attributeId: 'attr-conn',
        slug: 'camera-connectivity',
        name: 'Connectivity',
        valueType: 'multi_select',
        unitId: null,
        unitSymbol: null,
        options: [
          { value: 'bnc', label: 'BNC' },
          { value: 'ethernet-ip', label: 'Ethernet / IP' },
          { value: 'wi-fi', label: 'Wi-Fi' },
        ],
        conditionalRule: null,
        isRequired: true,
        section: 'essential',
        sortOrder: 2,
        defaultValue: null,
        isVariantOption: false,
        source: 'template',
        sourceTemplateId: null,
        sourceCategoryId: null,
      },
      {
        attributeId: 'attr-wifi',
        slug: 'wifi-band',
        name: 'Wi-Fi Band',
        valueType: 'select',
        unitId: null,
        unitSymbol: null,
        options: [{ value: 'dual-band', label: 'Dual-Band' }],
        conditionalRule: {
          dependsOnAttributeSlug: 'camera-connectivity',
          operator: 'eq',
          value: 'wi-fi',
        },
        isRequired: true,
        section: 'essential',
        sortOrder: 3,
        defaultValue: 'dual-band',
        isVariantOption: false,
        source: 'template',
        sourceTemplateId: null,
        sourceCategoryId: null,
      },
      {
        attributeId: 'attr-ir',
        slug: 'ir-range',
        name: 'Night Vision Range',
        valueType: 'number',
        unitId: null,
        unitSymbol: 'm',
        options: [],
        conditionalRule: null,
        isRequired: false,
        section: 'additional',
        sortOrder: 4,
        defaultValue: 30,
        isVariantOption: false,
        source: 'template',
        sourceTemplateId: null,
        sourceCategoryId: null,
      },
    ];

    // Incomplete draft is permitted cleanly
    expect(
      validateProductCore({
        name: 'Smart Hybrid Camera',
        slug: 'smart-hybrid-camera',
        requireSlug: true,
        status: 'draft',
        imageCount: 0,
        mrpPaise: 0,
        offerPricePaise: 0,
        fields: resolvedFields,
        specifications: {},
      }),
    ).toBeNull();

    // Draft still blocks invalid supplied option
    expect(
      validateProductCore({
        name: 'Smart Hybrid Camera',
        status: 'draft',
        imageCount: 0,
        mrpPaise: 0,
        offerPricePaise: 0,
        fields: resolvedFields,
        specifications: { 'camera-shape': 'invalid-shape' },
      }),
    ).toContain('invalid option');

    // Published enforces conditional child field when hybrid connectivity includes Wi-Fi
    expect(
      validateProductCore({
        name: 'Smart Hybrid Camera',
        status: 'published',
        imageCount: 2,
        mrpPaise: 0,
        offerPricePaise: 0,
        fields: resolvedFields,
        specifications: {
          'camera-shape': 'dome',
          'camera-connectivity': ['ethernet-ip', 'wi-fi'],
        },
      }),
    ).toContain('Wi-Fi Band');

    // Defaults apply only for visible empty fields without overwriting saved values
    const withDefaults = applyFieldDefaultValues(resolvedFields, {
      'ir-range': 50,
      'legacy-warranty': '2 Years',
    });
    expect(withDefaults).toEqual({
      'ir-range': 50,
      'legacy-warranty': '2 Years',
    });
  });
});
