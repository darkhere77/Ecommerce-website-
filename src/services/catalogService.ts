import type {
  AdminLog,
  ApiResponse,
  Category,
  Coupon,
  InventoryLog,
  Product,
  Review,
} from '../types';
import { apiFetch } from './apiClient';
import { fail } from './storage';

export interface ProductQuery {
  search?: string;
  category?: string;
  brand?: string;
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  inStockOnly?: boolean;
  sort?: 'relevance' | 'price-asc' | 'price-desc' | 'rating' | 'newest';
  page?: number;
  pageSize?: number;
}

export interface ProductQueryResult {
  items: Product[];
  total: number;
  page: number;
  totalPages: number;
  brands: string[];
}

export const catalogService = {
  async getCategories(): Promise<ApiResponse<Category[]>> {
    const res = await apiFetch<{ categories: Category[] }>('/api/categories');
    if (!res.success || !res.data) return fail(res.error || 'Could not load categories.');
    return { success: true, data: res.data.categories };
  },

  async saveCategory(
    _actorEmail: string,
    input: Omit<Category, 'id'> & { id?: string }
  ): Promise<ApiResponse<Category>> {
    const res = await apiFetch<{ category: Category }>('/api/categories', {
      method: 'POST',
      requireAuth: true,
      body: JSON.stringify(input),
    });
    if (!res.success || !res.data) return fail(res.error || 'Could not save category.');
    return { success: true, data: res.data.category };
  },

  async deleteCategory(_actorEmail: string, categoryId: string): Promise<ApiResponse<boolean>> {
    const res = await apiFetch<{ deleted: boolean }>(
      `/api/categories/${encodeURIComponent(categoryId)}`,
      {
        method: 'DELETE',
        requireAuth: true,
      }
    );
    if (!res.success) return fail(res.error || 'Could not delete category.');
    return { success: true, data: true };
  },

  async getAllProducts(): Promise<ApiResponse<Product[]>> {
    const res = await apiFetch<{ products: Product[] }>('/api/products');
    if (!res.success || !res.data) return fail(res.error || 'Could not load products.');
    return { success: true, data: res.data.products };
  },

  async queryProducts(query: ProductQuery = {}): Promise<ApiResponse<ProductQueryResult>> {
    const params = new URLSearchParams();
    if (query.search) params.set('search', query.search);
    if (query.category) params.set('category', query.category);
    if (query.brand) params.set('brand', query.brand);
    if (typeof query.minPrice === 'number') params.set('minPrice', String(query.minPrice));
    if (typeof query.maxPrice === 'number') params.set('maxPrice', String(query.maxPrice));
    if (typeof query.minRating === 'number') params.set('minRating', String(query.minRating));
    if (query.inStockOnly) params.set('inStockOnly', '1');
    if (query.sort) params.set('sort', query.sort);
    if (typeof query.page === 'number') params.set('page', String(query.page));
    if (typeof query.pageSize === 'number') params.set('pageSize', String(query.pageSize));

    return await apiFetch<ProductQueryResult>(`/api/products/query?${params.toString()}`);
  },

  async getProductBySlug(slug: string): Promise<ApiResponse<Product>> {
    const res = await apiFetch<{ product: Product }>(`/api/products/${encodeURIComponent(slug)}`);
    if (!res.success || !res.data) return fail(res.error || 'Product not found.');
    return { success: true, data: res.data.product };
  },

  async getProductReviews(productId: string): Promise<ApiResponse<Review[]>> {
    const res = await apiFetch<{ reviews: Review[] }>(
      `/api/products/${encodeURIComponent(productId)}/reviews`
    );
    if (!res.success || !res.data) return fail(res.error || 'Could not load reviews.');
    return { success: true, data: res.data.reviews };
  },

  async addReview(input: {
    productId: string;
    userId: string;
    userName: string;
    rating: number;
    title: string;
    comment: string;
  }): Promise<ApiResponse<Review>> {
    const res = await apiFetch<{ review: Review }>(
      `/api/products/${encodeURIComponent(input.productId)}/reviews`,
      {
        method: 'POST',
        requireAuth: true,
        body: JSON.stringify({
          rating: input.rating,
          title: input.title,
          comment: input.comment,
        }),
      }
    );
    if (!res.success || !res.data) return fail(res.error || 'Could not submit review.');
    return { success: true, data: res.data.review };
  },

  async saveProduct(
    _actorEmail: string,
    product: Omit<Product, 'id' | 'createdAt' | 'rating' | 'reviewCount'> & {
      id?: string;
    }
  ): Promise<ApiResponse<Product>> {
    const res = await apiFetch<{ product: Product }>('/api/products', {
      method: 'POST',
      requireAuth: true,
      body: JSON.stringify(product),
    });
    if (!res.success || !res.data) return fail(res.error || 'Could not save product.');
    return { success: true, data: res.data.product };
  },

  async deleteProduct(_actorEmail: string, productId: string): Promise<ApiResponse<boolean>> {
    const res = await apiFetch<{ deleted: boolean }>(
      `/api/products/${encodeURIComponent(productId)}`,
      {
        method: 'DELETE',
        requireAuth: true,
      }
    );
    if (!res.success) return fail(res.error || 'Could not delete product.');
    return { success: true, data: true };
  },

  async updateVariantStock(
    _actorEmail: string,
    productId: string,
    variantId: string,
    newStock: number,
    reason = 'Manual inventory adjustment'
  ): Promise<ApiResponse<Product>> {
    const res = await apiFetch<{ product: Product }>(
      `/api/products/${encodeURIComponent(productId)}/variants/${encodeURIComponent(variantId)}/stock`,
      {
        method: 'PATCH',
        requireAuth: true,
        body: JSON.stringify({ stock: newStock, reason }),
      }
    );
    if (!res.success || !res.data) return fail(res.error || 'Stock update failed.');
    return { success: true, data: res.data.product };
  },

  async getCoupons(): Promise<ApiResponse<Coupon[]>> {
    const res = await apiFetch<{ coupons: Coupon[] }>('/api/coupons', {
      requireAuth: true,
    });
    if (!res.success || !res.data) return fail(res.error || 'Could not load coupons.');
    return { success: true, data: res.data.coupons };
  },

  async validateCoupon(
    code: string,
    subtotal: number
  ): Promise<ApiResponse<{ coupon: Coupon; discount: number }>> {
    return await apiFetch<{ coupon: Coupon; discount: number }>('/api/coupons/validate', {
      method: 'POST',
      body: JSON.stringify({ code, subtotal }),
    });
  },

  async saveCoupon(
    _actorEmail: string,
    input: Omit<Coupon, 'id' | 'usedCount'> & { id?: string }
  ): Promise<ApiResponse<Coupon>> {
    const res = await apiFetch<{ coupon: Coupon }>('/api/coupons', {
      method: 'POST',
      requireAuth: true,
      body: JSON.stringify(input),
    });
    if (!res.success || !res.data) return fail(res.error || 'Could not create coupon.');
    return { success: true, data: res.data.coupon };
  },

  async deleteCoupon(_actorEmail: string, couponId: string): Promise<ApiResponse<boolean>> {
    const res = await apiFetch<{ deleted: boolean }>(
      `/api/coupons/${encodeURIComponent(couponId)}`,
      {
        method: 'DELETE',
        requireAuth: true,
      }
    );
    if (!res.success) return fail(res.error || 'Could not delete coupon.');
    return { success: true, data: true };
  },

  async getLogs(): Promise<ApiResponse<{ adminLogs: AdminLog[]; inventoryLogs: InventoryLog[] }>> {
    return await apiFetch<{ adminLogs: AdminLog[]; inventoryLogs: InventoryLog[] }>(
      '/api/admin/logs',
      { requireAuth: true }
    );
  },
};
