import React from 'react';
import { SmartQuotePageShell } from '@palnadu/ui/smartquote-shell';
import { SmartQuoteContactPage } from '@palnadu/ui/smartquote-info-pages';

export default function AdminContactPage() {
  return (
    <SmartQuotePageShell>
      <SmartQuoteContactPage />
    </SmartQuotePageShell>
  );
}
