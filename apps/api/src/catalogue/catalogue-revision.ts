import type { FastifyBaseLogger } from 'fastify';
import { DEFAULT_SHOP_ID } from '@palnadu/persistence';

const shopRevisions = new Map<string, string>();
let revisionSequence = 0;
let revalidationConfig: { url?: string; secret?: string } = {};

export function configureCatalogueRevalidation(options: { url?: string; secret?: string }): void {
  revalidationConfig = { url: options.url, secret: options.secret };
}

function nextRevision(): string {
  revisionSequence += 1;
  return `${Date.now().toString(36)}-${revisionSequence.toString(36)}`;
}

export function getCatalogueRevision(shopId: string = DEFAULT_SHOP_ID): string {
  let revision = shopRevisions.get(shopId);
  if (!revision) {
    revision = nextRevision();
    shopRevisions.set(shopId, revision);
  }
  return revision;
}

export function bumpCatalogueRevision(shopId: string, logger?: FastifyBaseLogger): string {
  const revision = nextRevision();
  shopRevisions.set(shopId, revision);
  logger?.info({ shopId, catalogueRevision: revision }, 'Catalogue revision bumped');

  const revalidateUrl = revalidationConfig.url;
  const revalidateSecret = revalidationConfig.secret;
  if (revalidateUrl && revalidateSecret) {
    fetch(revalidateUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-revalidate-secret': revalidateSecret,
      },
      body: JSON.stringify({ shopId, revision, tag: `catalogue:${shopId}` }),
    }).catch((err) => {
      logger?.warn(
        { shopId, err: err instanceof Error ? err.message : String(err) },
        'Storefront revalidation trigger failed',
      );
    });
  }

  return revision;
}

export function resetCatalogueRevisionForTesting(revision?: string, shopId?: string): void {
  if (shopId) {
    if (revision) shopRevisions.set(shopId, revision);
    else shopRevisions.delete(shopId);
    return;
  }
  shopRevisions.clear();
  if (revision) {
    shopRevisions.set(DEFAULT_SHOP_ID, revision);
  }
}
