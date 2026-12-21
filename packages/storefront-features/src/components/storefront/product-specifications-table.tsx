'use client';

import React, { useState } from 'react';
import { formatProductSpecifications, type PublicProductDto } from '@palnadu/contracts';

const DEFAULT_VISIBLE_SPECS = 5;

export interface ProductSpecificationsTableProps {
  product: PublicProductDto;
  sections?: 'all' | 'specs-only' | 'variants-only';
  compact?: boolean;
}

export function ProductSpecificationsTable({
  product,
  sections = 'all',
  compact = false,
}: ProductSpecificationsTableProps) {
  const [expanded, setExpanded] = useState(false);
  const showSpecs = sections !== 'variants-only';
  const showVariants = sections !== 'specs-only';
  const specs = showSpecs ? formatProductSpecifications(product.specifications) : [];
  const hasVariants = showVariants && product.variants.length > 0;

  if (specs.length === 0 && !hasVariants) {
    return null;
  }

  const canCollapse = specs.length > DEFAULT_VISIBLE_SPECS;
  const visibleSpecs = canCollapse && !expanded ? specs.slice(0, DEFAULT_VISIBLE_SPECS) : specs;

  return (
    <div className="space-y-4">
      {specs.length > 0 && (
        <section className="border-t border-line pt-3">
          <h2
            className={
              compact
                ? 'text-xs font-semibold text-ink sm:text-sm'
                : 'text-sm font-bold text-ink sm:text-base'
            }
          >
            Specifications
          </h2>
          <dl className="mt-2 divide-y divide-line border-t border-line">
            {visibleSpecs.map((row) => (
              <div
                key={row.key}
                className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] gap-3 py-1.5 text-xs sm:text-sm"
              >
                <dt className="break-words font-medium text-ink-muted">{row.label}</dt>
                <dd className="break-words font-medium text-ink">{row.value}</dd>
              </div>
            ))}
          </dl>
          {canCollapse && (
            <button
              type="button"
              aria-expanded={expanded}
              onClick={() => setExpanded((prev) => !prev)}
              className="mt-1 inline-flex min-h-[40px] items-center text-xs font-semibold text-accent hover:underline"
            >
              {expanded ? 'Show fewer specifications' : `Show all ${specs.length} specifications`}
            </button>
          )}
        </section>
      )}

      {hasVariants && (
        <details className="border-t border-line pt-3">
          <summary className="flex min-h-[44px] cursor-pointer items-center justify-between text-sm font-semibold text-ink select-none">
            <span>Compare all {product.variants.length} options</span>
            <span className="text-xs font-medium text-accent">View table</span>
          </summary>
          <div className="mt-2 overflow-x-auto border-t border-line">
            <table className="min-w-full text-left text-xs text-ink sm:text-sm">
              <thead className="border-b border-line bg-surface text-xs font-semibold text-ink">
                <tr>
                  <th scope="col" className="px-3 py-2">
                    Model
                  </th>
                  <th scope="col" className="px-3 py-2">
                    SKU
                  </th>
                  <th scope="col" className="px-3 py-2">
                    Details
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {product.variants.map((v) => {
                  const formattedOpts = formatProductSpecifications(v.options);
                  return (
                    <tr key={v.id}>
                      <td className="break-words px-3 py-2 font-medium text-ink">
                        {v.model || '—'}
                      </td>
                      <td className="break-all px-3 py-2 font-mono text-xs text-ink-muted">
                        {v.sku || '—'}
                      </td>
                      <td className="break-words px-3 py-2 text-xs text-ink-muted">
                        {formattedOpts.length > 0
                          ? formattedOpts.map((o) => `${o.label}: ${o.value}`).join(', ')
                          : 'Standard'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </div>
  );
}
