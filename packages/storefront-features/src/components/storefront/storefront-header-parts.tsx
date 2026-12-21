'use client';

import React, { useState } from 'react';
import { PRICING_DISCLOSURES } from '@palnadu/contracts/pricing-disclosures';
import { SMARTQUOTE_BRAND } from '@palnadu/contracts/brand';
import type { PublicShopProfile } from '@palnadu/contracts';
import { MobileNavDrawer } from '@palnadu/ui/mobile-nav-drawer';

export function ShopMark({
  logoUrl,
  displayName,
}: {
  logoUrl?: string | null;
  displayName: string;
}) {
  if (logoUrl) {
    return (
      <img
        src={logoUrl}
        alt={`${displayName} logo`}
        width={32}
        height={32}
        className="h-8 w-8 shrink-0 rounded-lg border border-line bg-surface-card object-contain"
      />
    );
  }
  return (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent text-sm font-bold text-white">
      {displayName.charAt(0).toUpperCase()}
    </span>
  );
}

function ShopContactSection({ shop }: { shop: PublicShopProfile | null }) {
  if (!shop) return null;
  const { registeredAddress, contactPhone, contactEmail, websiteUrl } = shop;
  if (!registeredAddress && !contactPhone && !contactEmail && !websiteUrl) return null;
  const telHref = contactPhone ? `tel:${contactPhone.replace(/[^+\d]/g, '')}` : null;

  return (
    <div className="space-y-2 border-b border-line pb-3">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
        Contact &amp; Address
      </h3>
      {registeredAddress && (
        <address className="text-xs not-italic leading-relaxed text-ink">
          {registeredAddress}
        </address>
      )}
      <div className="flex flex-col gap-1">
        {telHref && contactPhone && (
          <a
            href={telHref}
            className="inline-flex min-h-[44px] items-center justify-between rounded-md px-2 text-sm font-medium text-accent hover:bg-surface"
          >
            <span>Call {contactPhone}</span>
            <span aria-hidden="true">&rarr;</span>
          </a>
        )}
        {contactEmail && (
          <a
            href={`mailto:${contactEmail}`}
            className="inline-flex min-h-[44px] items-center justify-between rounded-md px-2 text-sm font-medium text-accent hover:bg-surface"
          >
            <span className="truncate">{contactEmail}</span>
            <span aria-hidden="true">&rarr;</span>
          </a>
        )}
        {websiteUrl && (
          <a
            href={websiteUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center justify-between rounded-md px-2 text-sm font-medium text-ink hover:bg-surface hover:text-accent"
          >
            <span className="truncate">Visit Website</span>
            <span aria-hidden="true">&rarr;</span>
          </a>
        )}
      </div>
    </div>
  );
}

/**
 * Secondary storefront drawer holding configured shop details, contact actions,
 * Share Storefront, and official quotation disclosures without duplicating bottom-nav routes.
 */
export function StorefrontSecondaryDrawer({
  open,
  shop,
  displayName,
  onClose,
}: {
  open: boolean;
  shop: PublicShopProfile | null;
  displayName: string;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    const shareUrl = window.location.href;
    try {
      if (typeof navigator.share === 'function') {
        await navigator.share({ title: displayName, url: shareUrl });
        return;
      }
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      // User cancelled native share sheet or clipboard unavailable
    }
  };

  const hasSubtitle = Boolean(shop?.name && shop.name !== displayName);

  return (
    <MobileNavDrawer open={open} title="Shop Details" onClose={onClose}>
      <div className="space-y-4 text-sm">
        <div className="flex items-start gap-3 border-b border-line pb-3">
          <ShopMark logoUrl={shop?.logoUrl} displayName={displayName} />
          <div className="min-w-0">
            <p className="font-semibold text-ink">{displayName}</p>
            {hasSubtitle && <p className="text-xs text-ink-muted">{shop?.name}</p>}
            {shop?.responseTimeframe && (
              <p className="mt-1 text-xs font-medium text-accent">
                Quote reply: {shop.responseTimeframe}
              </p>
            )}
          </div>
        </div>

        <ShopContactSection shop={shop} />

        <button
          type="button"
          onClick={() => void handleShare()}
          aria-live="polite"
          className="sq-press touch-target w-full rounded-lg border border-line bg-surface px-4 py-2 text-sm font-semibold text-ink hover:border-accent hover:text-accent"
        >
          {copied ? 'Link Copied' : 'Share Storefront'}
        </button>

        <details className="border-t border-line pt-3 text-xs text-ink-muted">
          <summary className="cursor-pointer font-semibold text-ink select-none">
            Pricing, Privacy &amp; Terms
          </summary>
          <p className="mt-2 leading-relaxed">{PRICING_DISCLOSURES.PRIMARY}</p>
          <p className="mt-2 leading-relaxed">
            Contact details saved in your quote basket or guest profile are shared only with{' '}
            {displayName} to issue official quotations (Policy v
            {SMARTQUOTE_BRAND.legalVersions.PRIVACY} / Terms v{SMARTQUOTE_BRAND.legalVersions.TERMS}
            ).
          </p>
        </details>
      </div>
    </MobileNavDrawer>
  );
}
