'use client';

import React, { useState } from 'react';
import { useBasket } from '../../context/basket-context';

export function UnlistedItemForm() {
  const { addItem } = useBasket();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [model, setModel] = useState('');
  const [unit, setUnit] = useState('piece');
  const [specs, setSpecs] = useState('');
  const [quantity, setQuantity] = useState(1);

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

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) return;
    addItem(
      {
        itemType: 'unlisted',
        productId: `unlisted-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        productName: cleanName,
        productSlug: 'unlisted',
        model: model.trim() || null,
        unit: unit.trim() || 'piece',
        variantId: null,
        variantModel: model.trim() || null,
        requestedSpecs: specs.trim() || null,
        sku: null,
        imageUrl: null,
      },
      quantity,
    );
    setName('');
    setModel('');
    setSpecs('');
    setQuantity(1);
    setOpen(false);
  };

  return (
    <form
      onSubmit={handleAdd}
      className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-3 text-left"
    >
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-slate-900">Request Unlisted Product</h3>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="text-xs font-medium text-slate-500 hover:text-slate-800"
        >
          Cancel
        </button>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="unlisted-name" className="block text-xs font-semibold text-slate-700">
            Product Name / Requirement *
          </label>
          <input
            id="unlisted-name"
            type="text"
            required
            maxLength={200}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Hikvision 16CH NVR with 4TB Drive"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm min-h-[44px]"
          />
        </div>
        <div>
          <label htmlFor="unlisted-model" className="block text-xs font-semibold text-slate-700">
            Model / Part No. (Optional)
          </label>
          <input
            id="unlisted-model"
            type="text"
            maxLength={100}
            value={model}
            onChange={(e) => setModel(e.target.value)}
            placeholder="e.g. DS-7616NI-Q2"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm min-h-[44px]"
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="unlisted-qty" className="block text-xs font-semibold text-slate-700">
              Qty *
            </label>
            <input
              id="unlisted-qty"
              type="number"
              min={1}
              required
              value={quantity}
              onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm min-h-[44px]"
            />
          </div>
          <div>
            <label htmlFor="unlisted-unit" className="block text-xs font-semibold text-slate-700">
              Unit
            </label>
            <input
              id="unlisted-unit"
              type="text"
              maxLength={50}
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm min-h-[44px]"
            />
          </div>
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="unlisted-specs" className="block text-xs font-semibold text-slate-700">
            Specs / Notes (Optional)
          </label>
          <input
            id="unlisted-specs"
            type="text"
            maxLength={500}
            value={specs}
            onChange={(e) => setSpecs(e.target.value)}
            placeholder="Brand preference, capacity, or installation notes"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm min-h-[44px]"
          />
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
