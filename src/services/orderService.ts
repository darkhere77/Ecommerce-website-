import type {
  Address,
  ApiResponse,
  CartItem,
  Order,
  OrderStatus,
  PaymentMethod,
  ShippingMethod,
} from '../types';
import { apiFetch } from './apiClient';
import { paymentService } from './paymentService';
import { DB_KEYS, fail, readStore, writeStore } from './storage';

export const orderService = {
  // Guest cart & wishlist in browser storage (before Google Sign-In merges to PostgreSQL)
  loadGuestCart(): CartItem[] {
    return readStore<CartItem[]>(DB_KEYS.guestCart, []);
  },

  saveGuestCart(items: CartItem[]): void {
    writeStore(DB_KEYS.guestCart, items);
  },

  loadGuestWishlist(): string[] {
    return readStore<string[]>(DB_KEYS.guestWishlist, []);
  },

  saveGuestWishlist(productIds: string[]): void {
    writeStore(DB_KEYS.guestWishlist, productIds);
  },

  async loadServerCart(): Promise<ApiResponse<CartItem[]>> {
    const res = await apiFetch<{ items: CartItem[] }>('/api/cart', { requireAuth: true });
    if (!res.success || !res.data) return fail(res.error || 'Could not load bag.');
    return { success: true, data: res.data.items };
  },

  async upsertServerCartItem(input: {
    productId: string;
    variantId: string;
    quantity: number;
    savedForLater?: boolean;
  }): Promise<ApiResponse<CartItem>> {
    const res = await apiFetch<{ item: CartItem }>('/api/cart', {
      method: 'POST',
      requireAuth: true,
      body: JSON.stringify(input),
    });
    if (!res.success || !res.data) return fail(res.error || 'Could not add item to bag.');
    return { success: true, data: res.data.item };
  },

  async updateServerCartItem(
    itemId: string,
    updates: { quantity?: number; savedForLater?: boolean }
  ): Promise<ApiResponse<{ item?: CartItem; deleted?: boolean }>> {
    return await apiFetch<{ item?: CartItem; deleted?: boolean }>(
      `/api/cart/${encodeURIComponent(itemId)}`,
      {
        method: 'PATCH',
        requireAuth: true,
        body: JSON.stringify(updates),
      }
    );
  },

  async deleteServerCartItem(itemId: string): Promise<ApiResponse<boolean>> {
    const res = await apiFetch<{ deleted: boolean }>(`/api/cart/${encodeURIComponent(itemId)}`, {
      method: 'DELETE',
      requireAuth: true,
    });
    if (!res.success) return fail(res.error || 'Could not remove item.');
    return { success: true, data: true };
  },

  async mergeGuestCartToServer(): Promise<ApiResponse<CartItem[]>> {
    const guestItems = orderService.loadGuestCart();
    if (guestItems.length === 0) {
      return await orderService.loadServerCart();
    }
    const res = await apiFetch<{ items: CartItem[] }>('/api/cart/merge', {
      method: 'POST',
      requireAuth: true,
      body: JSON.stringify({
        items: guestItems.map((g) => ({
          productId: g.productId,
          variantId: g.variantId,
          quantity: g.quantity,
          savedForLater: Boolean(g.savedForLater),
        })),
      }),
    });
    if (res.success && res.data) {
      orderService.saveGuestCart([]);
      return { success: true, data: res.data.items };
    }
    return fail(res.error || 'Could not merge bag.');
  },

  async loadServerWishlist(): Promise<ApiResponse<string[]>> {
    const res = await apiFetch<{ productIds: string[] }>('/api/wishlist', { requireAuth: true });
    if (!res.success || !res.data) return fail(res.error || 'Could not load wishlist.');
    return { success: true, data: res.data.productIds };
  },

  async toggleServerWishlist(productId: string): Promise<ApiResponse<{ wishlisted: boolean }>> {
    return await apiFetch<{ wishlisted: boolean }>('/api/wishlist/toggle', {
      method: 'POST',
      requireAuth: true,
      body: JSON.stringify({ productId }),
    });
  },

  async createPendingOrderAndPayment(input: {
    customerName: string;
    cartItems: CartItem[];
    shippingAddress: Omit<Address, 'id' | 'userId' | 'isDefault'>;
    shippingMethod: ShippingMethod;
    couponCode?: string;
    paymentMethod: PaymentMethod;
  }): Promise<ApiResponse<{ order: Order; paymentId: string }>> {
    const activeItems = input.cartItems.filter((i) => !i.savedForLater && i.quantity > 0);
    if (activeItems.length === 0) {
      return fail('Your cart is empty.');
    }

    return await apiFetch<{ order: Order; paymentId: string }>('/api/orders', {
      method: 'POST',
      requireAuth: true,
      body: JSON.stringify({
        customerName: input.customerName,
        items: activeItems.map((i) => ({
          productId: i.productId,
          variantId: i.variantId,
          quantity: i.quantity,
        })),
        shippingAddress: input.shippingAddress,
        shippingMethod: input.shippingMethod,
        couponCode: input.couponCode,
        paymentMethod: input.paymentMethod,
      }),
    });
  },

  async finalizeOrderPayment(input: {
    orderId: string;
    paymentId: string;
    method: PaymentMethod;
    outcome: 'success' | 'failure' | 'pending';
    failureReason?: string;
  }): Promise<ApiResponse<Order>> {
    // Pass exclusively through isolated paymentService verification boundary
    return await paymentService.verifyPayment(input);
  },

  async getOrdersByUser(_userId: string): Promise<ApiResponse<Order[]>> {
    const res = await apiFetch<{ orders: Order[] }>('/api/orders/my', { requireAuth: true });
    if (!res.success || !res.data) return fail(res.error || 'Could not load orders.');
    return { success: true, data: res.data.orders };
  },

  async getAllOrders(): Promise<ApiResponse<Order[]>> {
    const res = await apiFetch<{ orders: Order[] }>('/api/orders', { requireAuth: true });
    if (!res.success || !res.data) return fail(res.error || 'Could not load orders.');
    return { success: true, data: res.data.orders };
  },

  async updateOrderStatus(
    _actorEmail: string,
    orderId: string,
    status: OrderStatus,
    note?: string
  ): Promise<ApiResponse<Order>> {
    const res = await apiFetch<{ order: Order }>(
      `/api/orders/${encodeURIComponent(orderId)}/status`,
      {
        method: 'PATCH',
        requireAuth: true,
        body: JSON.stringify({ status, note }),
      }
    );
    if (!res.success || !res.data) return fail(res.error || 'Could not update order status.');
    return { success: true, data: res.data.order };
  },

  async requestCancelOrReturn(
    orderId: string,
    _userId: string,
    action: 'cancel' | 'return',
    reason: string
  ): Promise<ApiResponse<Order>> {
    const res = await apiFetch<{ order: Order }>(
      `/api/orders/${encodeURIComponent(orderId)}/cancel-return`,
      {
        method: 'POST',
        requireAuth: true,
        body: JSON.stringify({ action, reason }),
      }
    );
    if (!res.success || !res.data) return fail(res.error || 'Request failed.');
    return { success: true, data: res.data.order };
  },

  async refundOrder(_actorEmail: string, orderId: string): Promise<ApiResponse<Order>> {
    const res = await apiFetch<{ order: Order }>(
      `/api/orders/${encodeURIComponent(orderId)}/refund`,
      {
        method: 'POST',
        requireAuth: true,
      }
    );
    if (!res.success || !res.data) return fail(res.error || 'Refund failed.');
    return { success: true, data: res.data.order };
  },
};
