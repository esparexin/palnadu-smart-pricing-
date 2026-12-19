import React from 'react';
import { formatProductSpecifications, type PublicProductDto } from '@palnadu/contracts';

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
  const showSpecs = sections !== 'variants-only';
  const showVariants = sections !== 'specs-only';
  const specs = showSpecs ? formatProductSpecifications(product.specifications) : [];
  const hasVariants = showVariants && product.variants.length > 0;

  if (specs.length === 0 && !hasVariants) {
    return null;
  }

  return (
    <div className="space-y-4">
      {specs.length > 0 && (
        <section
          className={
            compact
              ? 'rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 sm:px-4 sm:py-3'
              : 'rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5'
          }
        >
          <h2
            className={
              compact
                ? 'text-sm font-semibold text-slate-900'
                : 'text-base font-bold text-slate-900'
            }
          >
            Specifications
          </h2>
          <dl
            className={
              compact
                ? 'mt-2 divide-y divide-slate-100 border-t border-slate-100'
                : 'mt-3 divide-y divide-slate-100 border-t border-slate-100'
            }
          >
            {specs.map((row) => (
              <div
                key={row.key}
                className={
                  compact
                    ? 'grid grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] gap-3 py-1.5 text-xs sm:text-sm'
                    : 'grid grid-cols-2 gap-2 py-2 sm:grid-cols-3 sm:gap-4'
                }
              >
                <dt
                  className={
                    compact
                      ? 'break-words font-medium text-slate-500'
                      : 'break-words text-xs font-medium text-slate-500 sm:text-sm'
                  }
                >
                  {row.label}
                </dt>
                <dd
                  className={
                    compact
                      ? 'break-words font-medium text-slate-900'
                      : 'break-words text-xs font-medium text-slate-900 sm:col-span-2 sm:text-sm'
                  }
                >
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {hasVariants && (
        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <h2 className="text-base font-bold text-slate-900">Options</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="min-w-full text-left text-xs text-slate-700 sm:text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-800">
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
              <tbody className="divide-y divide-slate-100">
                {product.variants.map((v) => {
                  const formattedOpts = formatProductSpecifications(v.options);
                  return (
                    <tr key={v.id} className="hover:bg-slate-50">
                      <td className="break-words px-3 py-2 font-medium text-slate-900">
                        {v.model || '—'}
                      </td>
                      <td className="break-all px-3 py-2 font-mono text-xs text-slate-600">
                        {v.sku || '—'}
                      </td>
                      <td className="break-words px-3 py-2 text-xs text-slate-600">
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
        </section>
      )}
    </div>
  );
}
