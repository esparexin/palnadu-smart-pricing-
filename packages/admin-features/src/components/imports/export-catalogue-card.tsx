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
    <div className="space-y-4 rounded-lg border border-line bg-surface-card p-6 shadow-sm">
      <h2 className="text-lg font-bold text-ink">Export Catalogue</h2>
      <p className="text-xs text-ink-muted">
        Export products to a CSV file. Private pricing fields are omitted unless explicitly
        selected.
      </p>
      <form onSubmit={handleExport} className="space-y-4 text-sm">
        <div>
          <label
            htmlFor="export-status-filter"
            className="block text-xs font-semibold text-ink mb-1"
          >
            Status Filter
          </label>
          <select
            id="export-status-filter"
            value={exportStatus}
            onChange={(e) =>
              setExportStatus(e.target.value as 'draft' | 'published' | 'archived' | '')
            }
            className="min-h-[44px] w-full rounded-md border border-line bg-surface-card p-2 text-sm text-ink focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent-focus"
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
            className="h-4 w-4 rounded border-line accent-emerald-700 focus:ring-accent-focus"
          />
          <label htmlFor="includePricing" className="text-xs font-medium text-ink">
            Include pricing columns (MRP, Offer Price)
          </label>
        </div>

        <button
          type="submit"
          disabled={exporting}
          className="w-full inline-flex min-h-[44px] items-center justify-center rounded-md bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-accent-focus disabled:opacity-50"
        >
          {exporting ? 'Generating CSV...' : 'Export CSV'}
        </button>
      </form>
    </div>
  );
}
