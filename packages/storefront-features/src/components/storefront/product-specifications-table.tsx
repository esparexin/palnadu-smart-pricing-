import React from 'react';
import type { PublicProductDto } from '@palnadu/contracts';

export interface ProductSpecificationsTableProps {
  product: PublicProductDto;
}

export function ProductSpecificationsTable({ product }: ProductSpecificationsTableProps) {
  const specs = Object.entries(product.specifications || {});
  if (specs.length === 0 && product.variants.length === 0) {
    return null;
  }

  return (
    <div className="space-y-4">
      {specs.length > 0 && (
        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <h2 className="text-base font-bold text-slate-900">Specifications</h2>
          <dl className="mt-3 divide-y divide-slate-100 border-t border-slate-100">
            {specs.map(([key, val]) => (
              <div key={key} className="grid grid-cols-2 gap-2 py-2 sm:grid-cols-3 sm:gap-4">
                <dt className="break-words text-xs font-medium capitalize text-slate-500 sm:text-sm">
                  {key}
                </dt>
                <dd className="break-words font-mono text-xs text-slate-900 sm:col-span-2 sm:text-sm">
                  {typeof val === 'object' ? JSON.stringify(val) : String(val)}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {product.variants.length > 0 && (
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
                {product.variants.map((v) => (
                  <tr key={v.id} className="hover:bg-slate-50">
                    <td className="break-words px-3 py-2 font-medium text-slate-900">
                      {v.model || '—'}
                    </td>
                    <td className="break-all px-3 py-2 font-mono text-xs text-slate-600">
                      {v.sku || '—'}
                    </td>
                    <td className="break-words px-3 py-2 text-xs text-slate-600">
                      {Object.keys(v.options || {}).length > 0
                        ? Object.entries(v.options)
                            .map(([k, val]) => `${k}: ${String(val)}`)
                            .join(', ')
                        : 'Standard'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
