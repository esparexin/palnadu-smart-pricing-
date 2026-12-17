import { PRODUCT_IMAGE_LIMITS } from '@palnadu/contracts';
import type { DbExecutor } from './client.js';
import { findBrandById } from './catalogue-brands.js';
import { findCategoryById } from './catalogue-categories.js';
import { findMasterModelById } from './master-models.js';
import { findMasterUnitById } from './master-units.js';
import { findFormTemplateById } from './form-template-hydration.js';
import { persistenceError } from './master-data.helpers.js';

export function validateImageCount(count: number, isPublished: boolean) {
  if (isPublished) {
    if (
      count < PRODUCT_IMAGE_LIMITS.MIN_FOR_PUBLISHED ||
      count > PRODUCT_IMAGE_LIMITS.MAX_PER_PRODUCT
    ) {
      throw persistenceError(
        'INSUFFICIENT_IMAGES',
        `Published products must have between ${PRODUCT_IMAGE_LIMITS.MIN_FOR_PUBLISHED} and ${PRODUCT_IMAGE_LIMITS.MAX_PER_PRODUCT} images`,
      );
    }
  } else if (count > PRODUCT_IMAGE_LIMITS.MAX_PER_PRODUCT) {
    throw persistenceError(
      'IMAGE_LIMIT_EXCEEDED',
      `Product cannot have more than ${PRODUCT_IMAGE_LIMITS.MAX_PER_PRODUCT} images`,
    );
  }
}

export async function assertProductReferencesInShop(
  db: DbExecutor,
  shopId: string,
  refs: {
    brandId?: string | null;
    categoryIds?: string[];
    templateId?: string | null;
    modelId?: string | null;
    unitId?: string | null;
    compatibleModelIds?: string[];
  },
) {
  if (refs.brandId && !(await findBrandById(db, shopId, refs.brandId))) {
    throw persistenceError('BRAND_NOT_FOUND', 'Brand not found');
  }
  for (const catId of refs.categoryIds ?? []) {
    if (!(await findCategoryById(db, shopId, catId))) {
      throw persistenceError('CATEGORY_NOT_FOUND', `Category ${catId} not found`);
    }
  }
  if (refs.templateId && !(await findFormTemplateById(db, shopId, refs.templateId))) {
    throw persistenceError('TEMPLATE_NOT_FOUND', 'Form template not found');
  }
  if (refs.modelId && !(await findMasterModelById(db, shopId, refs.modelId))) {
    throw persistenceError('MODEL_NOT_FOUND', 'Model not found');
  }
  if (refs.unitId && !(await findMasterUnitById(db, shopId, refs.unitId))) {
    throw persistenceError('UNIT_NOT_FOUND', 'Unit not found');
  }
  for (const compatId of refs.compatibleModelIds ?? []) {
    if (!(await findMasterModelById(db, shopId, compatId))) {
      throw persistenceError('MODEL_NOT_FOUND', `Compatible model ${compatId} not found`);
    }
  }
}
