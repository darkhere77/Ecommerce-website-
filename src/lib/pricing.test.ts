import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCartTotals,
  evaluateCoupon,
  formatINR,
  getDiscountPercent,
  sanitizeText,
} from './format';
import type { Coupon } from '../types';

const sampleCoupon: Coupon = {
  id: 'c1',
  code: 'WELCOME10',
  type: 'percent',
  value: 10,
  minCartValue: 1000,
  maxDiscount: 2000,
  expiresAt: '2028-01-01T00:00:00.000Z',
  usageLimit: 100,
  usedCount: 5,
  isActive: true,
};

const expiredCoupon: Coupon = {
  ...sampleCoupon,
  id: 'c2',
  code: 'EXPIRED50',
  expiresAt: '2024-01-01T00:00:00.000Z',
};

test('formatINR formats Indian currency cleanly', () => {
  assert.equal(formatINR(14999), '₹14,999');
  assert.equal(formatINR(125000), '₹1,25,000');
});

test('getDiscountPercent computes integer percentage', () => {
  assert.equal(getDiscountPercent(2000, 1500), 25);
  assert.equal(getDiscountPercent(1000, 1000), 0);
});

test('calculateCartTotals applies shipping fee below ₹999 and free shipping at or above ₹999', () => {
  const below = calculateCartTotals({
    items: [{ unitPrice: 800, quantity: 1 }],
  });
  assert.equal(below.subtotal, 800);
  assert.equal(below.shippingFee, 79);
  assert.equal(below.grandTotal, 879);
  assert.equal(below.freeShippingRemaining, 199);

  const above = calculateCartTotals({
    items: [{ unitPrice: 1000, quantity: 1 }],
  });
  assert.equal(above.subtotal, 1000);
  assert.equal(above.shippingFee, 0);
  assert.equal(above.grandTotal, 1000);
  assert.equal(above.freeShippingRemaining, 0);
});

test('calculateCartTotals extracts 18% GST accurately and applies coupon cap', () => {
  const totals = calculateCartTotals({
    items: [{ unitPrice: 11800, quantity: 1 }],
    coupon: sampleCoupon,
    now: new Date('2026-06-01T00:00:00.000Z'),
  });
  // 10% of 11800 = 1180 discount -> net = 10620
  assert.equal(totals.discount, 1180);
  assert.equal(totals.taxableValue + totals.gstAmount, 10620);
  assert.equal(totals.shippingFee, 0);
  assert.equal(totals.grandTotal, 10620);
});

test('evaluateCoupon rejects expired and under-minimum coupons', () => {
  const exp = evaluateCoupon(expiredCoupon, 5000, new Date('2026-06-01T00:00:00.000Z'));
  assert.equal(exp.valid, false);
  assert.match(exp.error || '', /expired/i);

  const low = evaluateCoupon(sampleCoupon, 500, new Date('2026-06-01T00:00:00.000Z'));
  assert.equal(low.valid, false);
  assert.match(low.error || '', /minimum/i);
});

test('sanitizeText strips angle brackets and javascript protocol', () => {
  assert.equal(sanitizeText('<script>alert(1)</script>Hello'), 'scriptalert(1)/scriptHello');
  assert.equal(sanitizeText('  javascript:void(0)  '), 'void(0)');
});
