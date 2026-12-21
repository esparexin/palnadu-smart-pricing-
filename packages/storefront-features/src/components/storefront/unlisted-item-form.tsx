'use client';

import React, { useMemo, useState } from 'react';
import { useFormValidation } from '@palnadu/ui/use-form-validation';
import { DialogFooterActions, WorkflowDialog } from '@palnadu/ui/workflow-dialog';
import { useBasket } from '../../context/basket-context';
import { UnlistedItemFields, type UnlistedValues } from './unlisted-item-fields';

const FIELD_IDS = { name: 'unlisted-name', quantity: 'unlisted-qty' } as const;

export function UnlistedItemForm({
  variant = 'row',
  className = '',
  defaultName = '',
}: {
  variant?: 'row' | 'button';
  className?: string;
  defaultName?: string;
} = {}) {
  const { addItem } = useBasket();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [model, setModel] = useState('');
  const [unit, setUnit] = useState('piece');
  const [specs, setSpecs] = useState('');
  const [quantity, setQuantity] = useState('1');

  const validators = useMemo(
    () => ({
      name: (v: UnlistedValues) => (v.name.trim() ? null : 'Enter a product name.'),
      quantity: (v: UnlistedValues) => {
        const parsed = Number(v.quantity);
        return Number.isInteger(parsed) && parsed >= 1 ? null : 'Enter at least 1.';
      },
    }),
    [],
  );

  const validation = useFormValidation<UnlistedValues, 'name' | 'quantity'>({
    validators,
    fieldIds: FIELD_IDS,
  });

  const resetForm = () => {
    setName('');
    setModel('');
    setUnit('piece');
    setSpecs('');
    setQuantity('1');
    validation.resetValidation();
    setOpen(false);
  };

  const values: UnlistedValues = { name, quantity };
  const dirty = Boolean(name.trim() || model.trim() || specs.trim() || quantity !== '1');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validation.validateForm(values)) return;

    addItem(
      {
        itemType: 'unlisted',
        productId: `unlisted-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        productName: name.trim(),
        productSlug: 'unlisted',
        model: model.trim() || null,
        unit: unit.trim() || 'piece',
        variantId: null,
        variantModel: model.trim() || null,
        requestedSpecs: specs.trim() || null,
        sku: null,
        imageUrl: null,
      },
      Math.max(1, Number(quantity) || 1),
    );
    resetForm();
  };

  return (
    <>
      {variant === 'button' ? (
        <button
          type="button"
          onClick={() => {
            if (defaultName) setName(defaultName);
            setOpen(true);
          }}
          className={`sq-press touch-target inline-flex min-h-[44px] items-center justify-center rounded-lg border border-line-strong bg-surface-card px-4 text-sm font-semibold text-ink hover:border-accent hover:text-accent ${className}`}
        >
          Request a Product
        </button>
      ) : (
        <div
          className={`flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 ${className}`}
        >
          <p className="text-xs font-medium text-ink-muted sm:text-sm">
            Can&apos;t find the product you need?
          </p>
          <button
            type="button"
            onClick={() => {
              if (defaultName) setName(defaultName);
              setOpen(true);
            }}
            className="sq-press touch-target rounded-lg border border-line-strong bg-surface-card px-3.5 py-2 text-xs font-semibold text-ink hover:border-accent hover:text-accent sm:text-sm"
          >
            Request a product
          </button>
        </div>
      )}

      {open && (
        <WorkflowDialog
          title="Request a product"
          size="sm"
          mobileSheet
          dirty={dirty}
          onClose={resetForm}
          footer={
            <DialogFooterActions
              formId="unlisted-item-form"
              submitLabel="Add to Cart"
              onCancel={resetForm}
            />
          }
        >
          <form id="unlisted-item-form" onSubmit={handleAdd} noValidate className="text-left">
            <UnlistedItemFields
              values={values}
              model={model}
              unit={unit}
              specs={specs}
              getError={validation.getError}
              onFieldChange={validation.onFieldChange}
              onFieldBlur={validation.onFieldBlur}
              onNameChange={setName}
              onModelChange={setModel}
              onQuantityChange={setQuantity}
              onUnitChange={setUnit}
              onSpecsChange={setSpecs}
            />
          </form>
        </WorkflowDialog>
      )}
    </>
  );
}
