import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { BrandLogo } from '@palnadu/ui/brand-logo';
import { BrandModal } from '@palnadu/ui/brand-modal';
import { CategoryModal } from '@palnadu/ui/category-modal';
import { WorkflowDialog } from '@palnadu/ui/workflow-dialog';

describe('WorkflowDialog and compact Brand/Category modals', () => {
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
    expect(categoryHtml).toContain('max-w-md');
    expect(categoryHtml).toContain('Cancel');
    expect(categoryHtml).toContain('Create Category');
    expect(categoryHtml).not.toContain('id="cat-slug"');
    expect(categoryHtml).not.toContain('Edit URL');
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
});
