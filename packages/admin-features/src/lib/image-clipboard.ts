import { PRODUCT_IMAGE_LIMITS } from '@palnadu/contracts';

export const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024;
export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
]);

/** Extracts image File objects from a browser clipboard DataTransfer payload. */
export function extractClipboardImageFiles(data: DataTransfer | null): File[] {
  if (!data) return [];
  const out: File[] = [];
  if (data.items) {
    for (const item of Array.from(data.items)) {
      if (item.kind !== 'file' || !item.type.startsWith('image/')) continue;
      const file = item.getAsFile();
      if (file) out.push(file);
    }
  }
  if (out.length === 0 && data.files) {
    for (const file of Array.from(data.files)) {
      if (file.type.startsWith('image/')) out.push(file);
    }
  }
  return out;
}

/** Filters candidate files against size, MIME, and remaining product image slot limits. */
export function filterValidImageFiles(
  files: readonly File[],
  currentCount: number,
): { validFiles: File[]; notice: string | null } {
  const validFiles: File[] = [];
  const rejected: string[] = [];
  for (const f of files) {
    if (!ALLOWED_IMAGE_MIME_TYPES.has(f.type)) {
      rejected.push(`${f.name || 'image'} (unsupported format)`);
      continue;
    }
    if (f.size > MAX_IMAGE_SIZE_BYTES) {
      rejected.push(`${f.name || 'image'} (exceeds 10 MB)`);
      continue;
    }
    validFiles.push(f);
  }
  const remainingSlots = Math.max(0, PRODUCT_IMAGE_LIMITS.MAX_PER_PRODUCT - currentCount);
  if (validFiles.length > remainingSlots) {
    rejected.push(
      `${validFiles.length - remainingSlots} file(s) over max ${PRODUCT_IMAGE_LIMITS.MAX_PER_PRODUCT}`,
    );
  }
  const notice =
    rejected.length > 0
      ? `Skipped: ${rejected.join(', ')}. Allowed: JPEG, PNG, WebP, AVIF up to 10 MB.`
      : null;
  return { validFiles: validFiles.slice(0, remainingSlots), notice };
}
