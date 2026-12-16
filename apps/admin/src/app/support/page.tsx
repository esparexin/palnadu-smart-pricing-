import React from 'react';
import { SmartQuotePageShell } from '@palnadu/ui/smartquote-shell';
import { SmartQuoteSupportPage } from '@palnadu/ui/smartquote-info-pages';

export default function AdminSupportPage() {
  return (
    <SmartQuotePageShell>
      <SmartQuoteSupportPage />
    </SmartQuotePageShell>
  );
}
