import React from 'react';
import type { Metadata } from 'next';
import { SMARTQUOTE_BRAND } from '@palnadu/contracts/brand';
import { SmartQuotePageShell } from '@palnadu/ui/smartquote-shell';
import { SmartQuoteLanding } from '@palnadu/ui/smartquote-landing';

export const metadata: Metadata = {
  title: `${SMARTQUOTE_BRAND.tagline} | ${SMARTQUOTE_BRAND.fullTitle}`,
  description: SMARTQUOTE_BRAND.description,
};

export default function AdminRootHomePage() {
  return (
    <SmartQuotePageShell>
      <SmartQuoteLanding />
    </SmartQuotePageShell>
  );
}
