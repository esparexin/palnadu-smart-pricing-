'use client';

import React from 'react';
import { CompanyTaxLogoFields } from './company-tax-logo-fields';

export interface CompanyIdentityFieldsProps {
  companyName: string;
  setCompanyName: (v: string) => void;
  tradingName: string;
  setTradingName: (v: string) => void;
  registeredAddress: string;
  setRegisteredAddress: (v: string) => void;
  contactPhone: string;
  setContactPhone: (v: string) => void;
  contactEmail: string;
  setContactEmail: (v: string) => void;
  websiteUrl: string;
  setWebsiteUrl: (v: string) => void;
  gstin: string;
  setGstin: (v: string) => void;
  logoUrl: string;
  setLogoUrl: (v: string) => void;
}

const INPUT_CLASS =
  'mt-1 block w-full rounded-lg border border-line bg-surface-card px-3 py-2 text-sm text-ink shadow-sm focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent-focus min-h-[44px]';

export function CompanyIdentityFields(props: CompanyIdentityFieldsProps) {
  return (
    <section className="rounded-xl border border-line bg-surface-card p-5 shadow-sm space-y-4">
      <h2 className="text-base font-bold text-ink">Organization Identity</h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="companyName" className="block text-xs font-semibold text-slate-700">
            Company Legal Name{' '}
            <span className="text-red-600" aria-hidden="true">
              *
            </span>
          </label>
          <input
            id="companyName"
            type="text"
            value={props.companyName}
            onChange={(e) => props.setCompanyName(e.target.value)}
            required
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label htmlFor="tradingName" className="block text-xs font-semibold text-slate-700">
            Trading / Brand Name
          </label>
          <input
            id="tradingName"
            type="text"
            value={props.tradingName}
            onChange={(e) => props.setTradingName(e.target.value)}
            className={INPUT_CLASS}
          />
        </div>
      </div>

      <div>
        <label htmlFor="registeredAddress" className="block text-xs font-semibold text-slate-700">
          Registered Business Address
        </label>
        <textarea
          id="registeredAddress"
          rows={2}
          value={props.registeredAddress}
          onChange={(e) => props.setRegisteredAddress(e.target.value)}
          className="mt-1 block w-full rounded-lg border border-line bg-surface-card px-3 py-2 text-sm text-ink shadow-sm focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent-focus"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="contactPhone" className="block text-xs font-semibold text-slate-700">
            Contact Phone
          </label>
          <input
            id="contactPhone"
            type="tel"
            value={props.contactPhone}
            onChange={(e) => props.setContactPhone(e.target.value)}
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label htmlFor="contactEmail" className="block text-xs font-semibold text-slate-700">
            Contact Email
          </label>
          <input
            id="contactEmail"
            type="email"
            value={props.contactEmail}
            onChange={(e) => props.setContactEmail(e.target.value)}
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label htmlFor="websiteUrl" className="block text-xs font-semibold text-slate-700">
            Website URL
          </label>
          <input
            id="websiteUrl"
            type="url"
            value={props.websiteUrl}
            onChange={(e) => props.setWebsiteUrl(e.target.value)}
            className={INPUT_CLASS}
          />
        </div>
      </div>

      <CompanyTaxLogoFields
        gstin={props.gstin}
        setGstin={props.setGstin}
        logoUrl={props.logoUrl}
        setLogoUrl={props.setLogoUrl}
      />
    </section>
  );
}
