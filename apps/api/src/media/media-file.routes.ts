import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { FastifyPluginAsync, FastifyReply, FastifyRequest } from 'fastify';
import { DiskStorageAdapter, MemoryStorageAdapter, type StoragePort } from '@palnadu/persistence';
import { errorResponse } from '../auth/auth.guards.js';

export interface MediaFileRouteOptions {
  storage?: StoragePort;
  uploadBaseDir: string;
}

const IMAGE_MIME_BY_EXT: Readonly<Record<string, string>> = {
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.avif': 'image/avif',
};

function sanitizeStorageKey(raw: string): string | null {
  let decoded: string;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    return null;
  }
  const normalized = decoded.replace(/\\/g, '/').replace(/^\/+/, '');
  if (!normalized || normalized.includes('\0') || normalized.split('/').includes('..')) {
    return null;
  }
  return normalized;
}

function sendNotFound(request: FastifyRequest, reply: FastifyReply) {
  return reply
    .status(404)
    .send(errorResponse('MEDIA_FILE_NOT_FOUND', 'File not found', request.id));
}

export const mediaFileRoutes: FastifyPluginAsync<MediaFileRouteOptions> = async (
  rawApp,
  options,
) => {
  const { storage, uploadBaseDir } = options;
  const resolvedBaseDir = path.resolve(
    storage instanceof DiskStorageAdapter ? storage.getBaseDir() : uploadBaseDir,
  );

  rawApp.get('/media/files/*', async (request, reply) => {
    const wildcard = (request.params as { '*': string })['*'] ?? '';
    const key = sanitizeStorageKey(wildcard);
    if (!key) return sendNotFound(request, reply);

    const ext = path.extname(key).toLowerCase();
    const contentType = IMAGE_MIME_BY_EXT[ext];
    if (!contentType) return sendNotFound(request, reply);

    reply
      .header('Content-Type', contentType)
      .header('Cache-Control', 'public, max-age=31536000, immutable')
      .header('Cross-Origin-Resource-Policy', 'cross-origin')
      .header('Access-Control-Allow-Origin', '*')
      .header('X-Content-Type-Options', 'nosniff');

    if (storage instanceof MemoryStorageAdapter) {
      const entry = storage.getFile(key);
      if (!entry) return sendNotFound(request, reply);
      return reply.status(200).header('Content-Type', entry.contentType).send(entry.buffer);
    }

    const targetPath = path.resolve(resolvedBaseDir, key);
    if (!targetPath.startsWith(`${resolvedBaseDir}${path.sep}`)) {
      return sendNotFound(request, reply);
    }

    try {
      const buffer = await readFile(targetPath);
      return reply.status(200).send(buffer);
    } catch {
      return sendNotFound(request, reply);
    }
  });
};
