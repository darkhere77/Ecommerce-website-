import type { ApiResponse, Order, PaymentMethod } from '../types';
import { apiFetch } from './apiClient';
import { fail } from './storage';

/**
 * Isolated Razorpay-style Payment Gateway Service.
 * Orders MUST pass through `verifyPayment` on the backend before being marked Paid.
 */
export const paymentService = {
  async verifyPayment(input: {
    orderId: string;
    paymentId: string;
    outcome: 'success' | 'failure' | 'pending';
    method: PaymentMethod;
    failureReason?: string;
  }): Promise<ApiResponse<Order>> {
    const res = await apiFetch<{ order: Order }>('/api/payments/verify', {
      method: 'POST',
      requireAuth: true,
      body: JSON.stringify(input),
    });
    if (!res.success || !res.data) {
      return fail(res.error || 'Payment verification failed.');
    }
    return { success: true, data: res.data.order };
  },
};
