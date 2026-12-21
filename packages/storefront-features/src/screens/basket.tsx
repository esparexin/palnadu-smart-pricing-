'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import type { CustomerAddress, CustomerEnquiryResponse, GuestProfileDto } from '@palnadu/contracts';
import { DetailSkeleton } from '@palnadu/ui/skeleton';
import { useNavigationDrafts } from '../context/navigation';
import { useBasket } from '../context/basket-context';
import { useStorefront } from '../provider';
import { useShop } from '../context/shop-context';
import { StorefrontHeader } from '../components/storefront/storefront-header';
import { StorefrontFooter } from '../components/storefront/storefront-footer';
import { BasketReviewStep } from '../components/storefront/basket-review-step';
import { BasketSubmissionForm } from '../components/storefront/basket-submission-form';
import { BasketSuccessView } from '../components/storefront/basket-success-view';
import { UnlistedItemForm } from '../components/storefront/unlisted-item-form';
import { toCustomerEnquiryItem } from '../context/basket-helpers';

const DETAILS_HASH = '#details';

export default function BasketPage() {
  const drafts = useNavigationDrafts();
  const storefront = useStorefront();
  const { href } = useShop();
  const { items, itemCount, isMounted, updateQuantity, removeItem, clearBasket } = useBasket();
  const [step, setStep] = useState<1 | 2>(1);
  const [submittedResult, setSubmittedResult] = useState<CustomerEnquiryResponse | null>(null);
  const [guestProfile, setGuestProfile] = useState<GuestProfileDto | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const submitLock = useRef(false);
  const idempotencyRef = useRef<{ fingerprint: string; key: string } | null>(null);

  useEffect(() => {
    const syncStepWithHash = () => {
      const wantsDetails = window.location.hash === DETAILS_HASH;
      setStep(wantsDetails && items.length > 0 && !submittedResult ? 2 : 1);
    };
    syncStepWithHash();
    window.addEventListener('hashchange', syncStepWithHash);
    window.addEventListener('popstate', syncStepWithHash);
    return () => {
      window.removeEventListener('hashchange', syncStepWithHash);
      window.removeEventListener('popstate', syncStepWithHash);
    };
  }, [items.length, submittedResult]);

  useEffect(() => {
    if (isMounted && !items.length) {
      delete drafts.basket;
      if (typeof window !== 'undefined' && window.location.hash === DETAILS_HASH) {
        window.history.replaceState(
          window.history.state,
          '',
          `${window.location.pathname}${window.location.search}`,
        );
      }
      setStep(1);
    }
  }, [drafts, isMounted, items.length]);

  useEffect(() => {
    let cancelled = false;
    storefront
      .listGuestQuotations()
      .then((res) => {
        if (!cancelled && res.profile) setGuestProfile(res.profile);
      })
      .catch(() => {
        // Guest prefill is optional; basket remains usable offline
      });
    return () => {
      cancelled = true;
    };
  }, [storefront]);

  const goToDetailsStep = useCallback(() => {
    if (typeof window !== 'undefined' && window.location.hash !== DETAILS_HASH) {
      window.history.pushState(window.history.state, '', DETAILS_HASH);
    }
    setStep(2);
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const goBackToReview = useCallback(() => {
    if (typeof window !== 'undefined' && window.location.hash === DETAILS_HASH) {
      window.history.back();
    } else {
      setStep(1);
    }
  }, []);

  const handleSubmitEnquiry = async (formData: {
    customerName: string;
    customerEmail?: string;
    customerPhone?: string;
    customerAddress?: CustomerAddress | null;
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
        customerAddress: formData.customerAddress ?? null,
        customerNotes: formData.customerNotes || null,
        idempotencyKey: activeIdempotencyKey,
        items: payloadItems,
      });

      delete drafts.basket;
      delete drafts.product;
      setSubmittedResult(result);
      idempotencyRef.current = null;
      if (typeof window !== 'undefined' && window.location.hash === DETAILS_HASH) {
        window.history.replaceState(
          window.history.state,
          '',
          `${window.location.pathname}${window.location.search}`,
        );
      }
      clearBasket();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Failed to send quote request');
    } finally {
      submitLock.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <div className="storefront flex min-h-screen flex-col bg-surface">
      <StorefrontHeader />

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-3 px-3 py-3 sm:px-6 sm:py-5"
      >
        <nav
          aria-label="Breadcrumb"
          className="hidden items-center gap-1.5 text-xs text-ink-muted md:flex"
        >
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
              setStep(1);
              idempotencyRef.current = null;
            }}
          />
        ) : !isMounted ? (
          <DetailSkeleton label="Loading quote cart..." />
        ) : items.length === 0 ? (
          <section className="mx-auto my-auto flex w-full max-w-sm flex-col items-center py-6 text-center">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.5}
              className="mb-3 h-11 w-11 text-ink-muted"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 100 4 2 2 0 000-4z"
              />
            </svg>
            <h1 className="text-base font-bold tracking-tight text-ink sm:text-lg">
              Your quote cart is empty
            </h1>
            <p className="mt-1 text-xs text-ink-muted sm:text-sm">
              Add products from the catalogue or request an unlisted item.
            </p>
            <div className="mt-5 flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row">
              <Link
                href={href('/')}
                className="sq-press touch-target inline-flex min-h-[44px] w-full items-center justify-center rounded-lg bg-accent px-5 text-sm font-semibold text-white hover:bg-accent-hover sm:w-auto"
              >
                Browse Products
              </Link>
              <UnlistedItemForm variant="button" className="w-full sm:w-auto" />
            </div>
          </section>
        ) : step === 2 ? (
          <BasketSubmissionForm
            items={items}
            initialProfile={guestProfile}
            onBack={goBackToReview}
            onSubmit={handleSubmitEnquiry}
            isSubmitting={isSubmitting}
            error={submitError}
          />
        ) : (
          <BasketReviewStep
            items={items}
            itemCount={itemCount}
            onUpdateQuantity={updateQuantity}
            onRemoveItem={removeItem}
            onClearBasket={() => {
              delete drafts.basket;
              clearBasket();
            }}
            onContinue={goToDetailsStep}
          />
        )}
      </main>

      <StorefrontFooter />
    </div>
  );
}
