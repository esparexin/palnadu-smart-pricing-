'use client';

import React from 'react';

const INPUT_CLASS =
  'mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 min-h-[44px]';

export function CompanyTaxLogoFields({
  gstin,
  setGstin,
  logoUrl,
  setLogoUrl,
}: {
  gstin: string;
  setGstin: (v: string) => void;
  logoUrl: string;
  setLogoUrl: (v: string) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div>
        <label htmlFor="gstin" className="block text-xs font-semibold text-slate-700">
          GSTIN / Tax ID
        </label>
        <input
          id="gstin"
          type="text"
          value={gstin}
          onChange={(e) => setGstin(e.target.value)}
          placeholder="e.g. 37AAAAA0000A1Z5"
          className={INPUT_CLASS}
        />
      </div>

      <div>
        <label htmlFor="logoUrl" className="block text-xs font-semibold text-slate-700">
          Logo URL (Optional)
        </label>
        <input
          id="logoUrl"
          type="url"
          value={logoUrl}
          onChange={(e) => setLogoUrl(e.target.value)}
          placeholder="https://example.com/logo.png"
          className={INPUT_CLASS}
        />
        {/^(\/[^/]|https?:\/\/)/i.test(logoUrl.trim()) && (
          <div className="mt-2 flex items-center gap-2">
            <img
              src={logoUrl.trim()}
              alt="Shop logo preview"
              width={36}
              height={36}
              className="h-9 w-9 rounded border border-slate-200 bg-white object-contain"
            />
            <span className="text-xs text-slate-500">Live storefront logo preview</span>
          </div>
        )}
      </div>
    </div>
  );
}
