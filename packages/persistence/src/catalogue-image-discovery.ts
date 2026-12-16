import { and, desc, eq } from 'drizzle-orm';
import type { DbExecutor } from './client.js';
import { productImageCandidates } from './image-discovery.schema.js';
import { products } from './catalogue.schema.js';
import { createProductImage } from './catalogue-images.js';

export type CandidateInsert = Omit<
  typeof productImageCandidates.$inferInsert,
  'id' | 'createdAt' | 'updatedAt'
>;

export async function saveImageCandidates(db: DbExecutor, candidates: CandidateInsert[]) {
  if (candidates.length === 0) return [];
  return db.insert(productImageCandidates).values(candidates).returning();
}

export async function listImageCandidates(db: DbExecutor, shopId: string, productId: string) {
  const rows = await db
    .select({ candidate: productImageCandidates })
    .from(productImageCandidates)
    .innerJoin(products, eq(productImageCandidates.productId, products.id))
    .where(and(eq(productImageCandidates.productId, productId), eq(products.shopId, shopId)))
    .orderBy(desc(productImageCandidates.createdAt));
  return rows.map((r) => r.candidate);
}

export async function getCandidateById(db: DbExecutor, shopId: string, candidateId: string) {
  const [row] = await db
    .select({ candidate: productImageCandidates })
    .from(productImageCandidates)
    .innerJoin(products, eq(productImageCandidates.productId, products.id))
    .where(and(eq(productImageCandidates.id, candidateId), eq(products.shopId, shopId)))
    .limit(1);
  return row?.candidate ?? null;
}

export async function updateCandidateStatus(
  db: DbExecutor,
  shopId: string,
  candidateId: string,
  status: 'pending' | 'approved' | 'rejected',
) {
  const existing = await getCandidateById(db, shopId, candidateId);
  if (!existing) return null;
  const [updated] = await db
    .update(productImageCandidates)
    .set({ status, updatedAt: new Date() })
    .where(eq(productImageCandidates.id, candidateId))
    .returning();
  return updated ?? null;
}

export async function approveCandidateAndCreateImage(
  db: DbExecutor,
  shopId: string,
  candidateId: string,
  options: {
    isPrimary?: boolean;
    altText?: string;
    variantId?: string | null;
  } = {},
) {
  const candidate = await getCandidateById(db, shopId, candidateId);
  if (!candidate) {
    throw new Error('Image candidate not found');
  }

  const createdImage = await createProductImage(db, shopId, candidate.productId, {
    url: candidate.sourceUrl,
    altText: options.altText || candidate.attributionText || '',
    isPrimary: options.isPrimary ?? false,
    variantId: options.variantId ?? null,
    rightsStatus: 'verified_commercial',
  });

  const [approved] = await db
    .update(productImageCandidates)
    .set({ status: 'approved', updatedAt: new Date() })
    .where(eq(productImageCandidates.id, candidateId))
    .returning();

  return { candidate: approved, image: createdImage };
}
