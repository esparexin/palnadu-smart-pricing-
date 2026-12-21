import { z } from 'zod';

export const HealthResponseSchema = z
  .object({
    status: z.literal('ok'),
  })
  .strict();

export const ReadinessResponseSchema = z
  .object({
    status: z.literal('ready'),
  })
  .strict();

export type HealthResponse = z.infer<typeof HealthResponseSchema>;
export type ReadinessResponse = z.infer<typeof ReadinessResponseSchema>;

export * from './errors.js';
export * from './common.js';
export * from './currency.js';
export * from './customer-address.js';
export * from './auth.js';
export * from './owner-auth.js';
export * from './shops.js';
export * from './pricing.js';
export * from './catalogue.js';
export * from './catalogue-facets.js';
export * from './catalogue-route-state.js';
export * from './catalogue-admin.js';
export * from './master-data.js';
export * from './master-data-helpers.js';
export * from './form-templates.js';
export * from './form-template-resolution.js';
export * from './form-template-validation.js';
export * from './quick-product-presets.js';
export * from './quick-product-presets-helpers.js';
export * from './specification-labels.js';
export * from './quotations.js';
export * from './guest-quotations.js';
export * from './company-settings.js';
export * from './image-discovery.js';
export * from './import-export.js';
export * from './whatsapp.js';
export * from './pricing-disclosures.js';
export * from './brand-registry.js';
export * from './brand.js';
