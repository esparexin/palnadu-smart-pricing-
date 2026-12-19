import { apiClient } from '@palnadu/api-client';
import type { StagedImage } from '../components/catalogue/new-product-images-section';

export async function uploadStagedImages({
  productId,
  images,
  setImages,
  setProgress,
}: {
  productId: string;
  images: StagedImage[];
  setImages: React.Dispatch<React.SetStateAction<StagedImage[]>>;
  setProgress: (msg: string | null) => void;
}): Promise<boolean> {
  const pending = images.filter((img) => img.status !== 'success');
  if (pending.length === 0) return true;

  let completed = 0;
  setProgress(`Uploading ${pending.length} image${pending.length === 1 ? '' : 's'}...`);
  const pendingIds = new Set(pending.map((img) => img.id));
  setImages((prev) =>
    prev.map((img) => (pendingIds.has(img.id) ? { ...img, status: 'uploading' } : img)),
  );

  let allSucceeded = true;
  await Promise.all(
    pending.map(async (item) => {
      try {
        await apiClient.media.uploadProductImage(productId, item.file, {
          altText: item.altText || undefined,
          isPrimary: item.isPrimary,
        });
        completed += 1;
        setImages((prev) =>
          prev.map((img) => (img.id === item.id ? { ...img, status: 'success' } : img)),
        );
        if (completed < pending.length) {
          setProgress(`Uploading images (${completed}/${pending.length})...`);
        }
      } catch (err: unknown) {
        allSucceeded = false;
        const msg = err instanceof Error ? err.message : 'Upload failed';
        setImages((prev) =>
          prev.map((img) =>
            img.id === item.id ? { ...img, status: 'error', errorMessage: msg } : img,
          ),
        );
      }
    }),
  );

  return allSucceeded;
}
