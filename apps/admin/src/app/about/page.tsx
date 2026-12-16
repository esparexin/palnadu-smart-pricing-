import React from 'react';
import { SmartQuotePageShell } from '@palnadu/ui/smartquote-shell';
import { SmartQuoteAboutPage } from '@palnadu/ui/smartquote-info-pages';

export default function AdminAboutPage() {
  return (
    <SmartQuotePageShell>
      <SmartQuoteAboutPage />
    </SmartQuotePageShell>
  );
}
