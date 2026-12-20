'use client';

import React from 'react';
import { HttpErrorPage } from '@palnadu/ui/http-error-page';
import { StorefrontHeader } from '../components/storefront/storefront-header';
import { StorefrontFooter } from '../components/storefront/storefront-footer';
import { useShop } from '../context/shop-context';

export default function NotFound({ message }: { message: string }) {
  const { href } = useShop();
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <StorefrontHeader />
      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto flex w-full max-w-7xl flex-1 items-center justify-center px-4 py-8 sm:px-6 lg:px-8"
      >
        <HttpErrorPage
          status={404}
          variant="storefront"
          message={message}
          homeHref={href('/')}
          homeLabel="Browse Catalogue"
          secondaryAction={{ label: 'View Categories', href: href('/categories') }}
          embedded
        />
      </main>
      <StorefrontFooter />
    </div>
  );
}
