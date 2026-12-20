'use client';

import React from 'react';
import type { ImportPreviewResponse } from '@palnadu/contracts';
import { MobileActionBar } from '@palnadu/ui/mobile-action-bar';
import { ImportPreviewActions, ImportPreviewRows } from './import-preview-rows';

interface ImportPreviewSectionProps {
  preview: ImportPreviewResponse;
  committing: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  onDownloadErrors: () => void;
}

export function ImportPreviewSection({
  preview,
  committing,
  onConfirm,
  onCancel,
  onDownloadErrors,
}: ImportPreviewSectionProps) {
  const [page, setPage] = React.useState(0);
  const start = page * 10;
  const hasErrors = preview.invalidRows > 0;
  const pageRows = preview.previewRows.slice(start, start + 10);

  return (
    <div className="space-y-6 rounded-lg border border-neutral-200 bg-white p-6 shadow-sm">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-neutral-900">Import Preview</h2>
          <p className="text-sm text-neutral-600">
            Mode: <span className="font-semibold">{preview.mode}</span> | Total: {preview.totalRows}{' '}
            rows
          </p>
        </div>
        <div className="hidden md:flex flex-wrap items-center gap-3">
          <ImportPreviewActions
            hasErrors={hasErrors}
            committing={committing}
            validRows={preview.validRows}
            onDownloadErrors={onDownloadErrors}
            onCancel={onCancel}
            onConfirm={onConfirm}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-lg bg-neutral-50 p-4 border border-neutral-200">
          <p className="text-xs font-medium uppercase text-neutral-500">Total Rows</p>
          <p className="mt-1 text-2xl font-bold text-neutral-900">{preview.totalRows}</p>
        </div>
        <div className="rounded-lg bg-green-50 p-4 border border-green-200">
          <p className="text-xs font-medium uppercase text-green-700">Valid Rows</p>
          <p className="mt-1 text-2xl font-bold text-green-900">{preview.validRows}</p>
        </div>
        <div className="rounded-lg bg-red-50 p-4 border border-red-200">
          <p className="text-xs font-medium uppercase text-red-700">Invalid Rows</p>
          <p className="mt-1 text-2xl font-bold text-red-900">{preview.invalidRows}</p>
        </div>
      </div>

      {hasErrors && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4">
          <h3 className="font-semibold text-red-900">
            Validation Errors ({preview.errors.length})
          </h3>
          <p className="mt-1 text-xs text-red-700">
            Fix these in your spreadsheet or download the correction CSV.
          </p>
          <div className="mt-3 max-h-48 overflow-y-auto space-y-1">
            {preview.errors.slice(0, 50).map((err, idx) => (
              <div key={idx} className="text-xs text-red-800">
                <span className="font-bold">Row {err.rowNumber}</span>
                {err.field && <span> [{err.field}]</span>}: {err.reason}
              </div>
            ))}
          </div>
        </div>
      )}

      <div>
        <h3 className="mb-2 text-sm font-semibold text-neutral-900">
          Preview · {start + 1}–{Math.min(start + 10, preview.totalRows)} of {preview.totalRows}
        </h3>
        <ImportPreviewRows rows={pageRows} />
        {preview.previewRows.length > 10 && (
          <div className="mt-3 flex justify-between">
            <button
              type="button"
              className="min-h-[44px] rounded border border-neutral-200 px-3 text-xs font-medium disabled:opacity-50"
              disabled={page === 0}
              onClick={() => setPage(page - 1)}
            >
              Previous
            </button>
            <button
              type="button"
              className="min-h-[44px] rounded border border-neutral-200 px-3 text-xs font-medium disabled:opacity-50"
              disabled={start + 10 >= preview.previewRows.length}
              onClick={() => setPage(page + 1)}
            >
              Next
            </button>
          </div>
        )}
      </div>

      <MobileActionBar ariaLabel="Import confirmation actions">
        <div className="flex gap-2">
          <ImportPreviewActions
            hasErrors={hasErrors}
            committing={committing}
            validRows={preview.validRows}
            onDownloadErrors={onDownloadErrors}
            onCancel={onCancel}
            onConfirm={onConfirm}
            compact
          />
        </div>
      </MobileActionBar>
    </div>
  );
}
