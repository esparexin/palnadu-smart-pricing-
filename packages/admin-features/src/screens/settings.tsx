'use client';

import React, { useEffect, useState } from 'react';
import {
  buildShopStorefrontPath,
  type CompanyProfile,
  type UpdateCompanyProfile,
} from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
import { InlineAlert } from '@palnadu/ui/inline-alert';
import { LoadingState } from '@palnadu/ui/loading-state';
import { ErrorState } from '@palnadu/ui/error-state';
import { useNotification } from '@palnadu/ui/notification-context';
import { CompanyIdentityFields } from '../components/admin/company-identity-fields';
import { useAuth } from '../context/auth-context';
import { buildStorefrontHref } from '../lib/quote-links';

export default function AdminSettingsPage() {
  const { activeShop, refreshUser } = useAuth();
  const { notify } = useNotification();
  const [profile, setProfile] = useState<CompanyProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form State
  const [companyName, setCompanyName] = useState('');
  const [tradingName, setTradingName] = useState('');
  const [registeredAddress, setRegisteredAddress] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [gstin, setGstin] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [quotationTerms, setQuotationTerms] = useState('');
  const [bankDetails, setBankDetails] = useState('');
  const [autoIssueQuotations, setAutoIssueQuotations] = useState(false);
  const [responseTimeframe, setResponseTimeframe] = useState('');

  const fetchProfile = () => {
    setLoading(true);
    setError(null);

    apiClient.settings
      .getCompanyProfile()
      .then((data) => {
        setProfile(data);
        setCompanyName(data.companyName || '');
        setTradingName(data.tradingName || '');
        setRegisteredAddress(data.registeredAddress || '');
        setContactEmail(data.contactEmail || '');
        setContactPhone(data.contactPhone || '');
        setWebsiteUrl(data.websiteUrl || '');
        setGstin(data.gstin || '');
        setLogoUrl(data.logoUrl || '');
        setQuotationTerms(data.quotationTerms || '');
        setBankDetails(data.bankDetails || '');
        setAutoIssueQuotations(Boolean(data.autoIssueQuotations));
        setResponseTimeframe(data.responseTimeframe || '');
        setLoading(false);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Failed to load company profile');
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const payload: UpdateCompanyProfile = {
      companyName: companyName.trim(),
      tradingName: tradingName.trim() || null,
      registeredAddress: registeredAddress.trim() || null,
      contactEmail: contactEmail.trim() || null,
      contactPhone: contactPhone.trim() || null,
      websiteUrl: websiteUrl.trim() || null,
      gstin: gstin.trim() || null,
      logoUrl: logoUrl.trim() || null,
      quotationTerms: quotationTerms.trim() || null,
      bankDetails: bankDetails.trim() || null,
      autoIssueQuotations,
      responseTimeframe: responseTimeframe.trim() || null,
    };

    try {
      const updated = await apiClient.settings.updateCompanyProfile(payload);
      setProfile(updated);
      await refreshUser();
      notify({
        type: 'success',
        message: 'Company profile and storefront branding updated successfully.',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update company profile');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState variant="detail" label="Loading company settings..." />;
  if (error && !profile)
    return <ErrorState title="Settings Error" message={error} retry={fetchProfile} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Shop Profile, Branding &amp; Quotation Settings
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Configure your public storefront identity, tax identification, and defaults for
            generated quotation documents.
          </p>
        </div>
        {activeShop && (
          <a
            href={buildStorefrontHref(buildShopStorefrontPath(activeShop.slug))}
            className="touch-target shrink-0 rounded-lg border border-accent/30 bg-accent-soft px-4 py-2 text-xs font-semibold text-accent hover:bg-accent/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus"
          >
            Preview Storefront &rarr;
          </a>
        )}
      </div>

      {error && <InlineAlert tone="error" message={error} onDismiss={() => setError(null)} />}

      <form onSubmit={handleSubmit} className="space-y-6">
        <CompanyIdentityFields
          companyName={companyName}
          setCompanyName={setCompanyName}
          tradingName={tradingName}
          setTradingName={setTradingName}
          registeredAddress={registeredAddress}
          setRegisteredAddress={setRegisteredAddress}
          contactPhone={contactPhone}
          setContactPhone={setContactPhone}
          contactEmail={contactEmail}
          setContactEmail={setContactEmail}
          websiteUrl={websiteUrl}
          setWebsiteUrl={setWebsiteUrl}
          gstin={gstin}
          setGstin={setGstin}
          logoUrl={logoUrl}
          setLogoUrl={setLogoUrl}
        />

        {/* Quotation Defaults */}
        <section className="rounded-xl border border-line bg-surface-card p-5 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-ink">Quotation Document Defaults</h2>
          <div>
            <label htmlFor="quotationTerms" className="block text-xs font-semibold text-ink">
              Default Terms & Conditions
            </label>
            <textarea
              id="quotationTerms"
              rows={3}
              value={quotationTerms}
              onChange={(e) => setQuotationTerms(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-line bg-surface-card px-3 py-2 text-sm text-ink shadow-sm focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent-focus"
            />
          </div>

          <div>
            <label htmlFor="bankDetails" className="block text-xs font-semibold text-ink">
              Optional Remittance / Bank Note (shown on estimate document if provided)
            </label>
            <textarea
              id="bankDetails"
              rows={3}
              value={bankDetails}
              onChange={(e) => setBankDetails(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-line bg-surface-card px-3 py-2 text-sm text-ink shadow-sm focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent-focus"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 pt-2 border-t border-line">
            <label className="flex items-start gap-2.5 text-xs text-ink-muted pt-1">
              <input
                type="checkbox"
                checked={autoIssueQuotations}
                onChange={(e) => setAutoIssueQuotations(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-line accent-emerald-700"
              />
              <span>
                <strong className="block text-ink">Auto-issue priced items</strong>
                Immediately issue quotations for configured-price catalogue items; keep unlisted or
                unpriced items as Price Awaited.
              </span>
            </label>
            <div>
              <label
                htmlFor="responseTimeframe"
                className="block text-xs font-semibold text-slate-700"
              >
                Expected Response Timeframe (Pending Items)
              </label>
              <input
                id="responseTimeframe"
                type="text"
                maxLength={120}
                value={responseTimeframe}
                onChange={(e) => setResponseTimeframe(e.target.value)}
                placeholder="e.g. Within 2 business hours"
                className="touch-target mt-1 block w-full rounded-lg border border-line bg-surface-card px-3 py-2 text-sm text-ink shadow-sm focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent-focus"
              />
            </div>
          </div>
        </section>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="touch-target inline-flex items-center justify-center rounded-lg bg-accent px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-accent-hover disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-accent-focus"
          >
            {saving ? 'Saving Settings...' : 'Save Settings'}
          </button>
        </div>
      </form>
    </div>
  );
}
