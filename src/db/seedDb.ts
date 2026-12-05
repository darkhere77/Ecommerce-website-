import { count } from 'drizzle-orm';
import { db } from './index.ts';
import { categories, coupons, products } from './schema.ts';
import { SEED_CATEGORIES, SEED_COUPONS, SEED_PRODUCTS } from '../data/seed.ts';

let seedPromise: Promise<void> | null = null;

export async function ensureCatalogSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = (async () => {
      try {
        const [{ value: catCount }] = await db.select({ value: count() }).from(categories);
        if (Number(catCount) === 0) {
          await db
            .insert(categories)
            .values(
              SEED_CATEGORIES.map((c) => ({
                id: c.id,
                name: c.name,
                slug: c.slug,
                description: c.description,
                image: c.image,
              }))
            )
            .onConflictDoNothing();
        }

        const [{ value: prodCount }] = await db.select({ value: count() }).from(products);
        if (Number(prodCount) === 0) {
          await db
            .insert(products)
            .values(
              SEED_PRODUCTS.map((p) => ({
                id: p.id,
                slug: p.slug,
                name: p.name,
                seoTitle: p.seoTitle ?? `${p.name} | LUMEN`,
                brand: p.brand,
                categoryId: p.categoryId,
                categoryName: p.categoryName,
                tagline: p.tagline,
                description: p.description,
                basePrice: p.basePrice,
                mrp: p.mrp,
                images: p.images,
                variants: p.variants,
                specs: p.specs,
                rating: p.rating,
                reviewCount: p.reviewCount,
                isFeatured: p.isFeatured,
                isTrending: p.isTrending,
                isNewArrival: p.isNewArrival,
                createdAt: new Date(p.createdAt),
                updatedAt: new Date(p.createdAt),
              }))
            )
            .onConflictDoNothing();
        }

        const [{ value: couponCount }] = await db.select({ value: count() }).from(coupons);
        if (Number(couponCount) === 0) {
          await db
            .insert(coupons)
            .values(
              SEED_COUPONS.map((cp) => ({
                id: cp.id,
                code: cp.code,
                type: cp.type,
                value: cp.value,
                minCartValue: cp.minCartValue,
                maxDiscount: cp.maxDiscount ?? null,
                expiresAt: new Date(cp.expiresAt),
                usageLimit: cp.usageLimit,
                usedCount: cp.usedCount,
                isActive: cp.isActive,
              }))
            )
            .onConflictDoNothing();
        }
      } catch (error) {
        seedPromise = null;
        console.error('Failed to seed initial PostgreSQL catalog:', error);
        throw new Error('Catalog initialization failed.', { cause: error });
      }
    })();
  }

  return seedPromise;
}
