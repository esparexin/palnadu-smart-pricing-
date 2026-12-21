'use client';

import React from 'react';
import type { CategoryStatus } from '@palnadu/contracts';
import { CategoryImageField } from './category-image-upload-field';
import { fieldInputClass, FormField } from './form-field';

export function CategoryMetadataFields({
  isEditing,
  isSubmitting,
  description,
  imageUrl,
  displayOrder,
  status,
  uploadImage,
  onDescriptionChange,
  onImageUrlChange,
  onDisplayOrderChange,
  onStatusChange,
  onUploadError,
}: {
  isEditing: boolean;
  isSubmitting: boolean;
  description: string;
  imageUrl: string;
  displayOrder: number;
  status: CategoryStatus;
  uploadImage?: (file: File) => Promise<string>;
  onDescriptionChange: (next: string) => void;
  onImageUrlChange: (next: string) => void;
  onDisplayOrderChange: (next: number) => void;
  onStatusChange: (next: CategoryStatus) => void;
  onUploadError?: (msg: string) => void;
}) {
  return (
    <>
      <FormField id="cat-description" label="Description (optional)">
        {(controlProps) => (
          <textarea
            {...controlProps}
            disabled={isSubmitting}
            rows={2}
            value={description}
            onChange={(e) => onDescriptionChange(e.target.value)}
            placeholder="Brief description shown in category administration and discovery"
            className={fieldInputClass(false)}
          />
        )}
      </FormField>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <FormField id="cat-order" label="Display Order">
          {(controlProps) => (
            <input
              {...controlProps}
              disabled={isSubmitting}
              type="number"
              min={0}
              max={10000}
              value={displayOrder}
              onChange={(e) =>
                onDisplayOrderChange(Math.max(0, Math.min(10000, Number(e.target.value) || 0)))
              }
              className={fieldInputClass(false)}
            />
          )}
        </FormField>

        {isEditing && (
          <FormField id="cat-status" label="Lifecycle Status">
            {(controlProps) => (
              <select
                {...controlProps}
                disabled={isSubmitting}
                value={status}
                onChange={(e) => onStatusChange(e.target.value as CategoryStatus)}
                className={fieldInputClass(false)}
              >
                <option value="active">Active</option>
                <option value="archived">Archived</option>
              </select>
            )}
          </FormField>
        )}
      </div>

      <CategoryImageField
        isSubmitting={isSubmitting}
        imageUrl={imageUrl}
        uploadImage={uploadImage}
        onImageUrlChange={onImageUrlChange}
        onUploadError={onUploadError}
      />
    </>
  );
}
