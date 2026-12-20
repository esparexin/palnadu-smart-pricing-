import type { MultipartFile } from '@fastify/multipart';
import type { FastifyRequest } from 'fastify';
import { processAndOptimizeImage, type StoragePort } from '@palnadu/persistence';

export class MissingMediaFileError extends Error {
  constructor() {
    super('No image file uploaded');
  }
}

export async function processUploadedImagePart(
  request: FastifyRequest,
  storage: StoragePort,
  keyPrefix: string,
) {
  const part = await request.file();
  if (!part) throw new MissingMediaFileError();

  const buffer = await part.toBuffer();
  const optimized = await processAndOptimizeImage(buffer, part.mimetype, keyPrefix);
  const uploadResult = await storage.upload(optimized.key, optimized.buffer, optimized.contentType);
  return { part, optimized, uploadResult };
}

export function readMultipartStringField(
  fields: MultipartFile['fields'],
  key: string,
): string | undefined {
  const field = fields[key];
  if (typeof field === 'object' && field !== null && 'value' in field) {
    return String(field.value);
  }
  return undefined;
}
