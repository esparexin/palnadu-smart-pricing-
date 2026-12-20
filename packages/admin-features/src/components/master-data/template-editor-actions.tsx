import type { TemplateFieldInput, FormTemplateDto } from '@palnadu/contracts';
import { slugify, validateSlug } from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
import { toTemplateFieldInput, type TemplateFieldDraft } from './template-field-row';

export type TemplateModalMode = 'create' | 'edit' | 'duplicate' | 'assign' | 'preview';

export async function saveTemplateModalAction(params: {
  mode: TemplateModalMode;
  template: FormTemplateDto | null;
  name: string;
  slug: string;
  description: string;
  fields: readonly TemplateFieldDraft[];
  categoryIds: ReadonlySet<string>;
}): Promise<void> {
  const { mode, template, name, slug, description, fields, categoryIds } = params;
  const selectedCats = Array.from(categoryIds);

  if (mode === 'assign' && template) {
    await apiClient.masterData.templates.assignCategories(template.id, selectedCats);
    return;
  }

  const trimmedName = name.trim();
  const finalSlug = (slug || slugify(trimmedName)).trim();
  if (!trimmedName) throw new Error('Template name is required.');
  const slugErr = validateSlug(finalSlug);
  if (slugErr) throw new Error(slugErr);

  const fieldInputs: TemplateFieldInput[] = fields.map(toTemplateFieldInput);
  const desc = description.trim() || null;

  if (mode === 'create') {
    await apiClient.masterData.templates.create({
      name: trimmedName,
      slug: finalSlug,
      description: desc,
      fields: fieldInputs,
      categoryIds: selectedCats,
    });
    return;
  }

  if (mode === 'edit' && template) {
    await apiClient.masterData.templates.update(template.id, {
      name: trimmedName,
      slug: finalSlug,
      description: desc,
      fields: fieldInputs,
      categoryIds: selectedCats,
    });
    return;
  }

  if (mode === 'duplicate' && template) {
    const copy = await apiClient.masterData.templates.duplicate(template.id, {
      name: trimmedName,
      slug: finalSlug,
      categoryIds: selectedCats,
    });
    await apiClient.masterData.templates.update(copy.id, {
      description: desc,
      fields: fieldInputs,
      categoryIds: selectedCats,
    });
  }
}
