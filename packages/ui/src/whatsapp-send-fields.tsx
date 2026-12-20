'use client';

import React from 'react';

export function WhatsAppSendFields({
  to,
  type,
  text,
  templateName,
  isSubmitting,
  isOptedOut,
  error,
  onToChange,
  onTypeChange,
  onTextChange,
  onTemplateNameChange,
}: {
  to: string;
  type: 'text' | 'template';
  text: string;
  templateName: string;
  isSubmitting: boolean;
  isOptedOut: boolean;
  error: string | null;
  onToChange: (value: string) => void;
  onTypeChange: (value: 'text' | 'template') => void;
  onTextChange: (value: string) => void;
  onTemplateNameChange: (value: string) => void;
}) {
  return (
    <fieldset disabled={isSubmitting} className="min-w-0 space-y-4">
      <div>
        <label htmlFor="whatsappTo" className="block font-medium text-xs text-slate-700">
          Recipient Phone Number (with Country Code)
        </label>
        <input
          type="text"
          id="whatsappTo"
          value={to}
          onChange={(e) => onToChange(e.target.value)}
          placeholder="e.g. +919876543210"
          disabled={isSubmitting}
          required
          className="touch-target mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
        />
        {isOptedOut && (
          <p className="mt-1 text-xs font-semibold text-red-600">
            Warning: This phone number has opted out of WhatsApp messages.
          </p>
        )}
      </div>

      <div>
        <label htmlFor="messageType" className="block font-medium text-xs text-slate-700">
          Message Format
        </label>
        <select
          id="messageType"
          value={type}
          onChange={(e) => onTypeChange(e.target.value as 'text' | 'template')}
          disabled={isSubmitting}
          className="touch-target mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
        >
          <option value="text">Session Text (Active 24-hr Window)</option>
          <option value="template">Meta Approved Template (Out-of-Window)</option>
        </select>
      </div>

      {type === 'template' ? (
        <div>
          <label htmlFor="templateName" className="block font-medium text-xs text-slate-700">
            Template Name
          </label>
          <input
            type="text"
            id="templateName"
            value={templateName}
            onChange={(e) => onTemplateNameChange(e.target.value)}
            placeholder="quotation_ready"
            disabled={isSubmitting}
            className="touch-target mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
          />
        </div>
      ) : (
        <div>
          <label htmlFor="messageText" className="block font-medium text-xs text-slate-700">
            Message Content
          </label>
          <textarea
            id="messageText"
            rows={3}
            value={text}
            onChange={(e) => onTextChange(e.target.value)}
            placeholder="Type customer message..."
            disabled={isSubmitting}
            className="touch-target mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
          />
        </div>
      )}

      {error && (
        <p role="alert" className="rounded-md bg-red-50 p-2 text-xs font-medium text-red-600">
          {error}
        </p>
      )}
    </fieldset>
  );
}
