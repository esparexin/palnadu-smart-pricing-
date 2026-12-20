'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import type { CustomerEnquiryResponse, GuestProfileDto } from '@palnadu/contracts';
import { EmptyState } from '@palnadu/ui/empty-state';
import { MobileActionBar, useMobileKeyboardOpen } from '@palnadu/ui/mobile-action-bar';
import { DetailSkeleton } from '@palnadu/ui/skeleton';
import { useNavigationDrafts } from '../context/navigation';
import { useBasket } from '../context/basket-context';
import { useStorefront } from '../provider';
import { useShop } from '../context/shop-context';
import { StorefrontHeader } from '../components/storefront/storefront-header';
import { StorefrontFooter } from '../components/storefront/storefront-footer';
import { BasketItemRow } from '../components/storefront/basket-item-row';
import { BasketSubmissionForm } from '../components/storefront/basket-submission-form';
import { BasketSuccessView } from '../components/storefront/basket-success-view';
import { PricingDisclosure } from '../components/storefront/pricing-disclosure';
import { UnlistedItemForm } from '../components/storefront/unlisted-item-form';
import { toCustomerEnquiryItem } from '../context/basket-helpers';

export default function BasketPage() {
  const drafts = useNavigationDrafts();
  const storefront = useStorefront();
  const { href } = useShop();
  const { items, itemCount, isMounted, updateQuantity, removeItem, clearBasket } = useBasket();
  const [submittedResult, setSubmittedResult] = useState<CustomerEnquiryResponse | null>(null);
  const canShowSubmitBar = isMounted && items.length > 0 && !submittedResult;
  const keyboardOpen = useMobileKeyboardOpen(canShowSubmitBar);
  const [guestProfile, setGuestProfile] = useState<GuestProfileDto | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const submitLock = useRef(false);
  const idempotencyRef = useRef<{ fingerprint: string; key: string } | null>(null);

  useEffect(() => {
    if (isMounted && !items.length) delete drafts.basket;
  }, [drafts, isMounted, items.length]);

  useEffect(() => {
    let cancelled = false;
    storefront
      .listGuestQuotations()
      .then((res) => {
        if (!cancelled && res.profile) setGuestProfile(res.profile);
      })
      .catch(() => {
        // Guest prefill is optional; basket remains usable even when offline
      });
    return () => {
      cancelled = true;
    };
  }, [storefront]);

  const handleSubmitEnquiry = async (formData: {
    customerName: string;
    customerEmail?: string;
    customerPhone?: string;
    customerNotes?: string;
  }) => {
    if (submitLock.current || items.length === 0) return;
    submitLock.current = true;
    setIsSubmitting(true);
    setSubmitError(null);

    const payloadItems = items.map(toCustomerEnquiryItem);
    const fingerprint = JSON.stringify({ ...formData, items: payloadItems });
    const activeIdempotencyKey =
      idempotencyRef.current?.fingerprint === fingerprint
        ? idempotencyRef.current.key
        : `quote-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
    idempotencyRef.current = { fingerprint, key: activeIdempotencyKey };

    try {
      const result = await storefront.submitEnquiry({
        customerName: formData.customerName,
        customerEmail: formData.customerEmail || null,
        customerPhone: formData.customerPhone || null,
        customerNotes: formData.customerNotes || null,
        idempotencyKey: activeIdempotencyKey,
        items: payloadItems,
      });

      delete drafts.basket;
      delete drafts.product;
      setSubmittedResult(result);
      idempotencyRef.current = null;
      clearBasket();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Failed to send quote request');
    } finally {
      submitLock.current = false;
      setIsSubmitting(false);
    }
  };

  const hasBottomBar = canShowSubmitBar && !keyboardOpen;

  return (
    <div
      className={`storefront flex min-h-screen flex-col bg-surface ${hasBottomBar ? 'pb-[calc(4.75rem+env(safe-area-inset-bottom,0px))] md:pb-0' : ''}`}
    >
      <StorefrontHeader />

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-7xl flex-1 space-y-4 px-3 py-4 sm:px-6 sm:py-6 lg:px-8"
      >
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-ink-muted">
          <Link href={href('/')} className="hover:text-accent focus:outline-none focus:underline">
            Products
          </Link>
          <span aria-hidden="true">/</span>
          <span className="font-medium text-ink">Quote Cart</span>
        </nav>

        {submittedResult ? (
          <BasketSuccessView
            referenceNumber={submittedResult.referenceNumber}
            createdAt={submittedResult.createdAt}
            status={submittedResult.status}
            deliveryStatus={submittedResult.deliveryStatus}
            expectedResponseText={submittedResult.expectedResponseText}
            onNewEnquiry={() => {
              setSubmittedResult(null);
              idempotencyRef.current = null;
            }}
          />
        ) : !isMounted ? (
          <DetailSkeleton label="Loading quote cart..." />
        ) : items.length === 0 ? (
          <div className="mx-auto max-w-lg space-y-3">
            <h1 className="text-lg font-bold tracking-tight text-ink sm:text-xl">Quote Cart</h1>
            <EmptyState
              variant="blue"
              title="Your quote cart is empty"
              description="Add products from the catalogue or request an unlisted item."
              action={{ label: 'Browse Products', href: href('/') }}
            >
              <UnlistedItemForm />
            </EmptyState>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-7">
              <div className="flex items-center justify-between border-b border-line pb-2">
                <h1 className="text-lg font-bold tracking-tight text-ink sm:text-xl">
                  Quote Cart ({itemCount} {itemCount === 1 ? 'item' : 'items'})
                </h1>
                <button
                  type="button"
                  onClick={() => {
                    delete drafts.basket;
                    clearBasket();
                  }}
                  className="inline-flex min-h-[44px] items-center px-2 text-xs font-semibold text-red-600 hover:text-red-700"
                >
                  Clear all
                </button>
              </div>

              <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                {items.map((item) => (
                  <BasketItemRow
                    key={`${item.productId}-${item.variantId ?? 'base'}`}
                    item={item}
                    onUpdateQuantity={(qty) => updateQuantity(item.productId, item.variantId, qty)}
                    onRemove={() => removeItem(item.productId, item.variantId)}
                  />
                ))}
              </div>

              <UnlistedItemForm />
              <PricingDisclosure variant="basket" />
            </div>

            <div className="lg:col-span-5">
              <div className="sticky top-20">
                <BasketSubmissionForm
                  items={items}
                  initialProfile={guestProfile}
                  onSubmit={handleSubmitEnquiry}
                  isSubmitting={isSubmitting}
                  error={submitError}
                  showMobileSubmit={keyboardOpen}
                />
              </div>
            </div>
          </div>
        )}
      </main>

      <MobileActionBar ariaLabel="Submit quote request" visible={canShowSubmitBar} hideOnKeyboard>
        <div className="mx-auto max-w-lg">
          <button
            type="submit"
            form="quote-submission-form"
            aria-live="polite"
            disabled={isSubmitting || items.length === 0}
            className="inline-flex min-h-[44px] w-full items-center justify-center rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover disabled:bg-slate-400"
          >
            {isSubmitting ? 'Sending...' : `Request Quote (${itemCount})`}
          </button>
        </div>
      </MobileActionBar>

      <StorefrontFooter />
    </div>
  );
}
