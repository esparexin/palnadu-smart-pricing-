import { describe, expect, it } from 'vitest';
import type { ResolvedProductFieldDto } from './form-templates.js';
import { getCategoryAncestorChain, mergeResolvedFieldLists } from './form-template-resolution.js';
import { isSafeValidationRegex } from './master-data.js';
import {
  applyFieldDefaultValues,
  cleanSpecificationsForSave,
  findConditionalRuleCycle,
  isAlignedToStep,
  isConditionalRuleSatisfied,
  validateSpecificationsAgainstFields,
} from './form-template-validation.js';

function makeField(
  overrides: Partial<ResolvedProductFieldDto> &
    Pick<ResolvedProductFieldDto, 'attributeId' | 'slug' | 'name'>,
): ResolvedProductFieldDto {
  return {
    valueType: 'text',
    unitId: null,
    unitSymbol: null,
    options: [],
    conditionalRule: null,
    isRequired: false,
    section: 'essential',
    sortOrder: 0,
    defaultValue: null,
    isVariantOption: false,
    source: 'template',
    sourceTemplateId: null,
    sourceCategoryId: null,
    ...overrides,
  };
}

describe('form-template-validation SSOT', () => {
  it('allows incomplete drafts while validating supplied values and enforcing required fields on publish', () => {
    const fields = [
      makeField({
        attributeId: 'a1',
        slug: 'camera-connectivity',
        name: 'Connectivity',
        valueType: 'multi_select',
        isRequired: true,
        options: [
          { value: 'bnc', label: 'BNC' },
          { value: 'ethernet-ip', label: 'Ethernet / IP' },
          { value: 'wi-fi', label: 'Wi-Fi' },
          { value: 'sim-4g-5g', label: 'SIM (4G/5G)' },
        ],
      }),
      makeField({
        attributeId: 'a2',
        slug: 'wifi-band',
        name: 'Wi-Fi Band',
        valueType: 'select',
        isRequired: true,
        options: [
          { value: '2-4-ghz', label: '2.4 GHz' },
          { value: 'dual-band', label: 'Dual-Band' },
        ],
        conditionalRule: {
          dependsOnAttributeSlug: 'camera-connectivity',
          operator: 'eq',
          value: 'wi-fi',
        },
      }),
      makeField({
        attributeId: 'a3',
        slug: 'ir-range',
        name: 'Night Vision Range',
        valueType: 'number',
        unitSymbol: 'm',
      }),
    ];

    // Incomplete draft is allowed
    expect(validateSpecificationsAgainstFields(fields, {}, { enforceRequired: false })).toBeNull();

    // Invalid supplied number on draft is rejected
    expect(
      validateSpecificationsAgainstFields(
        fields,
        { 'ir-range': 'thirty' },
        { enforceRequired: false },
      ),
    ).toContain('valid number');

    // Invalid supplied option on draft is rejected
    expect(
      validateSpecificationsAgainstFields(
        fields,
        { 'camera-connectivity': ['ethernet-ip', 'bluetooth'] },
        { enforceRequired: false },
      ),
    ).toContain('invalid option');

    // Publish rejects missing required visible field
    expect(validateSpecificationsAgainstFields(fields, {}, { enforceRequired: true })).toContain(
      'Connectivity',
    );

    // Hybrid connectivity (Ethernet + Wi-Fi) triggers Wi-Fi Band requirement on publish
    expect(
      validateSpecificationsAgainstFields(
        fields,
        { 'camera-connectivity': ['ethernet-ip', 'wi-fi'] },
        { enforceRequired: true },
      ),
    ).toContain('Wi-Fi Band');

    // BNC-only skips Wi-Fi Band and passes publish validation
    expect(
      validateSpecificationsAgainstFields(
        fields,
        { 'camera-connectivity': ['bnc'], 'ir-range': 30 },
        { enforceRequired: true },
      ),
    ).toBeNull();
  });

  it('applies default values without overwriting existing specs and cleans hidden fields while preserving legacy keys', () => {
    const fields = [
      makeField({
        attributeId: 'a1',
        slug: 'camera-movement',
        name: 'Movement',
        defaultValue: 'fixed',
      }),
      makeField({
        attributeId: 'a2',
        slug: 'optical-zoom',
        name: 'Optical Zoom',
        conditionalRule: {
          dependsOnAttributeSlug: 'camera-movement',
          operator: 'in',
          value: ['pan-tilt-zoom-ptz'],
        },
      }),
    ];

    expect(applyFieldDefaultValues(fields, {})).toEqual({ 'camera-movement': 'fixed' });
    expect(applyFieldDefaultValues(fields, { 'camera-movement': 'pan-tilt-ptz' })).toEqual({
      'camera-movement': 'pan-tilt-ptz',
    });

    expect(
      cleanSpecificationsForSave(
        {
          'camera-movement': 'fixed',
          'optical-zoom': '25x',
          legacyNote: '  Kept intact  ',
          emptyKey: '   ',
        },
        fields,
      ),
    ).toEqual({
      'camera-movement': 'fixed',
      legacyNote: 'Kept intact',
    });
  });

  it('merges resolved fields prioritizing essential section, stricter required flag, and cycle-safe ancestors', () => {
    const cats = [
      { id: 'c1', parentId: null },
      { id: 'c2', parentId: 'c1' },
      { id: 'cyc1', parentId: 'cyc2' },
      { id: 'cyc2', parentId: 'cyc1' },
    ];
    expect(getCategoryAncestorChain('c2', cats).map((c) => c.id)).toEqual(['c1', 'c2']);
    expect(getCategoryAncestorChain('cyc1', cats).map((c) => c.id)).toEqual(['cyc2', 'cyc1']);

    const merged = mergeResolvedFieldLists([
      [
        makeField({
          attributeId: 'a2',
          slug: 'warranty',
          name: 'Warranty',
          section: 'additional',
          sortOrder: 5,
        }),
      ],
      [
        makeField({
          attributeId: 'a1',
          slug: 'resolution',
          name: 'Resolution',
          section: 'essential',
          sortOrder: 1,
          isRequired: true,
        }),
        makeField({
          attributeId: 'a2',
          slug: 'warranty',
          name: 'Warranty',
          section: 'essential',
          sortOrder: 3,
          isRequired: true,
        }),
      ],
    ]);
    expect(merged.map((m) => [m.slug, m.section, m.isRequired, m.sortOrder])).toEqual([
      ['resolution', 'essential', true, 1],
      ['warranty', 'essential', true, 3],
    ]);

    expect(
      isConditionalRuleSatisfied(
        { dependsOnAttributeSlug: 'conn', operator: 'eq', value: 'sim-4g-5g' },
        { conn: ['wi-fi', 'sim-4g-5g'] },
      ),
    ).toBe(true);
  });

  it('hides chained conditional fields when parent dependency is itself hidden', () => {
    const fields = [
      makeField({ attributeId: 'a1', slug: 'kind', name: 'Kind', isRequired: true }),
      makeField({
        attributeId: 'a2',
        slug: 'part-type',
        name: 'Part Type',
        isRequired: true,
        conditionalRule: { dependsOnAttributeSlug: 'kind', operator: 'eq', value: 'spare' },
      }),
      makeField({
        attributeId: 'a3',
        slug: 'display-tech',
        name: 'Display Tech',
        isRequired: true,
        conditionalRule: { dependsOnAttributeSlug: 'part-type', operator: 'eq', value: 'display' },
      }),
    ];

    expect(
      validateSpecificationsAgainstFields(
        fields,
        { kind: 'smartphone', 'part-type': 'display' },
        { enforceRequired: true },
      ),
    ).toBeNull();
    expect(
      cleanSpecificationsForSave(
        { kind: 'smartphone', 'part-type': 'display', 'display-tech': 'oled' },
        fields,
      ),
    ).toEqual({ kind: 'smartphone' });
  });

  it('enforces numeric bounds and validationRegex metadata cleanly', () => {
    const fields = [
      makeField({
        attributeId: 'c1',
        slug: 'channels',
        name: 'Channels',
        valueType: 'number',
        minValue: 4,
        maxValue: 64,
      }),
      makeField({
        attributeId: 'm1',
        slug: 'model-code',
        name: 'Model Code',
        valueType: 'text',
        validationRegex: '^[A-Z0-9-]+$',
      }),
    ];

    expect(
      validateSpecificationsAgainstFields(
        fields,
        { channels: 16, 'model-code': 'DS-2CD2043' },
        { enforceRequired: true },
      ),
    ).toBeNull();

    expect(
      validateSpecificationsAgainstFields(fields, { channels: 2 }, { enforceRequired: false }),
    ).toContain('at least 4');
    expect(
      validateSpecificationsAgainstFields(fields, { channels: 128 }, { enforceRequired: false }),
    ).toContain('at most 64');
    expect(
      validateSpecificationsAgainstFields(
        fields,
        { 'model-code': 'bad lowercase!' },
        { enforceRequired: false },
      ),
    ).toContain('required format');
  });

  it('rejects ReDoS regexes, validates numeric steps, and detects conditional dependency cycles', () => {
    expect(isSafeValidationRegex('^[A-Z0-9-]+$')).toBe(true);
    expect(isSafeValidationRegex('(a+)+$')).toBe(false);
    expect(isSafeValidationRegex('(a|aa)+$')).toBe(false);
    expect(isSafeValidationRegex('[unclosed')).toBe(false);

    expect(isAlignedToStep(4.5, 0.5, 1)).toBe(true);
    expect(isAlignedToStep(4.3, 0.5, 1)).toBe(false);

    const cycle = findConditionalRuleCycle([
      {
        slug: 'a',
        conditionalRule: { dependsOnAttributeSlug: 'b', operator: 'eq', value: 'yes' },
      },
      {
        slug: 'b',
        conditionalRule: { dependsOnAttributeSlug: 'a', operator: 'eq', value: 'yes' },
      },
    ]);
    expect(cycle).not.toBeNull();

    expect(
      findConditionalRuleCycle([
        {
          slug: 'wifi-band',
          conditionalRule: {
            dependsOnAttributeSlug: 'camera-connectivity',
            operator: 'eq',
            value: 'wi-fi',
          },
        },
        { slug: 'camera-connectivity', conditionalRule: null },
      ]),
    ).toBeNull();
  });
});
