'use client';

import React, { useEffect, useState } from 'react';
import type { AdminQuotationDetail, QuotationStatus } from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
import { ErrorState } from '@palnadu/ui/error-state';
import { LoadingState } from '@palnadu/ui/loading-state';
import { WorkflowDialog } from '@palnadu/ui/workflow-dialog';
import {
  QuotationMobileCard,
  QuotationTableRow,
} from '../components/quotations/quotation-list-items';
import {
  QuotationsFiltersBar,
  QuotationsPaginationBar,
} from '../components/quotations/quotations-filters-bar';
import QuotationDetailWorkflow from '../components/workflows/quotation-detail';

export default function AdminQuotationsPage() {
  const [workflow, setWorkflow] = useState<string | null>(null);
  const [quotations, setQuotations] = useState<AdminQuotationDetail[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<QuotationStatus | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(0);
  const limit = 20;

  const fetchQuotations = (targetPage = page) => {
    setLoading(true);
    setError(null);
    const query: { status?: QuotationStatus; q?: string; limit: number; offset: number } = {
      limit,
      offset: targetPage * limit,
    };
    if (selectedStatus !== 'all') query.status = selectedStatus;
    if (searchQuery.trim()) query.q = searchQuery.trim();

    apiClient.quotations
      .listQuotations(query)
      .then((res) => {
        setQuotations(res.items);
        setTotal(res.total);
        setLoading(false);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Failed to load quotation requests');
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchQuotations(page);
  }, [selectedStatus, page]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (page !== 0) setPage(0);
    else fetchQuotations(0);
  };

  const totalPages = Math.ceil(total / limit);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Quotation Requests</h1>
          <p className="mt-1 text-sm text-slate-500">
            Review incoming customer enquiries, calculate volume discounts, and issue official
            documents.
          </p>
        </div>
      </div>

      <QuotationsFiltersBar
        selectedStatus={selectedStatus}
        searchQuery={searchQuery}
        onStatusChange={(val) => {
          setSelectedStatus(val);
          setPage(0);
        }}
        onSearchQueryChange={setSearchQuery}
        onSearchSubmit={handleSearchSubmit}
      />

      {loading ? (
        <LoadingState label="Loading quotation requests..." />
      ) : error ? (
        <ErrorState
          title="Error Loading Requests"
          message={error}
          retry={() => fetchQuotations(page)}
        />
      ) : quotations.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center shadow-sm">
          <p className="text-base font-semibold text-slate-900">No quotation requests found</p>
          <p className="mt-1 text-sm text-slate-500">
            {selectedStatus !== 'all' || searchQuery
              ? 'Try adjusting your filters or search terms.'
              : 'Incoming requests submitted via the storefront will appear here.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:hidden">
            {quotations.map((q) => (
              <QuotationMobileCard key={q.id} quotation={q} onSelect={() => setWorkflow(q.id)} />
            ))}
          </div>

          <div className="overflow-hidden rounded-xl border border-line bg-surface-card">
            <div className="hidden xl:block overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-700">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-900">
                  <tr>
                    <th scope="col" className="px-4 py-3">
                      Reference
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Customer
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Contact
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Status
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Items
                    </th>
                    <th scope="col" className="px-4 py-3 text-right">
                      Estimated Total
                    </th>
                    <th scope="col" className="px-4 py-3 text-right">
                      Date
                    </th>
                    <th scope="col" className="px-4 py-3 text-right">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {quotations.map((q) => (
                    <QuotationTableRow
                      key={q.id}
                      quotation={q}
                      onSelect={() => setWorkflow(q.id)}
                    />
                  ))}
                </tbody>
              </table>
            </div>
            <QuotationsPaginationBar
              page={page}
              total={total}
              totalPages={totalPages}
              onPrev={() => setPage((p) => Math.max(0, p - 1))}
              onNext={() => setPage((p) => p + 1)}
            />
          </div>
        </div>
      )}

      {workflow && (
        <WorkflowDialog fullScreen title="Quotation Review" onClose={() => setWorkflow(null)}>
          <QuotationDetailWorkflow
            key={workflow}
            id={workflow}
            headingLevel="h2"
            onClose={() => setWorkflow(null)}
            onSaved={(updated) =>
              setQuotations((items) =>
                items.map((item) => (item.id === updated.id ? updated : item)),
              )
            }
          />
        </WorkflowDialog>
      )}
    </div>
  );
}
