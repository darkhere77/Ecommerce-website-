import { and, desc, eq } from 'drizzle-orm';
import { calculateCartTotals, evaluateCoupon, sanitizeText, slugify } from '../lib/format.ts';
import { db } from './index.ts';
import {
  addresses,
  adminLogs,
  cartItems,
  categories,
  coupons,
  inventoryLogs,
  orderItems,
  orders,
  payments,
  products,
  reviews,
  users,
  wishlistItems,
  type ProductVariantJson,
  type ShippingAddressJson,
  type TrackingEventJson,
} from './schema.ts';
import { ensureCatalogSeeded } from './seedDb.ts';

function genId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

async function logAdminAction(entry: {
  actorEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  details: string;
}) {
  await db.insert(adminLogs).values({
    id: genId('log'),
    actorEmail: entry.actorEmail,
    action: entry.action,
    targetType: entry.targetType,
    targetId: entry.targetId,
    details: entry.details,
  });
}

export const storeRepo = {
  // ---------------- CATEGORIES & PRODUCTS ----------------
  async listCategories() {
    try {
      await ensureCatalogSeeded();
      const [cats, prods] = await Promise.all([
        db.select().from(categories),
        db.select({ id: products.id, categoryId: products.categoryId, categoryName: products.categoryName }).from(products),
      ]);
      return cats.map((c) => ({
        ...c,
        productCount: prods.filter((p) => p.categoryId === c.id || p.categoryName === c.name).length,
      }));
    } catch (error) {
      console.error('listCategories error:', error);
      throw new Error('Failed to load categories.', { cause: error });
    }
  },

  async saveCategory(
    actorEmail: string,
    input: { id?: string; name: string; slug?: string; description: string; image: string }
  ) {
    try {
      const cleanName = sanitizeText(input.name);
      const cleanDesc = sanitizeText(input.description);
      const cleanSlug = slugify(input.slug || cleanName);

      if (input.id) {
        const updated = await db
          .update(categories)
          .set({
            name: cleanName,
            slug: cleanSlug,
            description: cleanDesc,
            image: input.image,
          })
          .where(eq(categories.id, input.id))
          .returning();
        if (!updated[0]) return null;
        await logAdminAction({
          actorEmail,
          action: 'Updated Category',
          targetType: 'Category',
          targetId: updated[0].name,
          details: `Updated category "${updated[0].name}"`,
        });
        return updated[0];
      }

      const id = genId('cat');
      const created = await db
        .insert(categories)
        .values({
          id,
          name: cleanName,
          slug: cleanSlug,
          description: cleanDesc,
          image: input.image,
        })
        .returning();
      await logAdminAction({
        actorEmail,
        action: 'Created Category',
        targetType: 'Category',
        targetId: created[0].name,
        details: `Created category "${created[0].name}"`,
      });
      return created[0];
    } catch (error) {
      console.error('saveCategory error:', error);
      throw new Error('Failed to save category.', { cause: error });
    }
  },

  async deleteCategory(actorEmail: string, id: string) {
    try {
      const deleted = await db.delete(categories).where(eq(categories.id, id)).returning();
      if (deleted[0]) {
        await logAdminAction({
          actorEmail,
          action: 'Deleted Category',
          targetType: 'Category',
          targetId: deleted[0].name,
          details: `Removed category "${deleted[0].name}"`,
        });
      }
      return Boolean(deleted[0]);
    } catch (error) {
      console.error('deleteCategory error:', error);
      throw new Error('Cannot delete category while products reference it.', { cause: error });
    }
  },

  async listAllProducts() {
    try {
      await ensureCatalogSeeded();
      return await db.select().from(products).orderBy(desc(products.createdAt));
    } catch (error) {
      console.error('listAllProducts error:', error);
      throw new Error('Failed to load products.', { cause: error });
    }
  },

  async getProductBySlug(slug: string) {
    try {
      await ensureCatalogSeeded();
      const rows = await db.select().from(products).where(eq(products.slug, slug)).limit(1);
      return rows[0] ?? null;
    } catch (error) {
      console.error('getProductBySlug error:', error);
      throw new Error('Failed to load product details.', { cause: error });
    }
  },

  async saveProduct(
    actorEmail: string,
    input: {
      id?: string;
      slug?: string;
      name: string;
      seoTitle?: string;
      brand: string;
      categoryId: string;
      categoryName: string;
      tagline: string;
      description: string;
      basePrice: number;
      mrp: number;
      images: string[];
      variants: ProductVariantJson[];
      specs: Record<string, string>;
      isFeatured?: boolean;
      isTrending?: boolean;
      isNewArrival?: boolean;
    }
  ) {
    try {
      const cleanName = sanitizeText(input.name);
      const cleanTagline = sanitizeText(input.tagline);
      const cleanDesc = sanitizeText(input.description);
      const cleanSeo = input.seoTitle ? sanitizeText(input.seoTitle) : `${cleanName} | LUMEN`;
      const now = new Date();

      if (input.id) {
        const updated = await db
          .update(products)
          .set({
            name: cleanName,
            slug: slugify(input.slug || cleanName),
            seoTitle: cleanSeo,
            brand: sanitizeText(input.brand),
            categoryId: input.categoryId,
            categoryName: sanitizeText(input.categoryName),
            tagline: cleanTagline,
            description: cleanDesc,
            basePrice: Math.round(input.basePrice),
            mrp: Math.round(input.mrp),
            images: input.images,
            variants: input.variants,
            specs: input.specs,
            isFeatured: Boolean(input.isFeatured),
            isTrending: Boolean(input.isTrending),
            isNewArrival: Boolean(input.isNewArrival),
            updatedAt: now,
          })
          .where(eq(products.id, input.id))
          .returning();

        if (!updated[0]) return null;
        await logAdminAction({
          actorEmail,
          action: 'Updated Product',
          targetType: 'Product',
          targetId: updated[0].id,
          details: `Updated "${updated[0].name}" (₹${updated[0].basePrice})`,
        });
        return updated[0];
      }

      const id = genId('prod');
      const slug = `${slugify(input.slug || cleanName)}-${Date.now().toString(36).slice(-4)}`;
      const created = await db
        .insert(products)
        .values({
          id,
          slug,
          name: cleanName,
          seoTitle: cleanSeo,
          brand: sanitizeText(input.brand),
          categoryId: input.categoryId,
          categoryName: sanitizeText(input.categoryName),
          tagline: cleanTagline,
          description: cleanDesc,
          basePrice: Math.round(input.basePrice),
          mrp: Math.round(input.mrp),
          images: input.images,
          variants: input.variants,
          specs: input.specs,
          rating: 4.8,
          reviewCount: 0,
          isFeatured: input.isFeatured ?? true,
          isTrending: input.isTrending ?? false,
          isNewArrival: input.isNewArrival ?? true,
          createdAt: now,
          updatedAt: now,
        })
        .returning();

      await logAdminAction({
        actorEmail,
        action: 'Created Product',
        targetType: 'Product',
        targetId: created[0].id,
        details: `Created "${created[0].name}" in ${created[0].categoryName}`,
      });
      return created[0];
    } catch (error) {
      console.error('saveProduct error:', error);
      throw new Error('Failed to save product.', { cause: error });
    }
  },

  async deleteProduct(actorEmail: string, productId: string) {
    try {
      const deleted = await db.delete(products).where(eq(products.id, productId)).returning();
      if (deleted[0]) {
        await logAdminAction({
          actorEmail,
          action: 'Deleted Product',
          targetType: 'Product',
          targetId: deleted[0].id,
          details: `Removed "${deleted[0].name}"`,
        });
      }
      return Boolean(deleted[0]);
    } catch (error) {
      console.error('deleteProduct error:', error);
      throw new Error('Failed to delete product.', { cause: error });
    }
  },

  async updateVariantStock(
    actorEmail: string,
    productId: string,
    variantId: string,
    newStock: number,
    reason = 'Manual inventory adjustment'
  ) {
    try {
      return await db.transaction(async (tx) => {
        const rows = await tx.select().from(products).where(eq(products.id, productId)).limit(1);
        const prod = rows[0];
        if (!prod) return { error: 'Product not found.' as const };

        const vIdx = prod.variants.findIndex((v) => v.id === variantId);
        if (vIdx === -1) return { error: 'Variant not found.' as const };

        const prevStock = prod.variants[vIdx].stock;
        const rounded = Math.max(0, Math.round(newStock));
        const nextVariants = prod.variants.map((v, idx) =>
          idx === vIdx ? { ...v, stock: rounded } : v
        );

        const updated = await tx
          .update(products)
          .set({ variants: nextVariants, updatedAt: new Date() })
          .where(eq(products.id, productId))
          .returning();

        await tx.insert(inventoryLogs).values({
          id: genId('inv'),
          productId,
          productName: prod.name,
          variantId,
          variantName: prod.variants[vIdx].name,
          previousStock: prevStock,
          newStock: rounded,
          reason: sanitizeText(reason),
          actorEmail,
        });

        await tx.insert(adminLogs).values({
          id: genId('log'),
          actorEmail,
          action: 'Adjusted Stock',
          targetType: 'Inventory',
          targetId: prod.variants[vIdx].sku,
          details: `${prod.name} (${prod.variants[vIdx].name}): ${prevStock} → ${rounded}`,
        });

        return { product: updated[0] };
      });
    } catch (error) {
      console.error('updateVariantStock error:', error);
      throw new Error('Failed to update variant stock.', { cause: error });
    }
  },

  // ---------------- REVIEWS ----------------
  async getProductReviews(productId: string) {
    try {
      return await db
        .select()
        .from(reviews)
        .where(eq(reviews.productId, productId))
        .orderBy(desc(reviews.createdAt));
    } catch (error) {
      console.error('getProductReviews error:', error);
      throw new Error('Failed to load reviews.', { cause: error });
    }
  },

  async createReview(input: {
    productId: string;
    userUid: string;
    userName: string;
    rating: number;
    title: string;
    comment: string;
  }) {
    try {
      return await db.transaction(async (tx) => {
        const prodRows = await tx
          .select()
          .from(products)
          .where(eq(products.id, input.productId))
          .limit(1);
        const prod = prodRows[0];
        if (!prod) return { error: 'Product not found.' as const };

        const userOrders = await tx
          .select({ id: orders.id, paymentStatus: orders.paymentStatus })
          .from(orders)
          .where(eq(orders.userUid, input.userUid));

        let verifiedPurchase = false;
        if (userOrders.length > 0) {
          for (const ord of userOrders) {
            const matching = await tx
              .select({ id: orderItems.id })
              .from(orderItems)
              .where(and(eq(orderItems.orderId, ord.id), eq(orderItems.productId, input.productId)))
              .limit(1);
            if (matching.length > 0 && ord.paymentStatus === 'Paid') {
              verifiedPurchase = true;
              break;
            }
          }
        }

        const inserted = await tx
          .insert(reviews)
          .values({
            id: genId('rev'),
            productId: input.productId,
            userUid: input.userUid,
            userName: sanitizeText(input.userName),
            rating: Math.min(5, Math.max(1, Math.round(input.rating))),
            title: sanitizeText(input.title),
            comment: sanitizeText(input.comment),
            verifiedPurchase,
          })
          .returning();

        const prevWeighted = prod.rating * prod.reviewCount;
        const nextCount = prod.reviewCount + 1;
        const nextRating = Number(((prevWeighted + inserted[0].rating) / nextCount).toFixed(1));

        await tx
          .update(products)
          .set({ rating: nextRating, reviewCount: nextCount, updatedAt: new Date() })
          .where(eq(products.id, input.productId));

        return { review: inserted[0] };
      });
    } catch (error) {
      console.error('createReview error:', error);
      throw new Error('Failed to publish review.', { cause: error });
    }
  },

  // ---------------- CART CRUD ----------------
  async getUserCart(userUid: string) {
    try {
      return await db
        .select()
        .from(cartItems)
        .where(eq(cartItems.userUid, userUid))
        .orderBy(cartItems.id);
    } catch (error) {
      console.error('getUserCart error:', error);
      throw new Error('Failed to load shopping bag.', { cause: error });
    }
  },

  async upsertCartItem(
    userUid: string,
    input: { productId: string; variantId: string; quantity: number; savedForLater?: boolean }
  ) {
    try {
      await ensureCatalogSeeded();
      const prodRows = await db
        .select()
        .from(products)
        .where(eq(products.id, input.productId))
        .limit(1);
      const prod = prodRows[0];
      if (!prod) return { error: 'Product not found.' as const };

      const variant = prod.variants.find((v) => v.id === input.variantId);
      if (!variant) return { error: 'Product variant not found.' as const };
      if (variant.stock <= 0) return { error: 'Selected variant is out of stock.' as const };

      const savedFlag = Boolean(input.savedForLater);
      const existing = await db
        .select()
        .from(cartItems)
        .where(
          and(
            eq(cartItems.userUid, userUid),
            eq(cartItems.productId, input.productId),
            eq(cartItems.variantId, input.variantId),
            eq(cartItems.savedForLater, savedFlag)
          )
        )
        .limit(1);

      if (existing[0]) {
        const nextQty = Math.min(variant.stock, existing[0].quantity + input.quantity);
        const updated = await db
          .update(cartItems)
          .set({ quantity: nextQty, updatedAt: new Date() })
          .where(and(eq(cartItems.id, existing[0].id), eq(cartItems.userUid, userUid)))
          .returning();
        return { item: updated[0] };
      }

      const cappedQty = Math.min(variant.stock, Math.max(1, input.quantity));
      const inserted = await db
        .insert(cartItems)
        .values({
          userUid,
          productId: input.productId,
          variantId: input.variantId,
          quantity: cappedQty,
          savedForLater: savedFlag,
        })
        .returning();
      return { item: inserted[0] };
    } catch (error) {
      console.error('upsertCartItem error:', error);
      throw new Error('Failed to update shopping bag.', { cause: error });
    }
  },

  async updateCartItem(
    userUid: string,
    cartItemId: number,
    updates: { quantity?: number; savedForLater?: boolean }
  ) {
    try {
      const existingRows = await db
        .select()
        .from(cartItems)
        .where(and(eq(cartItems.id, cartItemId), eq(cartItems.userUid, userUid)))
        .limit(1);
      const item = existingRows[0];
      if (!item) return { error: 'Cart item not found.' as const };

      if (typeof updates.quantity === 'number' && updates.quantity <= 0) {
        await db
          .delete(cartItems)
          .where(and(eq(cartItems.id, cartItemId), eq(cartItems.userUid, userUid)));
        return { deleted: true as const };
      }

      const prodRows = await db
        .select()
        .from(products)
        .where(eq(products.id, item.productId))
        .limit(1);
      const variant = prodRows[0]?.variants.find((v) => v.id === item.variantId);
      const maxStock = variant ? Math.max(1, variant.stock) : 99;

      const nextQty =
        typeof updates.quantity === 'number' ? Math.min(maxStock, updates.quantity) : item.quantity;
      const nextSaved =
        typeof updates.savedForLater === 'boolean' ? updates.savedForLater : item.savedForLater;

      // If flipping savedForLater and an item already exists in that bucket, merge cleanly
      if (nextSaved !== item.savedForLater) {
        const sibling = await db
          .select()
          .from(cartItems)
          .where(
            and(
              eq(cartItems.userUid, userUid),
              eq(cartItems.productId, item.productId),
              eq(cartItems.variantId, item.variantId),
              eq(cartItems.savedForLater, nextSaved)
            )
          )
          .limit(1);

        if (sibling[0]) {
          const mergedQty = Math.min(maxStock, sibling[0].quantity + nextQty);
          const mergedRow = await db
            .update(cartItems)
            .set({ quantity: mergedQty, updatedAt: new Date() })
            .where(and(eq(cartItems.id, sibling[0].id), eq(cartItems.userUid, userUid)))
            .returning();
          await db
            .delete(cartItems)
            .where(and(eq(cartItems.id, item.id), eq(cartItems.userUid, userUid)));
          return { item: mergedRow[0] };
        }
      }

      const updated = await db
        .update(cartItems)
        .set({
          quantity: nextQty,
          savedForLater: nextSaved,
          updatedAt: new Date(),
        })
        .where(and(eq(cartItems.id, cartItemId), eq(cartItems.userUid, userUid)))
        .returning();
      return { item: updated[0] };
    } catch (error) {
      console.error('updateCartItem error:', error);
      throw new Error('Failed to update bag item.', { cause: error });
    }
  },

  async deleteCartItem(userUid: string, cartItemId: number) {
    try {
      const deleted = await db
        .delete(cartItems)
        .where(and(eq(cartItems.id, cartItemId), eq(cartItems.userUid, userUid)))
        .returning();
      return Boolean(deleted[0]);
    } catch (error) {
      console.error('deleteCartItem error:', error);
      throw new Error('Failed to remove bag item.', { cause: error });
    }
  },

  async mergeUserCart(
    userUid: string,
    guestItems: Array<{
      productId: string;
      variantId: string;
      quantity: number;
      savedForLater?: boolean;
    }>
  ) {
    try {
      for (const gi of guestItems) {
        await storeRepo.upsertCartItem(userUid, gi);
      }
      return await storeRepo.getUserCart(userUid);
    } catch (error) {
      console.error('mergeUserCart error:', error);
      throw new Error('Failed to merge shopping bag.', { cause: error });
    }
  },

  // ---------------- WISHLIST ----------------
  async getUserWishlist(userUid: string) {
    try {
      const rows = await db
        .select({ productId: wishlistItems.productId })
        .from(wishlistItems)
        .where(eq(wishlistItems.userUid, userUid));
      return rows.map((r) => r.productId);
    } catch (error) {
      console.error('getUserWishlist error:', error);
      throw new Error('Failed to load wishlist.', { cause: error });
    }
  },

  async toggleWishlist(userUid: string, productId: string) {
    try {
      const existing = await db
        .select()
        .from(wishlistItems)
        .where(and(eq(wishlistItems.userUid, userUid), eq(wishlistItems.productId, productId)))
        .limit(1);
      if (existing[0]) {
        await db
          .delete(wishlistItems)
          .where(and(eq(wishlistItems.id, existing[0].id), eq(wishlistItems.userUid, userUid)));
        return { wishlisted: false };
      }
      await db.insert(wishlistItems).values({ userUid, productId });
      return { wishlisted: true };
    } catch (error) {
      console.error('toggleWishlist error:', error);
      throw new Error('Failed to update wishlist.', { cause: error });
    }
  },

  // ---------------- ADDRESSES ----------------
  async getUserAddresses(userUid: string) {
    try {
      return await db
        .select()
        .from(addresses)
        .where(eq(addresses.userUid, userUid))
        .orderBy(desc(addresses.isDefault), addresses.id);
    } catch (error) {
      console.error('getUserAddresses error:', error);
      throw new Error('Failed to load addresses.', { cause: error });
    }
  },

  async saveUserAddress(
    userUid: string,
    input: {
      id?: number;
      label: 'Home' | 'Work' | 'Other';
      fullName: string;
      phone: string;
      line1: string;
      line2?: string;
      city: string;
      state: string;
      pinCode: string;
      isDefault?: boolean;
    }
  ) {
    try {
      return await db.transaction(async (tx) => {
        const clean = {
          label: input.label,
          fullName: sanitizeText(input.fullName),
          phone: input.phone,
          line1: sanitizeText(input.line1),
          line2: input.line2 ? sanitizeText(input.line2) : null,
          city: sanitizeText(input.city),
          state: sanitizeText(input.state),
          pinCode: input.pinCode,
        };

        if (input.isDefault) {
          await tx
            .update(addresses)
            .set({ isDefault: false })
            .where(eq(addresses.userUid, userUid));
        }

        if (input.id) {
          const updated = await tx
            .update(addresses)
            .set({
              ...clean,
              isDefault: Boolean(input.isDefault),
            })
            .where(and(eq(addresses.id, input.id), eq(addresses.userUid, userUid)))
            .returning();
          return updated[0] ?? null;
        }

        const existing = await tx
          .select({ id: addresses.id, isDefault: addresses.isDefault })
          .from(addresses)
          .where(eq(addresses.userUid, userUid));

        const created = await tx
          .insert(addresses)
          .values({
            userUid,
            ...clean,
            isDefault: Boolean(input.isDefault) || existing.length === 0,
          })
          .returning();

        return created[0];
      });
    } catch (error) {
      console.error('saveUserAddress error:', error);
      throw new Error('Failed to save delivery address.', { cause: error });
    }
  },

  async deleteUserAddress(userUid: string, id: number) {
    try {
      const deleted = await db
        .delete(addresses)
        .where(and(eq(addresses.id, id), eq(addresses.userUid, userUid)))
        .returning();
      return Boolean(deleted[0]);
    } catch (error) {
      console.error('deleteUserAddress error:', error);
      throw new Error('Failed to remove address.', { cause: error });
    }
  },

  // ---------------- COUPONS ----------------
  async listCoupons() {
    try {
      await ensureCatalogSeeded();
      return await db.select().from(coupons);
    } catch (error) {
      console.error('listCoupons error:', error);
      throw new Error('Failed to load coupons.', { cause: error });
    }
  },

  async validateCoupon(code: string, subtotal: number) {
    try {
      await ensureCatalogSeeded();
      const norm = code.trim().toUpperCase();
      const rows = await db.select().from(coupons).where(eq(coupons.code, norm)).limit(1);
      const found = rows[0];
      if (!found) return { valid: false as const, error: 'Coupon code not found.' };

      const formatted = {
        id: found.id,
        code: found.code,
        type: found.type,
        value: found.value,
        minCartValue: found.minCartValue,
        maxDiscount: found.maxDiscount ?? undefined,
        expiresAt: found.expiresAt.toISOString(),
        usageLimit: found.usageLimit,
        usedCount: found.usedCount,
        isActive: found.isActive,
      };
      const evalRes = evaluateCoupon(formatted, subtotal);
      if (!evalRes.valid) return { valid: false as const, error: evalRes.error };
      return { valid: true as const, coupon: formatted, discount: evalRes.discount };
    } catch (error) {
      console.error('validateCoupon error:', error);
      throw new Error('Failed to validate coupon.', { cause: error });
    }
  },

  async saveCoupon(
    actorEmail: string,
    input: {
      code: string;
      type: 'percent' | 'flat';
      value: number;
      minCartValue: number;
      maxDiscount?: number;
      expiresAt: string;
      usageLimit: number;
    }
  ) {
    try {
      const normCode = sanitizeText(input.code).toUpperCase().replace(/\s+/g, '');
      const existing = await db.select().from(coupons).where(eq(coupons.code, normCode)).limit(1);
      if (existing[0]) return { error: `Coupon ${normCode} already exists.` as const };

      const created = await db
        .insert(coupons)
        .values({
          id: genId('cpn'),
          code: normCode,
          type: input.type,
          value: Math.round(input.value),
          minCartValue: Math.round(input.minCartValue),
          maxDiscount: input.maxDiscount ? Math.round(input.maxDiscount) : null,
          expiresAt: new Date(input.expiresAt),
          usageLimit: Math.round(input.usageLimit),
          usedCount: 0,
          isActive: true,
        })
        .returning();

      await logAdminAction({
        actorEmail,
        action: 'Created Coupon',
        targetType: 'Coupon',
        targetId: normCode,
        details: `Created coupon ${normCode}`,
      });
      return { coupon: created[0] };
    } catch (error) {
      console.error('saveCoupon error:', error);
      throw new Error('Failed to create coupon.', { cause: error });
    }
  },

  async deleteCoupon(actorEmail: string, couponId: string) {
    try {
      const deleted = await db.delete(coupons).where(eq(coupons.id, couponId)).returning();
      if (deleted[0]) {
        await logAdminAction({
          actorEmail,
          action: 'Deleted Coupon',
          targetType: 'Coupon',
          targetId: deleted[0].code,
          details: `Deleted coupon ${deleted[0].code}`,
        });
      }
      return Boolean(deleted[0]);
    } catch (error) {
      console.error('deleteCoupon error:', error);
      throw new Error('Failed to delete coupon.', { cause: error });
    }
  },

  // ---------------- ORDERS & PAYMENTS ----------------
  async createOrderWithPayment(input: {
    userUid: string;
    customerName: string;
    customerEmail: string;
    items: Array<{ productId: string; variantId: string; quantity: number }>;
    shippingAddress: ShippingAddressJson;
    shippingMethod: 'standard' | 'express';
    couponCode?: string;
    paymentMethod: 'UPI' | 'Card' | 'NetBanking' | 'Wallet' | 'COD';
  }) {
    try {
      return await db.transaction(async (tx) => {
        await ensureCatalogSeeded();
        const lineItems: Array<{
          productId: string;
          productSlug: string;
          productName: string;
          variantId: string;
          variantName: string;
          sku: string;
          image: string;
          unitPrice: number;
          quantity: number;
        }> = [];

        for (const reqItem of input.items) {
          const prodRows = await tx
            .select()
            .from(products)
            .where(eq(products.id, reqItem.productId))
            .limit(1);
          const prod = prodRows[0];
          if (!prod) {
            return { error: 'One or more products are no longer available.' as const };
          }
          const variant = prod.variants.find((v) => v.id === reqItem.variantId);
          if (!variant) {
            return { error: `Selected variant for ${prod.name} is unavailable.` as const };
          }
          if (variant.stock < reqItem.quantity) {
            return {
              error: `Only ${variant.stock} unit(s) left for ${prod.name} (${variant.name}).` as const,
            };
          }
          lineItems.push({
            productId: prod.id,
            productSlug: prod.slug,
            productName: prod.name,
            variantId: variant.id,
            variantName: variant.name,
            sku: variant.sku,
            image: prod.images[0] || '',
            unitPrice: prod.basePrice + variant.priceDelta,
            quantity: reqItem.quantity,
          });
        }

        let appliedCoupon: {
          id: string;
          code: string;
          type: 'percent' | 'flat';
          value: number;
          minCartValue: number;
          maxDiscount?: number;
          expiresAt: string;
          usageLimit: number;
          usedCount: number;
          isActive: boolean;
        } | null = null;

        if (input.couponCode && input.couponCode.trim()) {
          const codeNorm = input.couponCode.trim().toUpperCase();
          const cRows = await tx.select().from(coupons).where(eq(coupons.code, codeNorm)).limit(1);
          if (cRows[0]) {
            appliedCoupon = {
              id: cRows[0].id,
              code: cRows[0].code,
              type: cRows[0].type,
              value: cRows[0].value,
              minCartValue: cRows[0].minCartValue,
              maxDiscount: cRows[0].maxDiscount ?? undefined,
              expiresAt: cRows[0].expiresAt.toISOString(),
              usageLimit: cRows[0].usageLimit,
              usedCount: cRows[0].usedCount,
              isActive: cRows[0].isActive,
            };
          }
        }

        const totals = calculateCartTotals({
          items: lineItems.map((i) => ({ unitPrice: i.unitPrice, quantity: i.quantity })),
          coupon: appliedCoupon,
          shippingMethod: input.shippingMethod,
        });

        const orderId = genId('ord');
        const paymentId = genId('pay');
        const orderNumber = `LMN-2026-${Math.floor(1000 + Math.random() * 8999)}`;
        const nowIso = new Date().toISOString();

        const initialTimeline: TrackingEventJson[] = [
          {
            status: 'Placed',
            timestamp: nowIso,
            note:
              input.paymentMethod === 'COD'
                ? 'Cash on Delivery order initialized.'
                : 'Awaiting payment verification.',
          },
        ];

        const [createdOrder] = await tx
          .insert(orders)
          .values({
            id: orderId,
            orderNumber,
            userUid: input.userUid,
            customerName: sanitizeText(input.customerName),
            customerEmail: input.customerEmail,
            shippingAddress: {
              ...input.shippingAddress,
              fullName: sanitizeText(input.shippingAddress.fullName),
              line1: sanitizeText(input.shippingAddress.line1),
              line2: input.shippingAddress.line2
                ? sanitizeText(input.shippingAddress.line2)
                : undefined,
              city: sanitizeText(input.shippingAddress.city),
              state: sanitizeText(input.shippingAddress.state),
            },
            shippingMethod: input.shippingMethod,
            couponCode: appliedCoupon && totals.discount > 0 ? appliedCoupon.code : null,
            subtotal: totals.subtotal,
            discount: totals.discount,
            gstAmount: totals.gstAmount,
            shippingFee: totals.shippingFee,
            grandTotal: totals.grandTotal,
            status: 'Placed',
            paymentId,
            paymentMethod: input.paymentMethod,
            paymentStatus: 'Pending',
            trackingTimeline: initialTimeline,
          })
          .returning();

        await tx.insert(orderItems).values(
          lineItems.map((li) => ({
            orderId,
            productId: li.productId,
            productSlug: li.productSlug,
            productName: li.productName,
            variantId: li.variantId,
            variantName: li.variantName,
            sku: li.sku,
            image: li.image,
            unitPrice: li.unitPrice,
            quantity: li.quantity,
          }))
        );

        await tx.insert(payments).values({
          id: paymentId,
          orderId,
          userUid: input.userUid,
          gatewayOrderId: `rzp_test_${Date.now().toString(36)}`,
          method: input.paymentMethod,
          amount: Math.round(totals.grandTotal),
          status: 'Pending',
        });

        return {
          order: { ...createdOrder, items: lineItems },
          paymentId,
        };
      });
    } catch (error) {
      console.error('createOrderWithPayment error:', error);
      throw new Error('Failed to create order.', { cause: error });
    }
  },

  async verifyAndFinalizePayment(input: {
    userUid: string;
    orderId: string;
    paymentId: string;
    method: 'UPI' | 'Card' | 'NetBanking' | 'Wallet' | 'COD';
    outcome: 'success' | 'failure' | 'pending';
    failureReason?: string;
  }) {
    try {
      return await db.transaction(async (tx) => {
        const orderRows = await tx
          .select()
          .from(orders)
          .where(and(eq(orders.id, input.orderId), eq(orders.userUid, input.userUid)))
          .limit(1);
        const ord = orderRows[0];
        if (!ord) return { error: 'Order not found.' as const };

        if (ord.paymentStatus === 'Paid' || ord.paymentStatus === 'Refunded') {
          return { error: 'Order payment has already been settled.' as const };
        }

        const payRows = await tx
          .select()
          .from(payments)
          .where(and(eq(payments.id, input.paymentId), eq(payments.userUid, input.userUid)))
          .limit(1);
        if (!payRows[0]) return { error: 'Payment session not found.' as const };

        const now = new Date();
        if (input.outcome === 'failure') {
          const reason = sanitizeText(
            input.failureReason || 'Bank declined the authorization request.'
          );
          await tx
            .update(payments)
            .set({ method: input.method, status: 'Failed', failureReason: reason, updatedAt: now })
            .where(eq(payments.id, input.paymentId));

          await tx
            .update(orders)
            .set({ paymentMethod: input.method, paymentStatus: 'Failed', updatedAt: now })
            .where(eq(orders.id, ord.id));

          return { error: reason };
        }

        const nextPaymentStatus =
          input.outcome === 'success'
            ? 'Paid'
            : input.method === 'COD'
              ? 'Pending'
              : 'Authorized';
        const gatewayPaymentId =
          input.outcome === 'success'
            ? `pay_rzp_${Date.now().toString(36)}`
            : input.method === 'COD'
              ? null
              : `pay_auth_${Date.now().toString(36)}`;

        await tx
          .update(payments)
          .set({
            method: input.method,
            status: nextPaymentStatus,
            gatewayPaymentId,
            failureReason: null,
            updatedAt: now,
          })
          .where(eq(payments.id, input.paymentId));

        const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, ord.id));

        // Decrement stock only on confirmed paid or confirmed COD (and guard against double deduction)
        const shouldCommitInventory =
          ord.paymentStatus === 'Pending' || ord.paymentStatus === 'Failed';
        if (shouldCommitInventory && (input.outcome === 'success' || input.method === 'COD')) {
          for (const item of items) {
            if (!item.productId) continue;
            const pRows = await tx
              .select()
              .from(products)
              .where(eq(products.id, item.productId))
              .limit(1);
            const prod = pRows[0];
            if (!prod) continue;
            const nextVariants = prod.variants.map((v) =>
              v.id === item.variantId
                ? { ...v, stock: Math.max(0, v.stock - item.quantity) }
                : v
            );
            await tx
              .update(products)
              .set({ variants: nextVariants, updatedAt: now })
              .where(eq(products.id, prod.id));
          }

          if (ord.couponCode) {
            const cRows = await tx
              .select()
              .from(coupons)
              .where(eq(coupons.code, ord.couponCode))
              .limit(1);
            if (cRows[0]) {
              await tx
                .update(coupons)
                .set({ usedCount: cRows[0].usedCount + 1 })
                .where(eq(coupons.id, cRows[0].id));
            }
          }

          // Clear user's active cart items after order confirmation
          await tx
            .delete(cartItems)
            .where(and(eq(cartItems.userUid, input.userUid), eq(cartItems.savedForLater, false)));
        }

        const note =
          nextPaymentStatus === 'Paid'
            ? `Payment verified (${input.method}: ${gatewayPaymentId}).`
            : input.method === 'COD'
              ? 'Cash on Delivery confirmed.'
              : 'Payment authorized — awaiting bank settlement.';

        const nextTimeline: TrackingEventJson[] = [
          ...ord.trackingTimeline,
          { status: 'Placed', timestamp: now.toISOString(), note },
        ];

        const [updatedOrder] = await tx
          .update(orders)
          .set({
            paymentMethod: input.method,
            paymentStatus: nextPaymentStatus,
            trackingTimeline: nextTimeline,
            updatedAt: now,
          })
          .where(eq(orders.id, ord.id))
          .returning();

        return { order: { ...updatedOrder, items } };
      });
    } catch (error) {
      console.error('verifyAndFinalizePayment error:', error);
      throw new Error('Failed to verify payment.', { cause: error });
    }
  },

  async listOrdersForUser(userUid: string) {
    try {
      const userOrders = await db
        .select()
        .from(orders)
        .where(eq(orders.userUid, userUid))
        .orderBy(desc(orders.createdAt));
      return await Promise.all(
        userOrders.map(async (ord) => {
          const items = await db.select().from(orderItems).where(eq(orderItems.orderId, ord.id));
          return { ...ord, items };
        })
      );
    } catch (error) {
      console.error('listOrdersForUser error:', error);
      throw new Error('Failed to load orders.', { cause: error });
    }
  },

  async listAllOrders() {
    try {
      const allOrders = await db.select().from(orders).orderBy(desc(orders.createdAt));
      return await Promise.all(
        allOrders.map(async (ord) => {
          const items = await db.select().from(orderItems).where(eq(orderItems.orderId, ord.id));
          return { ...ord, items };
        })
      );
    } catch (error) {
      console.error('listAllOrders error:', error);
      throw new Error('Failed to load orders.', { cause: error });
    }
  },

  async updateOrderStatus(actorEmail: string, orderId: string, status: string, note?: string) {
    try {
      return await db.transaction(async (tx) => {
        const rows = await tx.select().from(orders).where(eq(orders.id, orderId)).limit(1);
        const ord = rows[0];
        if (!ord) return null;

        const now = new Date();
        const nextTimeline: TrackingEventJson[] = [
          ...ord.trackingTimeline,
          {
            status,
            timestamp: now.toISOString(),
            note: sanitizeText(note || `Order status updated to ${status}.`),
          },
        ];

        const [updated] = await tx
          .update(orders)
          .set({ status, trackingTimeline: nextTimeline, updatedAt: now })
          .where(eq(orders.id, orderId))
          .returning();

        await tx.insert(adminLogs).values({
          id: genId('log'),
          actorEmail,
          action: 'Updated Order Status',
          targetType: 'Order',
          targetId: ord.orderNumber,
          details: `Changed status to ${status}`,
        });

        const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, ord.id));
        return { ...updated, items };
      });
    } catch (error) {
      console.error('updateOrderStatus error:', error);
      throw new Error('Failed to update order status.', { cause: error });
    }
  },

  async requestCancelOrReturn(
    userUid: string,
    orderId: string,
    action: 'cancel' | 'return',
    reason: string
  ) {
    try {
      return await db.transaction(async (tx) => {
        const rows = await tx
          .select()
          .from(orders)
          .where(and(eq(orders.id, orderId), eq(orders.userUid, userUid)))
          .limit(1);
        const ord = rows[0];
        if (!ord) return { error: 'Order not found.' as const };

        if (action === 'cancel' && ord.status !== 'Placed' && ord.status !== 'Packed') {
          return { error: 'Only orders that have not yet shipped can be cancelled.' as const };
        }
        if (action === 'return' && ord.status !== 'Delivered') {
          return { error: 'Returns can only be requested after delivery.' as const };
        }

        const nextStatus = action === 'cancel' ? 'Cancelled' : 'Return Requested';
        const now = new Date();
        const nextTimeline: TrackingEventJson[] = [
          ...ord.trackingTimeline,
          {
            status: nextStatus,
            timestamp: now.toISOString(),
            note: sanitizeText(reason || `Customer requested ${action}.`),
          },
        ];

        const [updated] = await tx
          .update(orders)
          .set({ status: nextStatus, trackingTimeline: nextTimeline, updatedAt: now })
          .where(eq(orders.id, orderId))
          .returning();

        const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, ord.id));
        return { order: { ...updated, items } };
      });
    } catch (error) {
      console.error('requestCancelOrReturn error:', error);
      throw new Error('Failed to process request.', { cause: error });
    }
  },

  async refundOrder(actorEmail: string, orderId: string) {
    try {
      return await db.transaction(async (tx) => {
        const rows = await tx.select().from(orders).where(eq(orders.id, orderId)).limit(1);
        const ord = rows[0];
        if (!ord) return { error: 'Order not found.' as const };
        if (ord.paymentStatus === 'Refunded') {
          return { error: 'Order has already been refunded.' as const };
        }

        const now = new Date();
        await tx
          .update(payments)
          .set({ status: 'Refunded', updatedAt: now })
          .where(eq(payments.id, ord.paymentId));

        const nextTimeline: TrackingEventJson[] = [
          ...ord.trackingTimeline,
          {
            status: 'Refunded',
            timestamp: now.toISOString(),
            note: `Full refund of ₹${ord.grandTotal} initiated via payment gateway.`,
          },
        ];

        const [updated] = await tx
          .update(orders)
          .set({
            status: 'Refunded',
            paymentStatus: 'Refunded',
            trackingTimeline: nextTimeline,
            updatedAt: now,
          })
          .where(eq(orders.id, ord.id))
          .returning();

        await tx.insert(adminLogs).values({
          id: genId('log'),
          actorEmail,
          action: 'Issued Refund',
          targetType: 'Order',
          targetId: ord.orderNumber,
          details: `Refunded ₹${ord.grandTotal}`,
        });

        const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, ord.id));
        return { order: { ...updated, items } };
      });
    } catch (error) {
      console.error('refundOrder error:', error);
      throw new Error('Failed to issue refund.', { cause: error });
    }
  },

  // ---------------- USERS & LOGS (ADMIN) ----------------
  async toggleBlockUser(actorEmail: string, targetUid: string) {
    try {
      const rows = await db.select().from(users).where(eq(users.uid, targetUid)).limit(1);
      const target = rows[0];
      if (!target) return { error: 'User not found.' as const };
      if (target.role === 'admin') return { error: 'Cannot block an administrator account.' as const };

      const nextBlocked = !target.isBlocked;
      const [updated] = await db
        .update(users)
        .set({ isBlocked: nextBlocked, updatedAt: new Date() })
        .where(eq(users.uid, targetUid))
        .returning();

      await logAdminAction({
        actorEmail,
        action: nextBlocked ? 'Blocked Customer' : 'Unblocked Customer',
        targetType: 'Customer',
        targetId: target.email,
        details: `${nextBlocked ? 'Suspended' : 'Restored'} access for ${target.name}`,
      });

      return { user: updated };
    } catch (error) {
      console.error('toggleBlockUser error:', error);
      throw new Error('Failed to update customer status.', { cause: error });
    }
  },

  async listLogs() {
    try {
      const [aLogs, iLogs] = await Promise.all([
        db.select().from(adminLogs).orderBy(desc(adminLogs.createdAt)).limit(200),
        db.select().from(inventoryLogs).orderBy(desc(inventoryLogs.createdAt)).limit(200),
      ]);
      return { adminLogs: aLogs, inventoryLogs: iLogs };
    } catch (error) {
      console.error('listLogs error:', error);
      throw new Error('Failed to load audit logs.', { cause: error });
    }
  },
};
