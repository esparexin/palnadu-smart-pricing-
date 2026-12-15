'use client';

import { WorkflowDialog } from './workflow-dialog';
import React, { useRef, useState } from 'react';
import type {
  CreateErpConnectorRequest,
  EntitySourceOfTruth,
  ErpConnectorConfig,
  ErpProviderType,
} from '@palnadu/contracts';
import { ConnectorBasicInputs } from './connector-basic-inputs';
import { ConnectorSsotFields } from './connector-ssot-fields';

export interface ConnectorFormModalProps {
  connector?: ErpConnectorConfig | null;
  onClose: () => void;
  onSave: (data: CreateErpConnectorRequest) => Promise<void>;
}

interface FormState {
  name: string;
  provider: ErpProviderType;
  enabled: boolean;
  endpointUrl: string;
  productSsot: EntitySourceOfTruth;
  inventorySsot: EntitySourceOfTruth;
  priceSsot: EntitySourceOfTruth;
}

function getInitialFormState(connector?: ErpConnectorConfig | null): FormState {
  if (!connector) {
    return {
      name: '',
      provider: 'tally_prime',
      enabled: true,
      endpointUrl: '',
      productSsot: 'palnadu_smart_pricing',
      inventorySsot: 'external_erp',
      priceSsot: 'palnadu_smart_pricing',
    };
  }
  return {
    name: connector.name,
    provider: connector.provider,
    enabled: connector.enabled,
    endpointUrl: connector.endpointUrl || '',
    productSsot: connector.productSsot,
    inventorySsot: connector.inventorySsot,
    priceSsot: connector.priceSsot,
  };
}

export function ConnectorFormModal({ connector, onClose, onSave }: ConnectorFormModalProps) {
  const isEditing = Boolean(connector);
  const initial = getInitialFormState(connector);

  const [name, setName] = useState(initial.name);
  const [provider, setProvider] = useState<ErpProviderType>(initial.provider);
  const [enabled, setEnabled] = useState(initial.enabled);
  const [endpointUrl, setEndpointUrl] = useState(initial.endpointUrl);
  const [authSecret, setAuthSecret] = useState('');
  const [productSsot, setProductSsot] = useState<EntitySourceOfTruth>(initial.productSsot);
  const [inventorySsot, setInventorySsot] = useState<EntitySourceOfTruth>(initial.inventorySsot);
  const [priceSsot, setPriceSsot] = useState<EntitySourceOfTruth>(initial.priceSsot);
  const [saving, setSaving] = useState(false);
  const submitLock = useRef(false);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitLock.current) return;
    setError(null);
    if (!name.trim()) {
      setError('Connector name is required');
      return;
    }

    submitLock.current = true;
    setSaving(true);
    try {
      await onSave({
        name: name.trim(),
        provider,
        enabled,
        endpointUrl: endpointUrl.trim() || undefined,
        authSecret: authSecret.trim() || undefined,
        productSsot,
        inventorySsot,
        priceSsot,
        fieldMappings: {},
      });
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save connector');
    } finally {
      submitLock.current = false;
      setSaving(false);
    }
  };

  return (
    <WorkflowDialog
      title={isEditing ? 'Edit ERP Connector' : 'Add New ERP Connector'}
      onClose={onClose}
      dirty={dirty}
      busy={saving}
    >
      {error && (
        <div role="alert" className="mt-4 rounded-md bg-red-50 p-3 text-red-700 text-sm">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        onChangeCapture={() => setDirty(true)}
        className="mt-4 space-y-4"
      >
        <fieldset disabled={saving} className="min-w-0 space-y-4">
          <ConnectorBasicInputs
            name={name}
            provider={provider}
            enabled={enabled}
            endpointUrl={endpointUrl}
            authSecret={authSecret}
            isEditing={isEditing}
            onNameChange={setName}
            onProviderChange={setProvider}
            onEnabledChange={setEnabled}
            onEndpointUrlChange={setEndpointUrl}
            onAuthSecretChange={setAuthSecret}
          />

          <ConnectorSsotFields
            productSsot={productSsot}
            inventorySsot={inventorySsot}
            priceSsot={priceSsot}
            onProductSsotChange={setProductSsot}
            onInventorySsotChange={setInventorySsot}
            onPriceSsotChange={setPriceSsot}
          />

          <div className="sticky bottom-0 flex items-center justify-end gap-3 border-t border-slate-200 bg-white py-3">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md bg-blue-600 px-4 py-2 font-medium text-white text-xs hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? 'Saving...' : isEditing ? 'Update Connector' : 'Create Connector'}
            </button>
          </div>
        </fieldset>
      </form>
    </WorkflowDialog>
  );
}
