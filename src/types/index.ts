export type UserRole = 'customer' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  isBlocked: boolean;
  createdAt: string;
  avatarInitials: string;
}

export interface Address {
  id: string;
  userId: string;
  label: 'Home' | 'Work' | 'Other';
  fullName: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pinCode: string;
  isDefault: boolean;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  productCount?: number;
}

export interface Variant {
  id: string;
  name: string;
  colorName: string;
  colorHex: string;
  size?: string;
  sku: string;
  priceDelta: number;
  stock: number;
}

export interface Review {
  id: string;
  productId: string;
  userId: string;
  userName: string;
  rating: number;
  title: string;
  comment: string;
  verifiedPurchase: boolean;
  createdAt: string;
}

export interface Product {
  id: string;
  slug: string;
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
  variants: Variant[];
  specs: Record<string, string>;
  rating: number;
  reviewCount: number;
  isFeatured: boolean;
  isTrending: boolean;
  isNewArrival: boolean;
  createdAt: string;
}

export interface CartItem {
  id: string;
  productId: string;
  variantId: string;
  quantity: number;
  savedForLater?: boolean;
}

export interface Wishlist {
  userId: string;
  productIds: string[];
}

export type OrderStatus =
  | 'Placed'
  | 'Packed'
  | 'Shipped'
  | 'Out for delivery'
  | 'Delivered'
  | 'Cancelled'
  | 'Return Requested'
  | 'Refunded';

export type PaymentMethod = 'UPI' | 'Card' | 'NetBanking' | 'Wallet' | 'COD';

export type PaymentStatus = 'Pending' | 'Authorized' | 'Paid' | 'Failed' | 'Refunded';

export interface Payment {
  id: string;
  orderId: string;
  gatewayOrderId: string;
  gatewayPaymentId?: string;
  method: PaymentMethod;
  amount: number;
  status: PaymentStatus;
  failureReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface OrderItem {
  productId: string;
  productSlug: string;
  productName: string;
  variantId: string;
  variantName: string;
  sku: string;
  image: string;
  unitPrice: number;
  quantity: number;
}

export type ShippingMethod = 'standard' | 'express';

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  items: OrderItem[];
  shippingAddress: Omit<Address, 'id' | 'userId' | 'isDefault'>;
  shippingMethod: ShippingMethod;
  couponCode?: string;
  subtotal: number;
  discount: number;
  gstAmount: number;
  shippingFee: number;
  grandTotal: number;
  status: OrderStatus;
  paymentId: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  trackingTimeline: Array<{
    status: OrderStatus;
    timestamp: string;
    note: string;
  }>;
  createdAt: string;
  updatedAt: string;
}

export interface Coupon {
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
}

export interface InventoryLog {
  id: string;
  productId: string;
  productName: string;
  variantId: string;
  variantName: string;
  previousStock: number;
  newStock: number;
  reason: string;
  actorEmail: string;
  createdAt: string;
}

export interface AdminLog {
  id: string;
  actorEmail: string;
  action: string;
  targetType: 'Product' | 'Category' | 'Order' | 'Customer' | 'Coupon' | 'Inventory';
  targetId: string;
  details: string;
  createdAt: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface CartTotals {
  subtotal: number;
  discount: number;
  taxableValue: number;
  gstAmount: number;
  shippingFee: number;
  grandTotal: number;
  freeShippingRemaining: number;
}
