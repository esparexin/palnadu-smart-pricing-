'use client';

import React from 'react';

export interface MasterInfoSectionProps {
  name: string;
  onNameChange: (val: string) => void;
  slug?: string;
  onSlugChange?: (val: string) => void;
  description: string;
  onDescriptionChange: (val: string) => void;
  children?: React.ReactNode;
  disabled?: boolean;
}

export function MasterInfoSection({
  name,
  onNameChange,
  slug = '',
  onSlugChange,
  description,
  onDescriptionChange,
  children,
  disabled = false,
}: MasterInfoSectionProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
      <h2 className="font-semibold text-base text-slate-900 border-b border-slate-100 pb-2">
        Master Information
      </h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className={onSlugChange ? '' : 'sm:col-span-2'}>
          <label htmlFor="p-name" className="block font-medium text-slate-700 text-xs">
            Product Name *
          </label>
          <input
            id="p-name"
            type="text"
            required
            disabled={disabled}
            value={name}
            onChange={(e) => onNameChange(e.target.value)}
            placeholder="e.g. 4MP Fixed Dome Camera"
            className="touch-target mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none disabled:opacity-50"
          />
        </div>
        {onSlugChange && (
          <div>
            <label htmlFor="p-slug" className="block font-medium text-slate-700 text-xs">
              Slug (URL Identifier) *
            </label>
            <input
              id="p-slug"
              type="text"
              required
              disabled={disabled}
              value={slug}
              onChange={(e) => onSlugChange(e.target.value)}
              placeholder="e.g. 4mp-fixed-dome-camera"
              className="touch-target mt-1 w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm focus:border-emerald-500 focus:outline-none disabled:opacity-50"
            />
          </div>
        )}
      </div>
      {children}
      <div>
        <label htmlFor="p-desc" className="block font-medium text-slate-700 text-xs">
          Product Description
        </label>
        <textarea
          id="p-desc"
          rows={3}
          disabled={disabled}
          value={description}
          onChange={(e) => onDescriptionChange(e.target.value)}
          placeholder="Detailed technical overview and product features..."
          className="mt-1 w-full rounded-md border border-slate-300 p-2.5 text-sm focus:border-emerald-500 focus:outline-none disabled:opacity-50"
        />
      </div>
    </div>
  );
}
