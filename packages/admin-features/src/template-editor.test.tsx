import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type {
  CategoryResponse,
  FormTemplateDto,
  MasterAttributeDto,
  ResolvedProductFieldDto,
} from '@palnadu/contracts';
import { NotificationProvider } from '@palnadu/ui/notification-context';
import { ConditionalRuleEditor } from './components/catalogue/conditional-rule-editor';
import { toMasterAttributePayload } from './components/catalogue/attribute-form-fields';
import { StagedVariantsSection } from './components/catalogue/staged-variants-section';
import {
  getRelatedCategoryIds,
  QuickProductTypePicker,
} from './components/catalogue/quick-product-presets';
import { VariantEditorFields } from './components/catalogue/variant-editor-fields';
import { TemplatesTabPanel } from './components/master-data/templates-tab-panel';
import {
  toTemplateFieldDraft,
  toTemplateFieldInput,
} from './components/master-data/template-field-row';
import { TemplatePreviewPane } from './components/master-data/template-preview-pane';
import { TemplateEditorModal } from './components/master-data/template-editor-modal';

const ATTR_CONN: MasterAttributeDto = {
  id: '00000000-0000-4000-8000-000000000010',
  shopId: null,
  scope: 'global',
  visibility: 'approved_global',
  canonicalId: null,
  name: 'Connectivity',
  slug: 'camera-connectivity',
  valueType: 'multi_select',
  unitId: null,
  allowMultiple: true,
  options: [
    { value: 'bnc', label: 'BNC' },
    { value: 'ethernet-ip', label: 'Ethernet / IP' },
    { value: 'wi-fi', label: 'Wi-Fi' },
  ],
  conditionalRule: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const ATTR_WIFI_BAND: MasterAttributeDto = {
  ...ATTR_CONN,
  id: '00000000-0000-4000-8000-000000000011',
  name: 'Wi-Fi Band',
  slug: 'wifi-band',
  valueType: 'select',
  allowMultiple: false,
  options: [{ value: '2-4-ghz', label: '2.4 GHz' }],
  conditionalRule: {
    dependsOnAttributeSlug: 'camera-connectivity',
    operator: 'eq',
    value: 'wi-fi',
  },
};

const ATTR_IR: MasterAttributeDto = {
  ...ATTR_CONN,
  id: '00000000-0000-4000-8000-000000000012',
  name: 'Night Vision Range',
  slug: 'ir-night-vision-range',
  valueType: 'number',
  allowMultiple: false,
  options: [],
};

const SAMPLE_CATEGORY: CategoryResponse = {
  id: '00000000-0000-4000-8000-000000000020',
  shopId: null,
  scope: 'global',
  name: 'CCTV Cameras',
  slug: 'cctv-cameras',
  description: null,
  parentId: null,
  isActive: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const GLOBAL_TEMPLATE: FormTemplateDto = {
  id: '00000000-0000-4000-8000-000000000030',
  shopId: null,
  scope: 'global',
  visibility: 'approved_global',
  sourceTemplateId: null,
  name: 'CCTV Cameras',
  slug: 'cctv-cameras',
  description: 'Separated shape, movement, connectivity, and power.',
  isActive: true,
  assignedCategoryIds: [SAMPLE_CATEGORY.id],
  fields: [
    {
      id: '00000000-0000-4000-8000-000000000040',
      templateId: '00000000-0000-4000-8000-000000000030',
      attributeId: ATTR_CONN.id,
      section: 'essential',
      isRequired: true,
      sortOrder: 1,
      defaultValue: null,
      labelOverride: null,
      unitIdOverride: null,
      optionsOverride: null,
      conditionalRuleOverride: null,
      isVariantOption: false,
      attribute: ATTR_CONN,
    },
    {
      id: '00000000-0000-4000-8000-000000000041',
      templateId: '00000000-0000-4000-8000-000000000030',
      attributeId: ATTR_WIFI_BAND.id,
      section: 'essential',
      isRequired: true,
      sortOrder: 2,
      defaultValue: '2-4-ghz',
      labelOverride: null,
      unitIdOverride: null,
      optionsOverride: null,
      conditionalRuleOverride: null,
      isVariantOption: false,
      attribute: ATTR_WIFI_BAND,
    },
    {
      id: '00000000-0000-4000-8000-000000000042',
      templateId: '00000000-0000-4000-8000-000000000030',
      attributeId: ATTR_IR.id,
      section: 'additional',
      isRequired: false,
      sortOrder: 3,
      defaultValue: 30,
      labelOverride: null,
      unitIdOverride: null,
      optionsOverride: null,
      conditionalRuleOverride: null,
      isVariantOption: false,
      attribute: ATTR_IR,
    },
  ],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

describe('Form Template Editor and Preview components', () => {
  it('renders ConditionalRuleEditor with target attributes and conditional payload serialization', () => {
    const html = renderToStaticMarkup(
      <ConditionalRuleEditor
        rule={{ dependsOnAttributeSlug: 'camera-connectivity', operator: 'in', value: ['wi-fi'] }}
        availableAttributes={[ATTR_CONN, ATTR_IR]}
        excludeAttributeId={ATTR_IR.id}
        onChange={vi.fn()}
      />,
    );
    expect(html).toContain('Show only when another field matches');
    expect(html).toContain('Connectivity');
    expect(html).toContain('Wi-Fi');

    const payload = toMasterAttributePayload({
      name: 'Wi-Fi Band',
      valueType: 'select',
      unitId: '',
      optionsCsv: '2.4 GHz, Dual-Band',
      conditionalRule: {
        dependsOnAttributeSlug: 'camera-connectivity',
        operator: 'eq',
        value: 'wi-fi',
      },
    });
    expect(payload.conditionalRule?.dependsOnAttributeSlug).toBe('camera-connectivity');
  });

  it('renders TemplatePreviewPane with essential first, collapsed additional specs, and hidden conditional fields', () => {
    const drafts = GLOBAL_TEMPLATE.fields.map(toTemplateFieldDraft);
    const html = renderToStaticMarkup(
      <TemplatePreviewPane templateName="CCTV Cameras" fields={drafts} units={[]} />,
    );
    expect(html).toContain('Connectivity');
    expect(html).toContain('Additional Specifications (1)');
    expect(html).toContain('Night Vision Range');
    expect(html).not.toContain('Wi-Fi Band');

    const input = toTemplateFieldInput(drafts[2]!, 2);
    expect(input.section).toBe('additional');
    expect(input.defaultValue).toBe(30);
  });

  it('shows Customize Copy on global templates without exposing global Edit/Delete', () => {
    const shopTpl: FormTemplateDto = {
      ...GLOBAL_TEMPLATE,
      id: '00000000-0000-4000-8000-000000000031',
      shopId: '00000000-0000-4000-8000-000000000099',
      scope: 'shop',
      visibility: 'private',
      name: 'Shop Custom CCTV',
      assignedCategoryIds: [],
    };
    const html = renderToStaticMarkup(
      <TemplatesTabPanel
        templates={[GLOBAL_TEMPLATE, shopTpl]}
        categories={[SAMPLE_CATEGORY]}
        canManage
        onAction={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    expect(html).toContain('CCTV Cameras');
    expect(html).toContain('Categories: CCTV Cameras');
    expect(html).toContain('Customize Copy');
    expect(html).toContain('Shop Custom CCTV');
    expect(html).toContain('Edit');
    expect(html).toContain('Delete');
  });

  it('renders TemplateEditorModal cleanly for customizing a global template copy', () => {
    const html = renderToStaticMarkup(
      <NotificationProvider>
        <TemplateEditorModal
          isOpen
          mode="duplicate"
          template={GLOBAL_TEMPLATE}
          categories={[SAMPLE_CATEGORY]}
          attributes={[ATTR_CONN, ATTR_WIFI_BAND, ATTR_IR]}
          units={[]}
          onClose={vi.fn()}
          onSaved={vi.fn()}
          onAttributeCreated={vi.fn()}
        />
      </NotificationProvider>,
    );
    expect(html).toContain('Customize Copy: CCTV Cameras');
    expect(html).toContain('Add Attribute Field');
    expect(html).toContain('Save Template');
  });

  it('renders variant option inputs from template variant fields for both create and edit', () => {
    const variantField: ResolvedProductFieldDto = {
      attributeId: '00000000-0000-4000-8000-000000000050',
      slug: 'lens-size',
      name: 'Lens Size',
      valueType: 'select',
      unitId: null,
      unitSymbol: null,
      options: [
        { value: '2-8mm', label: '2.8mm' },
        { value: '3-6mm', label: '3.6mm' },
      ],
      conditionalRule: null,
      isRequired: false,
      section: 'essential',
      sortOrder: 1,
      defaultValue: null,
      isVariantOption: true,
      source: 'template',
      sourceTemplateId: null,
      sourceCategoryId: null,
    };

    const fieldsHtml = renderToStaticMarkup(
      <VariantEditorFields
        idPrefix="var-test"
        sku="CAM-4MP-28"
        onSkuChange={vi.fn()}
        model="DS-2CD"
        onModelChange={vi.fn()}
        options={{ 'lens-size': '2-8mm' }}
        onOptionsChange={vi.fn()}
        variantOptionFields={[variantField]}
      />,
    );
    expect(fieldsHtml).toContain('Lens Size');
    expect(fieldsHtml).toContain('CAM-4MP-28');
    expect(fieldsHtml).toContain('2.8mm');

    const stagedHtml = renderToStaticMarkup(
      <StagedVariantsSection
        variants={[{ sku: 'CAM-4MP-28', model: 'DS-2CD', options: { 'lens-size': '2.8mm' } }]}
        variantOptionFields={[variantField]}
        onChange={vi.fn()}
      />,
    );
    expect(stagedHtml).toContain('CAM-4MP-28');
    expect(stagedHtml).toContain('lens-size: 2.8mm');
  });

  it('renders grouped QuickProductTypePicker asking product area first and revealing PTZ & CCTV presets when selected', () => {
    const cats: CategoryResponse[] = [
      SAMPLE_CATEGORY,
      { ...SAMPLE_CATEGORY, id: 'c2', name: 'DVR, NVR and XVR', slug: 'dvr-nvr-xvr' },
      {
        ...SAMPLE_CATEGORY,
        id: 'c3',
        name: 'CCTV Accessories, Power Supplies and Connectors',
        slug: 'cctv-accessories-power-connectors',
      },
      { ...SAMPLE_CATEGORY, id: 'c4', name: 'Networking Equipment', slug: 'networking-equipment' },
      {
        ...SAMPLE_CATEGORY,
        id: 'c5',
        name: 'Other / Custom Products',
        slug: 'other-custom-products',
      },
      {
        ...SAMPLE_CATEGORY,
        id: 'c6',
        name: 'Laptops and Desktops',
        slug: 'laptops-desktops',
      },
    ];
    const unselectedHtml = renderToStaticMarkup(
      <QuickProductTypePicker
        categories={cats}
        selectedCategoryIds={[]}
        specifications={{}}
        onSelectPreset={vi.fn()}
      />,
    );
    expect(unselectedHtml).toContain('What kind of product is this?');
    expect(unselectedHtml).toContain('CCTV Cameras &amp; Recorders');
    expect(unselectedHtml).toContain('CCTV Accessories &amp; Power');
    expect(unselectedHtml).toContain('Computers, Mobiles &amp; Printers');
    expect(unselectedHtml).not.toContain('PTZ Camera');

    const camerasHtml = renderToStaticMarkup(
      <QuickProductTypePicker
        categories={cats}
        selectedCategoryIds={[SAMPLE_CATEGORY.id]}
        specifications={{ 'camera-shape': 'dome' }}
        onSelectPreset={vi.fn()}
      />,
    );
    expect(camerasHtml).toContain('Dome Camera');
    expect(camerasHtml).toContain('Bullet Camera');
    expect(camerasHtml).toContain('PTZ Camera');
    expect(camerasHtml).toContain('DVR / XVR');
    expect(camerasHtml).not.toContain('SMPS Power');

    const accessoriesHtml = renderToStaticMarkup(
      <QuickProductTypePicker
        categories={cats}
        selectedCategoryIds={['c3']}
        specifications={{ 'cctv-accessory-type': 'bnc-connector' }}
        onSelectPreset={vi.fn()}
        onClearPreset={vi.fn()}
      />,
    );
    expect(accessoriesHtml).toContain('Clear selection');
    expect(accessoriesHtml).toContain('PoE Switch');
    expect(accessoriesHtml).toContain('SMPS Power');
    expect(accessoriesHtml).toContain('DC Adapter');
    expect(accessoriesHtml).toContain('BNC Connector');
    expect(accessoriesHtml).toContain('3+1 CCTV Cable');
    expect(accessoriesHtml).toContain('Network / Cat6 Cable');
    expect(accessoriesHtml).toContain('HDMI Cable');
    expect(accessoriesHtml).toContain('PVC Box');
    expect(accessoriesHtml).toContain('DVR / Network Rack');
    expect(accessoriesHtml).toContain('Wall Mount');
    expect(accessoriesHtml).toContain('Video Balun');
    expect(accessoriesHtml).toContain('Monitor');
    expect(accessoriesHtml).toContain('Surveillance HDD / SD');
    expect(accessoriesHtml).not.toContain('Dome Camera');

    const relatedCameras = getRelatedCategoryIds('cctv-cameras', cats, []);
    expect(relatedCameras?.has(SAMPLE_CATEGORY.id)).toBe(true);
    expect(relatedCameras?.has('c2')).toBe(true);
    expect(relatedCameras?.has('c3')).toBe(false);

    const relatedAccessories = getRelatedCategoryIds('cctv-accessories', cats, []);
    expect(relatedAccessories?.has('c3')).toBe(true);
    expect(relatedAccessories?.has('c4')).toBe(true);
    expect(relatedAccessories?.has('c6')).toBe(false);
  });
});
