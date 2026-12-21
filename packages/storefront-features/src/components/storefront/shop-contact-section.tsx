import React from 'react';
import type { PublicShopProfile } from '@palnadu/contracts';

export function ShopContactSection({ shop }: { shop: PublicShopProfile | null }) {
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
