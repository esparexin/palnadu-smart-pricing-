'use client';
import React from 'react';
import { useParams } from 'next/navigation';
import ProductDetailWorkflow from '../components/workflows/product-detail';
export default function Page() {
  const params = useParams();
  const id = String(params?.id ?? '');
  return <ProductDetailWorkflow productId={id} />;
}
