import type { CartTotals, Coupon, ShippingMethod } from '../types';

export const FREE_SHIPPING_THRESHOLD = 999;
export const STANDARD_SHIPPING_FEE = 79;
export const EXPRESS_SHIPPING_FEE = 199;
export const GST_RATE = 0.18;

/**
 * Formats a numeric value in Indian Rupee (INR) with Indian numbering commas (e.g. ₹14,999).
 */
export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(safe);
}

/**
 * Formats an ISO date string concisely.
 */
export function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

/**
 * Computes discount percentage from MRP and selling price.
 */
export function getDiscountPercent(mrp: number, price: number): number {
  if (mrp <= 0 || price >= mrp) return 0;
  return Math.round(((mrp - price) / mrp) * 100);
}

/**
 * Validates and computes coupon discount for a given subtotal.
 */
export function evaluateCoupon(
  coupon: Coupon | null | undefined,
  subtotal: number,
  now: Date = new Date()
): { valid: boolean; discount: number; error?: string } {
  if (!coupon) {
    return { valid: false, discount: 0, error: 'Coupon code not found.' };
  }
  if (!coupon.isActive) {
    return { valid: false, discount: 0, error: 'This coupon is currently inactive.' };
  }
  if (new Date(coupon.expiresAt).getTime() < now.getTime()) {
    return { valid: false, discount: 0, error: `Coupon ${coupon.code} has expired.` };
  }
  if (coupon.usedCount >= coupon.usageLimit) {
    return { valid: false, discount: 0, error: `Coupon ${coupon.code} usage limit reached.` };
  }
  if (subtotal < coupon.minCartValue) {
    return {
      valid: false,
      discount: 0,
      error: `Minimum cart value of ${formatINR(coupon.minCartValue)} required for ${coupon.code}.`,
    };
  }

  let discount =
    coupon.type === 'percent'
      ? Math.round((subtotal * coupon.value) / 100)
      : Math.round(coupon.value);

  if (coupon.maxDiscount && coupon.maxDiscount > 0) {
    discount = Math.min(discount, coupon.maxDiscount);
  }
  discount = Math.min(discount, subtotal);

  return { valid: true, discount };
}

/**
 * Pure calculation for Cart & Checkout totals.
 * Product prices in India are GST-inclusive (18% GST extracted cleanly for invoice transparency),
 * and shipping is free above ₹999 for standard delivery (else ₹79; express is ₹199).
 */
export function calculateCartTotals(params: {
  items: Array<{ unitPrice: number; quantity: number }>;
  coupon?: Coupon | null;
  shippingMethod?: ShippingMethod;
  now?: Date;
}): CartTotals {
  const subtotal = params.items.reduce(
    (sum, item) => sum + Math.max(0, item.unitPrice) * Math.max(0, item.quantity),
    0
  );

  let discount = 0;
  if (params.coupon && subtotal > 0) {
    const evalRes = evaluateCoupon(params.coupon, subtotal, params.now);
    if (evalRes.valid) {
      discount = evalRes.discount;
    }
  }

  const netMerchandise = Math.max(0, subtotal - discount);
  // 18% GST included in MRP/selling price: Base = Net / 1.18, GST = Net - Base
  const taxableValue = Math.round(netMerchandise / (1 + GST_RATE));
  const gstAmount = Math.max(0, netMerchandise - taxableValue);

  let shippingFee = 0;
  if (subtotal > 0) {
    if (params.shippingMethod === 'express') {
      shippingFee = EXPRESS_SHIPPING_FEE;
    } else {
      shippingFee = netMerchandise >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
    }
  }

  const grandTotal = netMerchandise + shippingFee;
  const freeShippingRemaining = Math.max(0, FREE_SHIPPING_THRESHOLD - netMerchandise);

  return {
    subtotal,
    discount,
    taxableValue,
    gstAmount,
    shippingFee,
    grandTotal,
    freeShippingRemaining,
  };
}

/**
 * Strips potentially unsafe HTML tags/control characters from plain-text inputs.
 */
export function sanitizeText(input: string): string {
  return input
    .replace(/[<>]/g, '')
    .replace(/javascript:/gi, '')
    .trim();
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export function isSafeImageUrl(url: string | undefined | null): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/src/assets/') || trimmed.startsWith('/assets/')) {
    return !trimmed.includes('..');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
