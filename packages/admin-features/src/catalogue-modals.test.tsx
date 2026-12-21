import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { MasterAttributeDto } from '@palnadu/contracts';
import { BrandLogo } from '@palnadu/ui/brand-logo';
import { BrandModal } from '@palnadu/ui/brand-modal';
import { CategoryModal } from '@palnadu/ui/category-modal';
import { NotificationProvider } from '@palnadu/ui/notification-context';
import { WorkflowDialog } from '@palnadu/ui/workflow-dialog';
import {
  findDuplicateAttribute,
  toMasterAttributePayload,
  validateAttributeDraft,
} from './components/catalogue/attribute-form-fields';
import { CategoryAttributesModal } from './components/catalogue/category-attributes-modal';
import { DynamicSpecField } from './components/catalogue/dynamic-spec-field';
import { ProductClassificationSection } from './components/catalogue/product-classification-section';
import { ProductRelationshipsSection } from './components/catalogue/product-relationships-section';
import { VariantEditorFields } from './components/catalogue/variant-editor-fields';
import { MasterDataFormModal } from './components/master-data/master-data-form-modal';

const SAMPLE_ATTR: MasterAttributeDto = {
  id: '00000000-0000-4000-8000-000000000001',
  shopId: null,
  scope: 'global',
  visibility: 'approved_global',
  canonicalId: null,
  name: 'Resolution',
  slug: 'resolution',
  valueType: 'select',
  unitId: null,
  allowMultiple: false,
  options: [{ value: '4mp', label: '4MP' }],
  conditionalRule: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

describe('WorkflowDialog and compact catalogue modals', () => {
  it('renders content-based compact sizing without h-full for sm/md/lg and keeps fullScreen h-full', () => {
    const smHtml = renderToStaticMarkup(
      <WorkflowDialog size="sm" title="Compact" onClose={vi.fn()}>
        <p>Body</p>
      </WorkflowDialog>,
    );
    expect(smHtml).toContain('max-w-md');
    expect(smHtml).not.toContain('h-[100dvh]');
    expect(smHtml).not.toContain('h-full');

    const fullHtml = renderToStaticMarkup(
      <WorkflowDialog fullScreen title="Full" onClose={vi.fn()}>
        <p>Body</p>
      </WorkflowDialog>,
    );
    expect(fullHtml).toContain('h-[100dvh]');
    expect(fullHtml).toContain('h-full');
  });

  it('hides technical slug input by default in BrandModal and CategoryModal create flows', () => {
    const brandHtml = renderToStaticMarkup(
      <BrandModal isOpen onClose={vi.fn()} onSuccess={vi.fn()} save={vi.fn()} />,
    );
    expect(brandHtml).toContain('max-w-md');
    expect(brandHtml).toContain('Cancel');
    expect(brandHtml).toContain('Create Brand');
    expect(brandHtml).not.toContain('id="brand-slug"');

    const categoryHtml = renderToStaticMarkup(
      <CategoryModal isOpen categories={[]} onClose={vi.fn()} onSuccess={vi.fn()} save={vi.fn()} />,
    );
    expect(categoryHtml).toContain('max-w-xl');
    expect(categoryHtml).toContain('Cancel');
    expect(categoryHtml).toContain('Create Category');
    expect(categoryHtml).not.toContain('id="cat-slug"');
    expect(categoryHtml).not.toContain('Edit URL');
  });

  it('renders compact CategoryAttributesModal and MasterDataFormModal with unified footer actions', () => {
    const fieldsHtml = renderToStaticMarkup(
      <NotificationProvider>
        <CategoryAttributesModal
          category={{
            id: '00000000-0000-4000-8000-000000000010',
            name: 'CCTV Cameras',
            slug: 'cctv-cameras',
            parentId: null,
            createdAt: '2026-01-01T00:00:00.000Z',
            updatedAt: '2026-01-01T00:00:00.000Z',
          }}
          onClose={vi.fn()}
        />
      </NotificationProvider>,
    );
    expect(fieldsHtml).toContain('max-w-xl');
    expect(fieldsHtml).not.toContain('h-full');
    expect(fieldsHtml).toContain('Save Fields');
    expect(fieldsHtml).toContain('Cancel');

    const masterHtml = renderToStaticMarkup(
      <NotificationProvider>
        <MasterDataFormModal
          kind="units"
          brands={[]}
          units={[]}
          isOpen
          onClose={vi.fn()}
          onSaved={vi.fn()}
        />
      </NotificationProvider>,
    );
    expect(masterHtml).toContain('max-w-md');
    expect(masterHtml).toContain('Add Unit');
    expect(masterHtml).toContain('Cancel');
  });

  it('prevents duplicate attribute definitions and normalizes attribute payloads', () => {
    expect(findDuplicateAttribute([SAMPLE_ATTR], '  resolution  ')?.id).toBe(SAMPLE_ATTR.id);
    expect(findDuplicateAttribute([SAMPLE_ATTR], 'Resolution!')?.id).toBe(SAMPLE_ATTR.id);

    const dupResult = validateAttributeDraft(
      { name: 'Resolution', valueType: 'text', unitId: '', optionsCsv: '' },
      [SAMPLE_ATTR],
    );
    expect(dupResult.error).toContain('already exists');
    expect(dupResult.duplicate?.id).toBe(SAMPLE_ATTR.id);

    const emptySelect = validateAttributeDraft(
      { name: 'Sensor', valueType: 'select', unitId: '', optionsCsv: '  , ' },
      [SAMPLE_ATTR],
    );
    expect(emptySelect.error).toContain('at least one option');

    expect(
      toMasterAttributePayload({
        name: 'Lens Size',
        valueType: 'multi_select',
        unitId: '',
        optionsCsv: '2.8mm, 3.6mm, 2.8mm',
      }),
    ).toEqual({
      name: 'Lens Size',
      slug: 'lens-size',
      valueType: 'multi_select',
      unitId: null,
      allowMultiple: true,
      options: [
        { value: '2-8mm', label: '2.8mm' },
        { value: '3-6mm', label: '3.6mm' },
      ],
      minValue: null,
      maxValue: null,
      stepValue: null,
      validationRegex: null,
      displayGroup: null,
      isSearchable: true,
      isFilterable: true,
      isDisplayable: true,
    });
  });

  it('resolves canonical and alias brand logos from contracts SSOT', () => {
    const aliasHtml = renderToStaticMarkup(<BrandLogo slug="cpplus" name="CP-Plus" />);
    expect(aliasHtml).toContain('src="/brands/cp-plus.svg"');

    const unknownHtml = renderToStaticMarkup(
      <BrandLogo slug="custom-local-brand" name="Custom Local" />,
    );
    expect(unknownHtml).not.toContain('<img');
    expect(unknownHtml).toContain('Custom Local');
  });

  it('renders clear selection affordances on category options and searchable product linking', () => {
    const clsHtml = renderToStaticMarkup(
      <ProductClassificationSection
        brandId=""
        onBrandChange={vi.fn()}
        brands={[]}
        categories={[
          {
            id: '00000000-0000-4000-8000-000000000020',
            name: 'CCTV & Surveillance Systems',
            slug: 'cctv-surveillance',
            parentId: null,
            createdAt: '2026-01-01T00:00:00.000Z',
            updatedAt: '2026-01-01T00:00:00.000Z',
          },
        ]}
        selectedCategoryIds={[]}
        onCategoryToggle={vi.fn()}
      />,
    );
    expect(clsHtml).toContain('Select');
    expect(clsHtml).toContain('role="combobox"');
    expect(clsHtml).toContain('Show brands');
    expect(clsHtml).toContain('md:grid-cols-2');
    expect(clsHtml).toContain('text-sm font-medium text-slate-700');

    const variantHtml = renderToStaticMarkup(
      <VariantEditorFields
        idPrefix="test-var"
        sku=""
        onSkuChange={vi.fn()}
        model=""
        onModelChange={vi.fn()}
        options={{}}
        onOptionsChange={vi.fn()}
        variantOptionFields={[{ ...SAMPLE_ATTR, attributeId: SAMPLE_ATTR.id }]}
      />,
    );
    expect(variantHtml).toContain('xl:grid-cols-4');

    const collapsedClsHtml = renderToStaticMarkup(
      <ProductClassificationSection
        brandId=""
        onBrandChange={vi.fn()}
        brands={[]}
        categories={[
          {
            id: '00000000-0000-4000-8000-000000000020',
            name: 'Dome Cameras',
            slug: 'dome-cameras',
            parentId: null,
            createdAt: '2026-01-01T00:00:00.000Z',
            updatedAt: '2026-01-01T00:00:00.000Z',
          },
        ]}
        selectedCategoryIds={['00000000-0000-4000-8000-000000000020']}
        onCategoryToggle={vi.fn()}
      />,
    );
    expect(collapsedClsHtml).toContain('Dome Cameras');
    expect(collapsedClsHtml).toContain('Change');
    expect(collapsedClsHtml).not.toContain('selected)');

    const relHtml = renderToStaticMarkup(
      <NotificationProvider>
        <ProductRelationshipsSection
          productId="00000000-0000-4000-8000-000000000099"
          relationships={[]}
          onRefresh={vi.fn()}
        />
      </NotificationProvider>,
    );
    expect(relHtml).not.toContain('Target Product UUID');
    expect(relHtml).toContain('+ Add Link');

    const resField = {
      attributeId: SAMPLE_ATTR.id,
      name: 'Resolution',
      slug: 'resolution',
      valueType: 'text' as const,
      unitId: null,
      unitSymbol: null,
      allowMultiple: false,
      options: [
        { value: '2-4mp', label: '2.4MP' },
        { value: '3-2mp', label: '3.2MP' },
      ],
      conditionalRule: null,
      section: 'essential' as const,
      isRequired: true,
      sortOrder: 4,
      defaultValue: null,
      isVariantOption: true,
      sourceTemplateIds: [],
      sourceCategoryIds: [],
    };
    const selectResHtml = renderToStaticMarkup(
      <DynamicSpecField field={resField} value="" onChange={vi.fn()} />,
    );
    expect(selectResHtml).toContain('2.4MP');
    expect(selectResHtml).toContain('3.2MP');
    expect(selectResHtml).toContain('Custom...');

    const customResHtml = renderToStaticMarkup(
      <DynamicSpecField field={resField} value="2.4MP custom" onChange={vi.fn()} />,
    );
    expect(customResHtml).toContain('value="2.4MP custom"');
    expect(customResHtml).toContain('List');
  });
});
