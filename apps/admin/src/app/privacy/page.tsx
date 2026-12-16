import React from 'react';
import { SmartQuotePageShell } from '@palnadu/ui/smartquote-shell';
import { SmartQuotePrivacyPage } from '@palnadu/ui/smartquote-info-pages';

export default function AdminPrivacyPage() {
  return (
    <SmartQuotePageShell>
      <SmartQuotePrivacyPage />
    </SmartQuotePageShell>
  );
}
