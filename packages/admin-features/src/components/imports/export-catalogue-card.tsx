'use client';

import React, { useState } from 'react';

export function ExportCatalogueCard({
  onExportProducts,
  exporting,
}: {
  onExportProducts: (options: {
    status?: 'draft' | 'published' | 'archived';
    includePricing: boolean;
  }) => void;
  exporting: boolean;
}) {
  const [exportStatus, setExportStatus] = useState<'draft' | 'published' | 'archived' | ''>('');
  const [includePricing, setIncludePricing] = useState(false);

  const handleExport = (e: React.FormEvent) => {
    e.preventDefault();
    onExportProducts({
      status: exportStatus ? exportStatus : undefined,
      includePricing,
    });
  };

  return (
    <div className="space-y-4 rounded-lg border border-neutral-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-bold text-neutral-900">Export Catalogue</h2>
      <p className="text-xs text-neutral-600">
        Export products to a CSV file. Private pricing fields are omitted unless explicitly
        selected.
      </p>
      <form onSubmit={handleExport} className="space-y-4 text-sm">
        <div>
          <label
            htmlFor="export-status-filter"
            className="block text-xs font-semibold text-neutral-700 mb-1"
          >
            Status Filter
          </label>
          <select
            id="export-status-filter"
            value={exportStatus}
            onChange={(e) =>
              setExportStatus(e.target.value as 'draft' | 'published' | 'archived' | '')
            }
            className="w-full rounded-md border border-neutral-300 p-2 text-sm focus:border-blue-500 focus:outline-none"
          >
            <option value="">All Statuses</option>
            <option value="draft">Draft Only</option>
            <option value="published">Published Only</option>
            <option value="archived">Archived Only</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            id="includePricing"
            checked={includePricing}
            onChange={(e) => setIncludePricing(e.target.checked)}
            className="h-4 w-4 rounded border-neutral-300 text-blue-600 focus:ring-blue-500"
          />
          <label htmlFor="includePricing" className="text-xs font-medium text-neutral-700">
            Include pricing columns (MRP, Offer Price)
          </label>
        </div>

        <button
          type="submit"
          disabled={exporting}
          className="w-full inline-flex min-h-[44px] items-center justify-center rounded-md bg-neutral-900 px-4 py-2 text-sm font-semibold text-white hover:bg-neutral-800 focus:outline-none focus:ring-2 focus:ring-neutral-500 disabled:opacity-50"
        >
          {exporting ? 'Generating CSV...' : 'Export CSV'}
        </button>
      </form>
    </div>
  );
}
