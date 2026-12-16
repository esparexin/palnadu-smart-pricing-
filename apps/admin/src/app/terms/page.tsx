import React from 'react';
import { SmartQuotePageShell } from '@palnadu/ui/smartquote-shell';
import { SmartQuoteTermsPage } from '@palnadu/ui/smartquote-info-pages';

export default function AdminTermsPage() {
  return (
    <SmartQuotePageShell>
      <SmartQuoteTermsPage />
    </SmartQuotePageShell>
  );
}
