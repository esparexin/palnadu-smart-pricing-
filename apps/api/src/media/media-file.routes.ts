import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { FastifyPluginAsync } from 'fastify';
import { DiskStorageAdapter, MemoryStorageAdapter, type StoragePort } from '@palnadu/persistence';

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
    if (!key) {
      return reply.status(404).send({ error: 'File not found' });
    }

    const ext = path.extname(key).toLowerCase();
    const contentType = IMAGE_MIME_BY_EXT[ext];
    if (!contentType) {
      return reply.status(404).send({ error: 'File not found' });
    }

    reply
      .header('Content-Type', contentType)
      .header('Cache-Control', 'public, max-age=31536000, immutable')
      .header('Cross-Origin-Resource-Policy', 'cross-origin')
      .header('Access-Control-Allow-Origin', '*')
      .header('X-Content-Type-Options', 'nosniff');

    if (storage instanceof MemoryStorageAdapter) {
      const entry = storage.getFile(key);
      if (!entry) return reply.status(404).send({ error: 'File not found' });
      return reply.status(200).header('Content-Type', entry.contentType).send(entry.buffer);
    }

    const targetPath = path.resolve(resolvedBaseDir, key);
    if (!targetPath.startsWith(`${resolvedBaseDir}${path.sep}`)) {
      return reply.status(404).send({ error: 'File not found' });
    }

    try {
      const buffer = await readFile(targetPath);
      return reply.status(200).send(buffer);
    } catch {
      return reply.status(404).send({ error: 'File not found' });
    }
  });
};
