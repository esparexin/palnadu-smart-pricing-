'use client';

import React from 'react';
import type { ImportBatchResponse } from '@palnadu/contracts';
import { ExportCatalogueCard } from './export-catalogue-card';

interface ImportHistorySectionProps {
  batches: ImportBatchResponse[];
  onDownloadErrors: (batchId: string) => void;
  onExportProducts: (options: {
    status?: 'draft' | 'published' | 'archived';
    includePricing: boolean;
  }) => void;
  exporting: boolean;
}

const statusBadgeClass = (status: string) =>
  status === 'completed'
    ? 'bg-green-100 text-green-800'
    : status === 'failed'
      ? 'bg-red-100 text-red-800'
      : 'bg-amber-100 text-amber-800';

export function ImportHistorySection({
  batches,
  onDownloadErrors,
  onExportProducts,
  exporting,
}: ImportHistorySectionProps) {
  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
      <div className="lg:col-span-2 space-y-4 rounded-lg border border-neutral-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-neutral-900">Import History &amp; Audit Trail</h2>
        {batches.length === 0 ? (
          <p className="text-sm text-neutral-500">No import batches found yet.</p>
        ) : (
          <>
            <div className="space-y-3 md:hidden">
              {batches.map((b) => (
                <div
                  key={b.id}
                  className="rounded-lg border border-neutral-200 bg-neutral-50/70 p-3.5 text-xs space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-neutral-900">
                        {b.fileName ?? 'Manual CSV'}
                      </p>
                      <p className="text-neutral-500">
                        {new Date(b.createdAt).toLocaleDateString()} ·{' '}
                        <span className="font-mono">{b.mode}</span>
                      </p>
                    </div>
                    <span
                      className={`inline-flex shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${statusBadgeClass(b.status)}`}
                    >
                      {b.status}
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-t border-neutral-200 pt-2">
                    <span className="text-neutral-700">
                      Rows: {b.appliedRows}/{b.totalRows} applied
                    </span>
                    {b.invalidRows > 0 ? (
                      <button
                        type="button"
                        onClick={() => onDownloadErrors(b.id)}
                        className="touch-target inline-flex items-center font-semibold text-amber-700 underline hover:text-amber-900"
                      >
                        Export Errors ({b.invalidRows})
                      </button>
                    ) : (
                      <span className="text-neutral-400">No errors</span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="hidden md:block overflow-x-auto rounded-lg border border-neutral-200">
              <table className="min-w-full divide-y divide-neutral-200 text-left text-xs">
                <thead className="bg-neutral-50">
                  <tr>
                    <th className="px-3 py-2 font-semibold text-neutral-700">Date</th>
                    <th className="px-3 py-2 font-semibold text-neutral-700">File</th>
                    <th className="px-3 py-2 font-semibold text-neutral-700">Mode</th>
                    <th className="px-3 py-2 font-semibold text-neutral-700">Status</th>
                    <th className="px-3 py-2 font-semibold text-neutral-700">Total / Applied</th>
                    <th className="px-3 py-2 font-semibold text-neutral-700">Errors</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200 bg-white">
                  {batches.map((b) => (
                    <tr key={b.id}>
                      <td className="px-3 py-2 text-neutral-600 whitespace-nowrap">
                        {new Date(b.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-3 py-2 font-medium text-neutral-900 max-w-[120px] truncate">
                        {b.fileName ?? 'Manual CSV'}
                      </td>
                      <td className="px-3 py-2 text-neutral-600 font-mono text-[11px]">{b.mode}</td>
                      <td className="px-3 py-2">
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${statusBadgeClass(b.status)}`}
                        >
                          {b.status}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-neutral-800">
                        {b.totalRows} / {b.appliedRows}
                      </td>
                      <td className="px-3 py-2">
                        {b.invalidRows > 0 ? (
                          <button
                            type="button"
                            onClick={() => onDownloadErrors(b.id)}
                            className="min-h-[44px] min-w-[44px] inline-flex items-center text-xs font-medium text-amber-700 hover:text-amber-900 underline"
                          >
                            Export ({b.invalidRows})
                          </button>
                        ) : (
                          <span className="text-neutral-400">None</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      <ExportCatalogueCard onExportProducts={onExportProducts} exporting={exporting} />
    </div>
  );
}
