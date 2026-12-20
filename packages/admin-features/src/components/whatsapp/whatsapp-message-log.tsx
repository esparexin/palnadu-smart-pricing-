'use client';

import React, { useMemo, useState } from 'react';
import type { WhatsAppMessageListItem } from '@palnadu/contracts';

export interface WhatsAppMessageLogProps {
  messages: WhatsAppMessageListItem[];
}

const STATUS_BADGE_MAP: Readonly<
  Record<WhatsAppMessageListItem['status'], { label: string; tone: string }>
> = {
  read: { label: 'Read', tone: 'bg-sky-100 text-sky-800' },
  delivered: { label: 'Delivered', tone: 'bg-blue-100 text-blue-800' },
  sent: { label: 'Sent', tone: 'bg-slate-100 text-slate-800' },
  received: { label: 'Received', tone: 'bg-emerald-100 text-emerald-800' },
  failed: { label: 'Failed', tone: 'bg-red-100 text-red-800' },
  pending: { label: 'Pending', tone: 'bg-amber-100 text-amber-800' },
};

export function WhatsAppMessageLog({ messages }: WhatsAppMessageLogProps) {
  const [search, setSearch] = useState('');
  const [directionFilter, setDirectionFilter] = useState<'all' | 'inbound' | 'outbound'>('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return messages.filter((m) => {
      const matchesDir = directionFilter === 'all' || m.direction === directionFilter;
      const matchesSearch =
        !q ||
        m.fromNumber.includes(search) ||
        m.toNumber.includes(search) ||
        m.contentSummary.toLowerCase().includes(q) ||
        m.wamid.toLowerCase().includes(q);
      return matchesDir && matchesSearch;
    });
  }, [messages, search, directionFilter]);

  return (
    <div className="rounded-lg border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-200 p-4 sm:flex sm:items-center sm:justify-between">
        <div>
          <h3 className="font-semibold text-base text-slate-900">Message Audit Trail</h3>
          <p className="text-xs text-slate-500">
            Inbound customer requests and outbound quotation alerts.
          </p>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3 sm:mt-0">
          <input
            type="text"
            aria-label="Search WhatsApp messages"
            placeholder="Search number or text..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="touch-target rounded-md border border-slate-300 px-3 py-1.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none"
          />
          <select
            aria-label="Filter by message direction"
            value={directionFilter}
            onChange={(e) => setDirectionFilter(e.target.value as 'all' | 'inbound' | 'outbound')}
            className="touch-target rounded-md border border-slate-300 px-3 py-1.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none"
          >
            <option value="all">All Directions</option>
            <option value="inbound">Inbound</option>
            <option value="outbound">Outbound</option>
          </select>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-slate-600">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th scope="col" className="px-4 py-3">
                Direction
              </th>
              <th scope="col" className="px-4 py-3">
                From / To
              </th>
              <th scope="col" className="px-4 py-3">
                Summary
              </th>
              <th scope="col" className="px-4 py-3">
                Status
              </th>
              <th scope="col" className="px-4 py-3">
                Timestamp
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-8 text-center text-xs text-ink-muted">
                  No WhatsApp events match the selected criteria.
                </td>
              </tr>
            ) : (
              filtered.map((item) => {
                const badge = STATUS_BADGE_MAP[item.status];
                return (
                  <tr key={item.id} className="hover:bg-slate-50/50">
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded px-2 py-0.5 font-medium text-xs ${
                          item.direction === 'inbound'
                            ? 'bg-purple-100 text-purple-800'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {item.direction === 'inbound' ? 'Inbound' : 'Outbound'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-mono text-xs text-slate-900">
                        From: {item.fromNumber}
                      </div>
                      <div className="font-mono text-xs text-slate-500">To: {item.toNumber}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="max-w-md truncate text-xs text-slate-900">
                        {item.contentSummary}
                      </div>
                      {item.errorMessage && (
                        <div className="text-[11px] text-red-600">{item.errorMessage}</div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {badge && (
                        <span className={`rounded px-2 py-0.5 text-xs font-medium ${badge.tone}`}>
                          {badge.label}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                      {new Date(item.createdAt).toLocaleString()}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
