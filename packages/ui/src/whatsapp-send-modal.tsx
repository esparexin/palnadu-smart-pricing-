'use client';

import React, { useId, useRef, useState } from 'react';
import type { SendWhatsAppMessageRequest, WhatsAppOptOutListItem } from '@palnadu/contracts';
import { WhatsAppSendFields } from './whatsapp-send-fields';
import { WorkflowDialog } from './workflow-dialog';

export interface WhatsAppSendModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (request: SendWhatsAppMessageRequest) => Promise<void>;
  optOuts: WhatsAppOptOutListItem[];
}

function WhatsAppSendModalContent({ isOpen, onClose, onSubmit, optOuts }: WhatsAppSendModalProps) {
  const [to, setTo] = useState('');
  const [type, setType] = useState<'text' | 'template'>('text');
  const [text, setText] = useState('');
  const [templateName, setTemplateName] = useState('quotation_ready');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submitLock = useRef(false);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const formId = useId();

  if (!isOpen) return null;

  const isOptedOut = optOuts.some((o) => o.phoneNumber.trim() === to.trim().replace(/\s+/g, ''));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitLock.current) return;
    setError(null);

    const cleanTo = to.trim().replace(/\s+/g, '');
    if (!cleanTo || cleanTo.length < 8) {
      setError('Please provide a valid E.164 phone number (e.g. +919876543210).');
      return;
    }
    if (isOptedOut) {
      setError('Cannot send message: Recipient has opted out of WhatsApp messages.');
      return;
    }
    if (type === 'text' && !text.trim()) {
      setError('Please enter message text.');
      return;
    }

    submitLock.current = true;
    setIsSubmitting(true);
    try {
      await onSubmit({
        to: cleanTo,
        type,
        text: type === 'text' ? text.trim() : undefined,
        templateName: type === 'template' ? templateName.trim() : undefined,
      });
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to send WhatsApp message.');
    } finally {
      submitLock.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <WorkflowDialog
      title="Send WhatsApp Notification"
      onClose={onClose}
      dirty={dirty}
      busy={isSubmitting}
      footer={
        <div className="flex justify-end gap-3">
          <button
            type="submit"
            form={formId}
            disabled={isSubmitting || isOptedOut}
            className="touch-target rounded-md bg-emerald-600 px-4 py-2 font-medium text-xs text-white hover:bg-emerald-700 focus:outline-none disabled:opacity-50"
          >
            {isSubmitting ? 'Sending...' : 'Send Message'}
          </button>
        </div>
      }
    >
      <form
        id={formId}
        onSubmit={handleSubmit}
        onChangeCapture={() => setDirty(true)}
        className="mt-4 space-y-4"
      >
        <WhatsAppSendFields
          to={to}
          type={type}
          text={text}
          templateName={templateName}
          isSubmitting={isSubmitting}
          isOptedOut={isOptedOut}
          error={error}
          onToChange={setTo}
          onTypeChange={setType}
          onTextChange={setText}
          onTemplateNameChange={setTemplateName}
        />
      </form>
    </WorkflowDialog>
  );
}

export function WhatsAppSendModal(props: WhatsAppSendModalProps) {
  return props.isOpen ? <WhatsAppSendModalContent key={'send'} {...props} /> : null;
}
