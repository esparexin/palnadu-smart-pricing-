import { validateSlug, type CategoryResponse, type CategoryStatus } from '@palnadu/contracts';

export interface CategorySavePayload {
  name: string;
  slug: string;
  parentId?: string | null;
  description?: string | null;
  imageUrl?: string | null;
  displayOrder?: number;
  status?: CategoryStatus;
}

export type CategoryValues = { name: string; slug: string };
export const CATEGORY_FIELD_IDS = { name: 'cat-name', slug: 'cat-slug' } as const;
export const CATEGORY_VALIDATORS = {
  name: (v: CategoryValues) => (v.name.trim() ? null : 'Category name is required.'),
  slug: (v: CategoryValues) => validateSlug(v.slug),
};

export function resolveCategoryModalTitle(params: {
  isEditing: boolean;
  isSubcategory: boolean;
  globalMode: boolean;
  categoryScope?: string;
}): string {
  if (params.isEditing) {
    return params.globalMode || params.categoryScope === 'global'
      ? 'Edit Global Category'
      : 'Edit Category';
  }
  if (params.globalMode) {
    return params.isSubcategory ? 'Add Global Subcategory' : 'Add Global Category';
  }
  return params.isSubcategory ? 'Add Subcategory' : 'Add Category';
}

function orEmpty(value: string | null | undefined): string {
  return value || '';
}

export function initialCategoryFields(
  category?: CategoryResponse | null,
  defaultParentId?: string | null,
) {
  if (!category) {
    return {
      name: '',
      slug: '',
      parentId: orEmpty(defaultParentId),
      description: '',
      imageUrl: '',
      displayOrder: 0,
      status: 'active' as CategoryStatus,
    };
  }
  return {
    name: category.name,
    slug: category.slug,
    parentId: orEmpty(category.parentId ?? defaultParentId),
    description: orEmpty(category.description),
    imageUrl: orEmpty(category.imageUrl),
    displayOrder: category.displayOrder ?? 0,
    status: (category.status || 'active') as CategoryStatus,
  };
}

export function hasCategoryChanged(
  initial: ReturnType<typeof initialCategoryFields>,
  current: ReturnType<typeof initialCategoryFields>,
): boolean {
  return (Object.keys(initial) as Array<keyof ReturnType<typeof initialCategoryFields>>).some(
    (key) => initial[key] !== current[key],
  );
}
