'use client';

import type { CategoryResponse } from '@palnadu/contracts';
import type { CategoryTreeIndex } from './catalogue-filter-index';

function categoryButtonTone(isSelected: boolean, isPartial: boolean, hasChildren: boolean): string {
  const indent = hasChildren ? '' : 'ml-1';
  if (isSelected) return `${indent} bg-accent-soft font-semibold text-accent`;
  if (isPartial) return `${indent} font-semibold text-ink`;
  return `${indent} font-medium text-ink hover:bg-surface`;
}

export function CategoryNodeRow({
  node,
  depth,
  selectedCategory,
  selectedCatId,
  index,
  expandedIds,
  onToggleExpand,
  onSelectCategory,
}: {
  node: CategoryResponse;
  depth: number;
  selectedCategory: string;
  selectedCatId?: string;
  index: CategoryTreeIndex;
  expandedIds: ReadonlySet<string>;
  onToggleExpand: (id: string) => void;
  onSelectCategory: (slug: string) => void;
}) {
  const children = index.childrenByParent.get(node.id) ?? [];
  const hasChildren = children.length > 0;
  const isExpanded = expandedIds.has(node.id);
  const isSelected = selectedCategory === node.slug;
  const isPartial =
    !isSelected && Boolean(selectedCatId && index.descendantsById.get(node.id)?.has(selectedCatId));
  const checkState = isSelected ? 'true' : isPartial ? 'mixed' : 'false';

  return (
    <li>
      <div
        style={depth > 0 ? { paddingLeft: `${depth * 0.875}rem` } : undefined}
        className="flex items-center gap-1"
      >
        {hasChildren && (
          <button
            type="button"
            aria-expanded={isExpanded}
            aria-label={`${isExpanded ? 'Collapse' : 'Expand'} ${node.name}`}
            onClick={() => onToggleExpand(node.id)}
            className="inline-flex h-10 w-8 min-h-[40px] shrink-0 items-center justify-center rounded-md text-ink-muted hover:bg-surface hover:text-ink"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              className={`h-3.5 w-3.5 transition-transform ${isExpanded ? 'rotate-90' : ''}`}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </button>
        )}

        <button
          type="button"
          role="checkbox"
          aria-checked={checkState}
          onClick={() => onSelectCategory(isSelected ? '' : node.slug)}
          className={`flex min-h-[40px] min-w-0 flex-1 items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-xs transition sm:text-sm ${categoryButtonTone(
            isSelected,
            isPartial,
            hasChildren,
          )}`}
        >
          <span className="break-words">{node.name}</span>
          {checkState !== 'false' && (
            <span aria-hidden="true" className="shrink-0 text-xs font-bold text-accent">
              {isSelected ? '✓' : '−'}
            </span>
          )}
        </button>
      </div>

      {hasChildren && isExpanded && (
        <ul className="mt-0.5 space-y-0.5">
          {children.map((child) => (
            <CategoryNodeRow
              key={child.id}
              node={child}
              depth={depth + 1}
              selectedCategory={selectedCategory}
              selectedCatId={selectedCatId}
              index={index}
              expandedIds={expandedIds}
              onToggleExpand={onToggleExpand}
              onSelectCategory={onSelectCategory}
            />
          ))}
        </ul>
      )}
    </li>
  );
}
