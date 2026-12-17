import React from 'react';
import { PRICING_DISCLOSURES } from '@palnadu/contracts/pricing-disclosures';

export interface PricingDisclosureProps {
  variant?: 'primary' | 'compact' | 'basket';
  className?: string;
}

export function PricingDisclosure({ variant = 'primary', className = '' }: PricingDisclosureProps) {
  if (variant === 'compact') {
    return <p className={`text-xs text-slate-500 ${className}`}>Price shared by official quote.</p>;
  }

  const fullText = variant === 'basket' ? PRICING_DISCLOSURES.BASKET : PRICING_DISCLOSURES.PRIMARY;

  return (
    <details
      className={`rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600 ${className}`}
    >
      <summary className="cursor-pointer font-medium text-slate-700 select-none">
        Prices are shared via official quote and confirmed when issued.{' '}
        <span className="text-blue-700 underline">Details</span>
      </summary>
      <p className="mt-2 leading-relaxed text-slate-600">{fullText}</p>
    </details>
  );
}
