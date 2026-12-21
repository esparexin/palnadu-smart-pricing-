import React from 'react';
import { PRICING_DISCLOSURES } from '@palnadu/contracts/pricing-disclosures';

export interface PricingDisclosureProps {
  variant?: 'primary' | 'compact' | 'basket';
  className?: string;
}

export function PricingDisclosure({ variant = 'primary', className = '' }: PricingDisclosureProps) {
  if (variant === 'compact') {
    return <p className={`text-xs text-ink-muted ${className}`}>Price shared by official quote.</p>;
  }

  const fullText = variant === 'basket' ? PRICING_DISCLOSURES.BASKET : PRICING_DISCLOSURES.PRIMARY;

  return (
    <details className={`border-t border-line pt-2.5 text-xs text-ink-muted ${className}`}>
      <summary className="cursor-pointer font-medium text-ink select-none">
        Prices are shared via official quote and confirmed when issued.{' '}
        <span className="text-accent underline">Details</span>
      </summary>
      <p className="mt-1.5 leading-relaxed text-ink-muted">{fullText}</p>
    </details>
  );
}
