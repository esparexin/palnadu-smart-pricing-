'use client';

import React, { useMemo, useState } from 'react';
import { useFormValidation } from '@palnadu/ui/use-form-validation';
import { useBasket } from '../../context/basket-context';
import { UnlistedItemFields, type UnlistedValues } from './unlisted-item-fields';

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

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="touch-target inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
      >
        + Add unlisted item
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
      className="space-y-3 rounded-xl border border-slate-200 bg-white p-3.5 text-left shadow-sm"
    >
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-slate-900">Add unlisted item</h3>
        <button
          type="button"
          onClick={() => {
            validation.resetValidation();
            setOpen(false);
          }}
          className="inline-flex min-h-[36px] items-center px-2 text-xs font-medium text-slate-500 hover:text-slate-800"
        >
          Cancel
        </button>
      </div>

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

      <div className="flex justify-end">
        <button
          type="submit"
          className="touch-target rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
        >
          Add item
        </button>
      </div>
    </form>
  );
}
