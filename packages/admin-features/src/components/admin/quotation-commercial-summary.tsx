'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { formatCurrencyFromPaise, type QuotationMetricsResponse } from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
import { ErrorState } from '@palnadu/ui/error-state';

const formatCurrency = (paise: number) =>
  formatCurrencyFromPaise(paise, { maximumFractionDigits: 0 });

export function QuotationCommercialSummary() {
  const [metrics, setMetrics] = useState<QuotationMetricsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadMetrics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.quotations.getMetrics();
      setMetrics(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load quotation summary metrics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMetrics();
  }, [loadMetrics]);

  return (
    <section aria-labelledby="quote-summary-heading" className="space-y-3">
      <div>
        <h2 id="quote-summary-heading" className="font-semibold text-base text-slate-900">
          Quotation Summary
        </h2>
        <p className="text-xs text-slate-500">
          Submitted quote requests and estimated values (non-sales).
        </p>
      </div>

      {loading ? (
        <div role="status" aria-live="polite" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <span className="sr-only">Loading quotation metrics...</span>
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              aria-hidden="true"
              className="rounded-xl border border-line bg-surface-card p-4"
            >
              <div className="h-3.5 w-20 animate-pulse motion-reduce:animate-none rounded bg-slate-200" />
              <div className="mt-2 h-8 w-24 animate-pulse motion-reduce:animate-none rounded bg-slate-100" />
            </div>
          ))}
        </div>
      ) : error ? (
        <ErrorState
          title="Unable to load quotation metrics"
          message={error}
          retry={() => void loadMetrics()}
          retryLabel="Retry"
        />
      ) : metrics ? (
        <div className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-line bg-surface-card p-4">
              <span className="block text-xs font-medium text-ink-muted">Requests</span>
              <div className="mt-1 font-bold text-2xl text-ink">
                {metrics.totalRequestsReceived}
              </div>
            </div>

            <div className="rounded-xl border border-line bg-surface-card p-4">
              <span className="block text-xs font-medium text-ink-muted">Quotations</span>
              <div className="mt-1 font-bold text-2xl text-ink">
                {metrics.totalQuotationsGenerated}
              </div>
            </div>

            <div className="rounded-xl border border-line bg-surface-card p-4">
              <span className="block text-xs font-medium text-ink-muted">Estimated Value</span>
              <div className="mt-1 font-bold text-2xl text-accent">
                {formatCurrency(metrics.totalQuotationValuePaise)}
              </div>
            </div>
          </div>

          {metrics.frequentlyRequestedProducts.length > 0 && (
            <div className="overflow-hidden rounded-xl border border-line bg-surface-card">
              <div className="border-b border-slate-100 px-4 py-2.5 text-xs font-semibold text-slate-700">
                Frequently Requested Products
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-4 py-2">Product</th>
                      <th className="px-4 py-2 text-right">Requests</th>
                      <th className="px-4 py-2 text-right">Quantity</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {metrics.frequentlyRequestedProducts.map((p) => (
                      <tr key={p.productId}>
                        <td className="px-4 py-2 font-medium text-slate-900">{p.productName}</td>
                        <td className="px-4 py-2 text-right font-mono text-slate-600">
                          {p.distinctRequestCount}
                        </td>
                        <td className="px-4 py-2 text-right font-mono text-slate-600">
                          {p.totalRequestedQuantity}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white py-5 text-center text-xs text-slate-400">
          No metrics available.
        </div>
      )}
    </section>
  );
}
