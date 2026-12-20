'use client';

import React from 'react';
import type { ImportPreviewResponse } from '@palnadu/contracts';

export function ImportPreviewActions({
  hasErrors,
  committing,
  validRows,
  onDownloadErrors,
  onCancel,
  onConfirm,
  compact = false,
}: {
  hasErrors: boolean;
  committing: boolean;
  validRows: number;
  onDownloadErrors: () => void;
  onCancel: () => void;
  onConfirm: () => void;
  compact?: boolean;
}) {
  return (
    <>
      {hasErrors && (
        <button
          type="button"
          onClick={onDownloadErrors}
          className={`touch-target inline-flex items-center justify-center rounded-md border border-amber-300 bg-amber-50 font-medium text-amber-900 hover:bg-amber-100 focus:outline-none focus:ring-2 focus:ring-amber-500 ${compact ? 'px-3 text-xs' : 'px-4 py-2 text-sm'}`}
        >
          {compact ? 'Errors CSV' : 'Download Correction CSV'}
        </button>
      )}
      <button
        type="button"
        onClick={onCancel}
        disabled={committing}
        className={`touch-target inline-flex items-center justify-center rounded-md border border-slate-300 bg-white font-medium text-slate-700 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-500 disabled:opacity-50 ${compact ? 'px-3 text-xs' : 'px-4 py-2 text-sm'}`}
      >
        Cancel
      </button>
      <button
        type="button"
        onClick={onConfirm}
        disabled={committing || hasErrors || validRows === 0}
        className={`touch-target inline-flex items-center justify-center rounded-md bg-emerald-600 font-semibold text-white shadow-sm hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:opacity-50 ${compact ? 'flex-1 px-4 text-sm' : 'px-6 py-2 text-sm'}`}
      >
        {committing
          ? compact
            ? 'Applying...'
            : 'Applying Changes...'
          : `Confirm ${validRows} Rows`}
      </button>
    </>
  );
}

function rowChangesText(row: ImportPreviewResponse['previewRows'][number], isInvalid: boolean) {
  if (isInvalid) return 'Correct this row';
  return Array.isArray(row.changes) && row.changes.length ? row.changes.join(', ') : 'Unchanged';
}

export function ImportPreviewRows({ rows }: { rows: ImportPreviewResponse['previewRows'] }) {
  return (
    <>
      <div className="md:hidden space-y-2.5">
        {rows.map((row, idx) => {
          const data = (row.data ?? {}) as Record<string, unknown>;
          const isInvalid = row.status === 'invalid';
          return (
            <div
              key={idx}
              className={`rounded-lg border p-3 text-xs space-y-1.5 ${
                isInvalid ? 'border-red-200 bg-red-50/50' : 'border-neutral-200 bg-white'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-neutral-900">
                  Row {String(row.rowNumber ?? '')} · {String(data.name ?? '-')}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    isInvalid ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'
                  }`}
                >
                  {String(row.status ?? '')}
                </span>
              </div>
              <div className="font-mono text-neutral-600">SKU: {String(data.sku ?? '-')}</div>
              <div className="text-neutral-700 break-words">{rowChangesText(row, isInvalid)}</div>
            </div>
          );
        })}
      </div>

      <div className="hidden md:block overflow-x-auto rounded-lg border border-neutral-200">
        <table className="min-w-full divide-y divide-neutral-200 text-left text-xs">
          <thead className="bg-neutral-50">
            <tr>
              <th className="px-3 py-2 font-semibold text-neutral-700">Row</th>
              <th className="px-3 py-2 font-semibold text-neutral-700">Status</th>
              <th className="px-3 py-2 font-semibold text-neutral-700">Target and changes</th>
              <th className="px-3 py-2 font-semibold text-neutral-700">SKU</th>
              <th className="px-3 py-2 font-semibold text-neutral-700">Name</th>
              <th className="px-3 py-2 font-semibold text-neutral-700">MRP (Paise)</th>
              <th className="px-3 py-2 font-semibold text-neutral-700">Selling Price</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200 bg-white">
            {rows.map((row, idx) => {
              const data = (row.data ?? {}) as Record<string, unknown>;
              const isInvalid = row.status === 'invalid';
              return (
                <tr key={idx} className={isInvalid ? 'bg-red-50/50' : ''}>
                  <td className="px-3 py-2 font-medium text-neutral-900">
                    {String(row.rowNumber ?? '')}
                  </td>
                  <td className="px-3 py-2">
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        isInvalid ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'
                      }`}
                    >
                      {String(row.status ?? '')}
                    </span>
                  </td>
                  <td className="px-3 py-2 break-all">
                    {Boolean(row.productId) && <div>Product {String(row.productId)}</div>}
                    {Boolean(row.variantId) && <div>Variant {String(row.variantId)}</div>}
                    {rowChangesText(row, isInvalid)}
                  </td>
                  <td className="px-3 py-2 text-neutral-800 font-mono">
                    {String(data.sku ?? '-')}
                  </td>
                  <td className="px-3 py-2 text-neutral-800">{String(data.name ?? '-')}</td>
                  <td className="px-3 py-2 text-neutral-600">{String(data.mrpPaise ?? '-')}</td>
                  <td className="px-3 py-2 text-neutral-600">
                    {String(data.sellingPricePaise ?? '-')}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
