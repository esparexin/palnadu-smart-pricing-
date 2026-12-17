'use client';

import React, { useEffect, useState } from 'react';
import { formatCurrencyFromPaise, type QuotationMetricsResponse } from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';

const formatCurrency = (paise: number) =>
  formatCurrencyFromPaise(paise, { maximumFractionDigits: 0 });

export function QuotationCommercialSummary() {
  const [metrics, setMetrics] = useState<QuotationMetricsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    apiClient.quotations
      .getMetrics()
      .then((res) => {
        if (isMounted) {
          setMetrics(res);
          setLoading(false);
        }
      })
      .catch(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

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
        <div className="rounded-xl border border-slate-200 bg-white py-5 text-center text-xs text-slate-400">
          Loading quotation metrics...
        </div>
      ) : metrics ? (
        <div className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <span className="block text-xs font-medium text-slate-500">Requests</span>
              <div className="mt-1 font-bold text-2xl text-slate-900">
                {metrics.totalRequestsReceived}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <span className="block text-xs font-medium text-slate-500">Quotations</span>
              <div className="mt-1 font-bold text-2xl text-slate-900">
                {metrics.totalQuotationsGenerated}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <span className="block text-xs font-medium text-slate-500">Estimated Value</span>
              <div className="mt-1 font-bold text-2xl text-emerald-700">
                {formatCurrency(metrics.totalQuotationValuePaise)}
              </div>
            </div>
          </div>

          {metrics.frequentlyRequestedProducts.length > 0 && (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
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
