'use client';

import React, { useState } from 'react';

export function WhatsAppConfigBanner({
  enabled,
  webhookUrl,
}: {
  enabled: boolean;
  webhookUrl: string;
}) {
  const [copiedUrl, setCopiedUrl] = useState(false);

  const handleCopyWebhook = () => {
    navigator.clipboard.writeText(webhookUrl);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  return (
    <>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-semibold text-base text-slate-900">WhatsApp Cloud API Assets</h2>
          <p className="text-xs text-slate-500">
            Dedicated client credentials and Meta Webhook verification parameters.
          </p>
        </div>
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-medium text-xs ${
            enabled ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
          }`}
        >
          {enabled ? 'Integration Active' : 'Integration Disabled'}
        </span>
      </div>

      <div className="mt-4 rounded-md border border-slate-100 bg-slate-50 p-3 text-xs">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="font-semibold text-slate-700">Webhook Callback URL:</span>{' '}
            <code className="rounded bg-slate-200 px-1.5 py-0.5 text-slate-800">{webhookUrl}</code>
          </div>
          <button
            type="button"
            onClick={handleCopyWebhook}
            className="touch-target inline-flex items-center justify-center rounded border border-slate-300 bg-white px-2.5 py-1 font-medium text-xs text-slate-700 hover:bg-slate-50"
          >
            {copiedUrl ? 'Copied!' : 'Copy URL'}
          </button>
        </div>
      </div>
    </>
  );
}
