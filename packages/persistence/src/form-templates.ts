import { and, eq, sql } from 'drizzle-orm';
import {
  slugify,
  type FormTemplateCreate,
  type FormTemplateDto,
  type FormTemplateDuplicate,
  type FormTemplateUpdate,
} from '@palnadu/contracts';
import type { DbExecutor } from './client.js';
import {
  assertTemplateRefsAllowed,
  replaceTemplateCategoryAssignments,
  replaceTemplateFields,
} from './form-template-helpers.js';
import { findFormTemplateById, hydrateFormTemplates } from './form-template-hydration.js';
import { productFormTemplates } from './form-templates.schema.js';
import { persistenceError } from './master-data.helpers.js';

export async function findFormTemplateConflict(
  db: DbExecutor,
  shopId: string | null,
  slug: string,
  excludeId?: string,
) {
  const normSlug = slug.trim().toLowerCase();
  const conditions = [
    shopId ? eq(productFormTemplates.shopId, shopId) : eq(productFormTemplates.scope, 'global'),
    eq(sql`lower(btrim(${productFormTemplates.slug}))`, normSlug),
  ];
  if (excludeId) conditions.push(sql`${productFormTemplates.id} <> ${excludeId}`);
  const rows = await db
    .select({ id: productFormTemplates.id, slug: productFormTemplates.slug })
    .from(productFormTemplates)
    .where(and(...conditions))
    .limit(1);
  return rows[0] ?? null;
}

export async function createFormTemplate(
  db: DbExecutor,
  shopId: string | null,
  input: FormTemplateCreate,
): Promise<FormTemplateDto> {
  await assertTemplateRefsAllowed(db, shopId, input.fields, input.categoryIds);
  return db.transaction(async (tx) => {
    const scope = shopId ? 'shop' : 'global';
    const visibility = shopId ? 'private' : 'approved_global';
    const [created] = await tx
      .insert(productFormTemplates)
      .values({
        shopId,
        scope,
        visibility,
        name: input.name.trim(),
        slug: input.slug.trim().toLowerCase(),
        description: input.description?.trim() || null,
      })
      .returning();

    await replaceTemplateFields(tx, created.id, input.fields ?? []);
    if (input.categoryIds?.length) {
      await replaceTemplateCategoryAssignments(tx, shopId, created.id, input.categoryIds);
    }
    const [hydrated] = await hydrateFormTemplates(tx, shopId, [created]);
    return hydrated!;
  });
}

export async function updateFormTemplate(
  db: DbExecutor,
  shopId: string,
  id: string,
  input: FormTemplateUpdate,
): Promise<FormTemplateDto | null> {
  await assertTemplateRefsAllowed(db, shopId, input.fields, input.categoryIds);
  return db.transaction(async (tx) => {
    const [updated] = await tx
      .update(productFormTemplates)
      .set({
        ...(input.name !== undefined ? { name: input.name.trim() } : {}),
        ...(input.slug !== undefined ? { slug: input.slug.trim().toLowerCase() } : {}),
        ...(input.description !== undefined
          ? { description: input.description?.trim() || null }
          : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
        updatedAt: new Date(),
      })
      .where(and(eq(productFormTemplates.id, id), eq(productFormTemplates.shopId, shopId)))
      .returning();
    if (!updated) return null;

    if (input.fields !== undefined) {
      await replaceTemplateFields(tx, updated.id, input.fields);
    }
    if (input.categoryIds !== undefined) {
      await replaceTemplateCategoryAssignments(tx, shopId, updated.id, input.categoryIds);
    }
    const [hydrated] = await hydrateFormTemplates(tx, shopId, [updated]);
    return hydrated ?? null;
  });
}

async function resolveUniqueCopySlug(
  db: DbExecutor,
  shopId: string,
  baseSlug: string,
): Promise<string> {
  const cleanBase = slugify(baseSlug).slice(0, 105) || 'template';
  if (!(await findFormTemplateConflict(db, shopId, cleanBase))) return cleanBase;
  for (let i = 2; i <= 50; i += 1) {
    const next = `${cleanBase}-${i}`.slice(0, 120);
    if (!(await findFormTemplateConflict(db, shopId, next))) return next;
  }
  return `${cleanBase}-${Date.now().toString(36)}`.slice(0, 120);
}

export async function duplicateFormTemplate(
  db: DbExecutor,
  shopId: string,
  sourceId: string,
  input: FormTemplateDuplicate = {},
): Promise<FormTemplateDto | null> {
  const source = await findFormTemplateById(db, shopId, sourceId);
  if (!source) return null;
  if (input.categoryIds?.length) {
    await assertTemplateRefsAllowed(db, shopId, undefined, input.categoryIds);
  }

  const nextName = (input.name?.trim() || `${source.name} (Copy)`).slice(0, 120);
  const nextSlug = input.slug
    ? input.slug.trim().toLowerCase()
    : await resolveUniqueCopySlug(db, shopId, `${source.slug}-copy`);

  if (input.slug && (await findFormTemplateConflict(db, shopId, nextSlug))) {
    throw persistenceError('DUPLICATE_TEMPLATE', 'Template slug already exists');
  }

  return db.transaction(async (tx) => {
    const [created] = await tx
      .insert(productFormTemplates)
      .values({
        shopId,
        scope: 'shop',
        visibility: 'private',
        sourceTemplateId: source.id,
        name: nextName,
        slug: nextSlug,
        description: source.description,
      })
      .returning();

    await replaceTemplateFields(
      tx,
      created.id,
      source.fields.map((f) => ({
        attributeId: f.attributeId,
        section: f.section,
        isRequired: f.isRequired,
        sortOrder: f.sortOrder,
        defaultValue: f.defaultValue,
        labelOverride: f.labelOverride,
        unitIdOverride: f.unitIdOverride,
        optionsOverride: f.optionsOverride,
        conditionalRuleOverride: f.conditionalRuleOverride,
        isVariantOption: f.isVariantOption,
      })),
    );

    if (input.categoryIds?.length) {
      await replaceTemplateCategoryAssignments(tx, shopId, created.id, input.categoryIds);
    }
    const [hydrated] = await hydrateFormTemplates(tx, shopId, [created]);
    return hydrated!;
  });
}

export async function assignTemplateToCategories(
  db: DbExecutor,
  shopId: string,
  templateId: string,
  categoryIds: readonly string[],
): Promise<FormTemplateDto | null> {
  const existing = await findFormTemplateById(db, shopId, templateId);
  if (!existing) return null;
  await assertTemplateRefsAllowed(db, shopId, undefined, categoryIds);
  return db.transaction(async (tx) => {
    await replaceTemplateCategoryAssignments(tx, shopId, templateId, categoryIds);
    return findFormTemplateById(tx, shopId, templateId);
  });
}

export async function deleteFormTemplate(db: DbExecutor, shopId: string, id: string) {
  const deleted = await db
    .delete(productFormTemplates)
    .where(and(eq(productFormTemplates.id, id), eq(productFormTemplates.shopId, shopId)))
    .returning({ id: productFormTemplates.id });
  return deleted.length > 0;
}
