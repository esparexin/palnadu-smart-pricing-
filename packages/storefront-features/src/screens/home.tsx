'use client';

import React from 'react';
import type { StorefrontCatalogueRouteState } from '@palnadu/contracts';
import type { InitialCatalogue } from './catalogue-query';
import { useCatalogue } from './use-catalogue';
import { StorefrontHeader } from '../components/storefront/storefront-header';
import { StorefrontFooter } from '../components/storefront/storefront-footer';
import { StorefrontDiscoveryHome } from '../components/storefront/storefront-discovery-home';
import { StorefrontCatalogueListing } from '../components/storefront/storefront-catalogue-listing';

export default function StorefrontHomePage({
  initial,
  routeState,
  address,
}: {
  initial?: InitialCatalogue;
  routeState?: StorefrontCatalogueRouteState;
  address?: string;
}) {
  const catalogue = useCatalogue(initial, routeState);

  return (
    <div className="storefront flex min-h-screen flex-col bg-surface">
      <StorefrontHeader catalogue={catalogue.isListing} />

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-7xl flex-1 px-3 py-3 sm:px-6 sm:py-5 lg:px-8"
      >
        {catalogue.isListing ? (
          <StorefrontCatalogueListing catalogue={catalogue} />
        ) : (
          <StorefrontDiscoveryHome
            categories={catalogue.categories}
            brands={catalogue.availableBrands}
            initialProducts={catalogue.products}
            initialTotal={catalogue.total}
          />
        )}
      </main>

      <StorefrontFooter address={address} />
    </div>
  );
}
