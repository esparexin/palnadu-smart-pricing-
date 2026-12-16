'use client';

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import ProductCreateWorkflow from '../components/workflows/product-create';

function NewProductInner() {
  const params = useSearchParams();
  return <ProductCreateWorkflow duplicateFromId={params.get('duplicateFrom')} />;
}

export default function Page() {
  return (
    <Suspense>
      <NewProductInner />
    </Suspense>
  );
}
