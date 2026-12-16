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
  let allSucceeded = true;
  for (let i = 0; i < images.length; i++) {
    const item = images[i];
    if (!item || item.status === 'success') continue;
    setProgress(`Uploading image ${i + 1} of ${images.length}...`);
    setImages((prev) =>
      prev.map((img) => (img.id === item.id ? { ...img, status: 'uploading' } : img)),
    );
    try {
      await apiClient.media.uploadProductImage(productId, item.file, {
        altText: item.altText || undefined,
        isPrimary: item.isPrimary,
      });
      setImages((prev) =>
        prev.map((img) => (img.id === item.id ? { ...img, status: 'success' } : img)),
      );
    } catch (err: unknown) {
      allSucceeded = false;
      const msg = err instanceof Error ? err.message : 'Upload failed';
      setImages((prev) =>
        prev.map((img) =>
          img.id === item.id ? { ...img, status: 'error', errorMessage: msg } : img,
        ),
      );
    }
  }
  return allSucceeded;
}
