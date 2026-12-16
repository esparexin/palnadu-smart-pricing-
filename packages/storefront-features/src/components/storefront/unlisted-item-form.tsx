'use client';

import React, { useMemo, useState } from 'react';
import { fieldInputClass, FormField } from '@palnadu/ui/form-field';
import { useFormValidation } from '@palnadu/ui/use-form-validation';
import { useBasket } from '../../context/basket-context';

type UnlistedValues = { name: string; quantity: string };
const FIELD_IDS = { name: 'unlisted-name', quantity: 'unlisted-qty' } as const;

export function UnlistedItemForm() {
  const { addItem } = useBasket();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [model, setModel] = useState('');
  const [unit, setUnit] = useState('piece');
  const [specs, setSpecs] = useState('');
  const [quantity, setQuantity] = useState('1');

  const validators = useMemo(
    () => ({
      name: (v: UnlistedValues) =>
        v.name.trim() ? null : 'Product name or requirement is required.',
      quantity: (v: UnlistedValues) => {
        const parsed = Number(v.quantity);
        return Number.isInteger(parsed) && parsed >= 1 ? null : 'Quantity must be at least 1.';
      },
    }),
    [],
  );

  const validation = useFormValidation<UnlistedValues, 'name' | 'quantity'>({
    validators,
    fieldIds: FIELD_IDS,
  });

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="touch-target inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
      >
        + Add Unlisted Product Request
      </button>
    );
  }

  const values: UnlistedValues = { name, quantity };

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
    setName('');
    setModel('');
    setSpecs('');
    setQuantity('1');
    validation.resetValidation();
    setOpen(false);
  };

  return (
    <form
      onSubmit={handleAdd}
      noValidate
      className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-3 text-left"
    >
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-slate-900">Request Unlisted Product</h3>
        <button
          type="button"
          onClick={() => {
            validation.resetValidation();
            setOpen(false);
          }}
          className="text-xs font-medium text-slate-500 hover:text-slate-800"
        >
          Cancel
        </button>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <FormField
            id="unlisted-name"
            label="Product Name / Requirement"
            required
            error={validation.getError('name')}
          >
            {(controlProps) => (
              <input
                {...controlProps}
                type="text"
                required
                maxLength={200}
                value={name}
                onChange={(e) => {
                  const next = e.target.value;
                  setName(next);
                  validation.onFieldChange('name', { ...values, name: next });
                }}
                onBlur={() => validation.onFieldBlur('name', values)}
                placeholder="e.g. Hikvision 16CH NVR with 4TB Drive"
                className={fieldInputClass(Boolean(validation.getError('name')), 'blue')}
              />
            )}
          </FormField>
        </div>
        <FormField id="unlisted-model" label="Model / Part No. (Optional)">
          {(controlProps) => (
            <input
              {...controlProps}
              type="text"
              maxLength={100}
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder="e.g. DS-7616NI-Q2"
              className={fieldInputClass(false, 'blue')}
            />
          )}
        </FormField>
        <div className="grid grid-cols-2 gap-2">
          <FormField id="unlisted-qty" label="Qty" required error={validation.getError('quantity')}>
            {(controlProps) => (
              <input
                {...controlProps}
                type="number"
                min={1}
                required
                value={quantity}
                onChange={(e) => {
                  const next = e.target.value;
                  setQuantity(next);
                  validation.onFieldChange('quantity', { ...values, quantity: next });
                }}
                onBlur={() => validation.onFieldBlur('quantity', values)}
                className={fieldInputClass(Boolean(validation.getError('quantity')), 'blue')}
              />
            )}
          </FormField>
          <FormField id="unlisted-unit" label="Unit">
            {(controlProps) => (
              <input
                {...controlProps}
                type="text"
                maxLength={50}
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className={fieldInputClass(false, 'blue')}
              />
            )}
          </FormField>
        </div>
        <div className="sm:col-span-2">
          <FormField id="unlisted-specs" label="Specs / Notes (Optional)">
            {(controlProps) => (
              <input
                {...controlProps}
                type="text"
                maxLength={500}
                value={specs}
                onChange={(e) => setSpecs(e.target.value)}
                placeholder="Brand preference, capacity, or installation notes"
                className={fieldInputClass(false, 'blue')}
              />
            )}
          </FormField>
        </div>
      </div>
      <div className="flex justify-end">
        <button
          type="submit"
          className="touch-target rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
        >
          Add to Quote Request
        </button>
      </div>
    </form>
  );
}
