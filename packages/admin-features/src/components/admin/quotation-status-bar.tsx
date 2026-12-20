'use client';

import React from 'react';
import {
  canTransitionQuotation,
  type AdminQuotationDetail,
  type QuotationStatus,
} from '@palnadu/contracts';
import { useAuth } from '../../context/auth-context';

export interface QuotationStatusBarProps {
  quotation: AdminQuotationDetail;
  actionLoading: boolean;
  onStatusChange: (status: QuotationStatus) => void;
  onRetryDelivery?: () => void;
}

const STATUS_ACTIONS: ReadonlyArray<{
  target: QuotationStatus;
  label: string;
  className: string;
}> = [
  {
    target: 'draft',
    label: 'Move to Draft',
    className: 'border border-line bg-surface text-ink hover:bg-slate-100',
  },
  {
    target: 'issued',
    label: 'Issue Quotation',
    className: 'bg-accent text-white hover:bg-accent-hover shadow-sm',
  },
  {
    target: 'delivered',
    label: 'Mark Delivered',
    className: 'bg-slate-900 text-white hover:bg-slate-800 shadow-sm',
  },
  {
    target: 'rejected',
    label: 'Reject Request',
    className: 'border border-red-200 bg-red-50 text-red-700 hover:bg-red-100',
  },
];

export function QuotationStatusBar({
  quotation,
  actionLoading,
  onStatusChange,
  onRetryDelivery,
}: QuotationStatusBarProps) {
  const { hasPermission } = useAuth();
  const canManage = hasPermission('quotations:manage') || hasPermission('admin:manage');
  const availableActions = canManage
    ? STATUS_ACTIONS.filter(
        (action) =>
          action.target !== quotation.status &&
          canTransitionQuotation(quotation.status, action.target),
      )
    : [];
  const getDeliveryBadge = (status: AdminQuotationDetail['deliveryStatus']) => {
    switch (status) {
      case 'delivered':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'sent':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'failed':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'pending':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Quotation Lifecycle State
          </div>
          <div className="mt-1 flex items-center gap-3">
            <span className="rounded-full bg-slate-900 px-3 py-1 text-xs font-bold uppercase tracking-wider text-white">
              {quotation.status}
            </span>
            <span className="text-xs text-slate-500">
              Logged: {new Date(quotation.createdAt).toLocaleString()}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canManage &&
            quotation.customerPhone &&
            onRetryDelivery &&
            quotation.deliveryStatus !== 'delivered' && (
              <button
                type="button"
                disabled={actionLoading}
                onClick={onRetryDelivery}
                className="touch-target rounded-lg border border-accent/30 bg-accent-soft px-3.5 py-2 text-xs font-semibold text-accent shadow-sm hover:bg-accent/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus disabled:opacity-50"
              >
                Retry WhatsApp Delivery
              </button>
            )}
          {availableActions.map((action) => (
            <button
              key={action.target}
              type="button"
              disabled={actionLoading}
              onClick={() => onStatusChange(action.target)}
              className={`touch-target rounded-lg px-3.5 py-2 text-xs font-semibold disabled:opacity-50 ${action.className}`}
            >
              {action.label}
            </button>
          ))}
        </div>
      </div>

      <div className="border-t border-slate-100 pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <span className="text-slate-500">WhatsApp Automation Delivery:</span>
          <span
            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider ${getDeliveryBadge(
              quotation.deliveryStatus,
            )}`}
          >
            {quotation.deliveryStatus}
          </span>
          {quotation.deliveryProviderId && (
            <span className="font-mono text-slate-500">ID: {quotation.deliveryProviderId}</span>
          )}
        </div>
        {quotation.deliveryError && (
          <div className="text-red-600 font-medium">Error: {quotation.deliveryError}</div>
        )}
      </div>
    </section>
  );
}
