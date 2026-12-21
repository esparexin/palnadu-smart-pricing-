'use client';

import React, { useState } from 'react';
import { PRICING_DISCLOSURES } from '@palnadu/contracts/pricing-disclosures';
import { SMARTQUOTE_BRAND } from '@palnadu/contracts/brand';
import type { PublicShopProfile } from '@palnadu/contracts';
import { MobileNavDrawer } from '@palnadu/ui/mobile-nav-drawer';
import { ShopContactSection } from './shop-contact-section';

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
          <summary className="cursor-pointer select-none font-semibold text-ink">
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
