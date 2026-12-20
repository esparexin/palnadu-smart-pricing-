'use client';

import React from 'react';
import Link from 'next/link';
import { MobileActionBar } from '@palnadu/ui/mobile-action-bar';
import { submitLabel } from '../../lib/product-create-helpers';

export function CreateActionsBar({
  onClose,
  onCreated,
  onSaveAndAddSimilar,
  createdProductId,
  isSubmitting,
  uploadProgress,
  keyboardOpen = false,
  mobileBar = false,
}: {
  onClose?: () => void;
  onCreated?: (id: string) => void;
  onSaveAndAddSimilar: () => void;
  createdProductId: string | null;
  isSubmitting: boolean;
  uploadProgress: string | null;
  keyboardOpen?: boolean;
  mobileBar?: boolean;
}) {
  const containerClass = mobileBar
    ? 'flex gap-2'
    : onClose
      ? 'sticky bottom-0 z-10 -mx-4 -mb-4 flex flex-col-reverse gap-2 border-t border-slate-200 bg-slate-50/95 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur sm:flex-row sm:justify-end sm:-mx-5 sm:px-5'
      : keyboardOpen
        ? 'flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end'
        : 'hidden md:flex flex-row justify-end gap-2 pt-2';

  return (
    <div className={containerClass}>
      {createdProductId ? (
        <Link
          href={`/admin/products/${createdProductId}`}
          onClick={(e) => {
            if (onCreated) {
              e.preventDefault();
              onCreated(createdProductId);
            }
          }}
          className={`min-h-11 inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-center text-sm font-medium text-slate-700 hover:bg-slate-50 ${mobileBar ? 'flex-1' : 'px-5'}`}
        >
          Open Product &rarr;
        </Link>
      ) : !mobileBar ? (
        onClose ? (
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
        ) : (
          <Link
            href="/admin/products"
            className="min-h-11 rounded-lg border border-slate-300 bg-white px-4 py-2 text-center text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </Link>
        )
      ) : null}
      {!createdProductId && (
        <button
          type="button"
          disabled={isSubmitting}
          onClick={onSaveAndAddSimilar}
          className="min-h-11 rounded-lg border border-emerald-600 bg-white px-4 py-2 text-sm font-semibold text-emerald-700 hover:bg-emerald-50 disabled:opacity-50"
        >
          Save &amp; Add Similar
        </button>
      )}
      <button
        type="submit"
        form={mobileBar ? 'product-create-form' : undefined}
        disabled={isSubmitting}
        className={`min-h-11 rounded-lg bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 ${mobileBar ? 'flex-1 shadow-sm' : ''}`}
      >
        {submitLabel(isSubmitting, uploadProgress, createdProductId)}
      </button>
    </div>
  );
}

export function ProductCreateMobileBar(props: {
  visible: boolean;
  onCreated?: (id: string) => void;
  onSaveAndAddSimilar: () => void;
  createdProductId: string | null;
  isSubmitting: boolean;
  uploadProgress: string | null;
}) {
  return (
    <MobileActionBar ariaLabel="Create product actions" visible={props.visible} hideOnKeyboard>
      <CreateActionsBar
        onCreated={props.onCreated}
        onSaveAndAddSimilar={props.onSaveAndAddSimilar}
        createdProductId={props.createdProductId}
        isSubmitting={props.isSubmitting}
        uploadProgress={props.uploadProgress}
        mobileBar
      />
    </MobileActionBar>
  );
}
