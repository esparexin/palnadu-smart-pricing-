'use client';
import React from 'react';
import { useParams } from 'next/navigation';
import QuotationDetailWorkflow from '../components/workflows/quotation-detail';
export default function Page() {
  const params = useParams();
  const id = String(params?.id ?? '');
  return <QuotationDetailWorkflow id={id} />;
}
