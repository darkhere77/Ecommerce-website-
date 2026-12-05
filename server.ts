import express, { type NextFunction, type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { z } from 'zod';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';
import { AI_CONFIG } from './src/lib/aiConfig.ts';
import { isSafeImageUrl, sanitizeText } from './src/lib/format.ts';
import { requireAdmin, requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import { getAllUsersFromDb, updateUserProfileInDb } from './src/db/users.ts';
import { storeRepo } from './src/db/storeRepo.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const app = express();
const isProduction = process.env.NODE_ENV === 'production';

app.set('trust proxy', 1);
app.set('env', isProduction ? 'production' : 'development');
app.disable('x-powered-by');

function parseAllowedOrigins(): Set<string> {
  const allowed = new Set<string>();
  const candidates = [
    process.env.APP_URL,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined,
    ...(process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',') : []),
  ];
  for (const raw of candidates) {
    if (!raw || raw.startsWith('MY_')) continue;
    try {
      const parsed = new URL(raw.trim());
      allowed.add(parsed.origin);
    } catch {
      // ignore invalid URL entry
    }
  }
  if (!isProduction) {
    allowed.add('http://localhost:3000');
    allowed.add('http://127.0.0.1:3000');
    allowed.add('http://localhost:5173');
  }
  return allowed;
}

const ALLOWED_ORIGINS = parseAllowedOrigins();

function isOriginAllowed(origin: string | undefined, hostHeader: string | undefined): boolean {
  if (!origin) return true;
  if (ALLOWED_ORIGINS.has(origin)) return true;
  if (hostHeader) {
    if (origin === `https://${hostHeader}` || origin === `http://${hostHeader}`) {
      return true;
    }
  }
  return false;
}

// Security headers (iframe-safe for preview, strict origin & privacy defaults)
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  res.setHeader('X-DNS-Prefetch-Control', 'off');
  if (req.secure || req.headers['x-forwarded-proto'] === 'https') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
});

// Strict CORS guard for /api/* (no wildcard on authenticated routes)
app.use('/api', (req, res, next) => {
  const origin = req.headers.origin;
  const host = req.headers.host;

  if (origin) {
    if (!isOriginAllowed(origin, host)) {
      return res.status(403).json({ error: 'Origin not allowed by CORS policy.' });
    }
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Max-Age', '600');
  }

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  // Prevent browser/proxy caching of authenticated or sensitive API responses
  if (
    req.path.startsWith('/users') ||
    req.path.startsWith('/addresses') ||
    req.path.startsWith('/cart') ||
    req.path.startsWith('/wishlist') ||
    req.path.startsWith('/orders') ||
    req.path.startsWith('/payments') ||
    req.path.startsWith('/coupons') ||
    req.path.startsWith('/admin') ||
    req.path.startsWith('/ai')
  ) {
    res.setHeader('Cache-Control', 'no-store');
  }

  return next();
});

// Memory-bounded sliding-window rate limiter
function createRateLimiter(options: { windowMs: number; max: number; keyPrefix: string }) {
  const hits = new Map<string, { count: number; resetAt: number }>();

  const timer = setInterval(() => {
    const now = Date.now();
    for (const [k, v] of hits.entries()) {
      if (v.resetAt <= now) hits.delete(k);
    }
  }, options.windowMs);
  timer.unref?.();

  return (req: Request, res: Response, next: NextFunction) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const key = `${options.keyPrefix}:${ip}`;
    const now = Date.now();
    const current = hits.get(key);

    if (!current || current.resetAt <= now) {
      hits.set(key, { count: 1, resetAt: now + options.windowMs });
      res.setHeader('X-RateLimit-Limit', String(options.max));
      res.setHeader('X-RateLimit-Remaining', String(options.max - 1));
      return next();
    }

    current.count += 1;
    const remaining = Math.max(0, options.max - current.count);
    res.setHeader('X-RateLimit-Limit', String(options.max));
    res.setHeader('X-RateLimit-Remaining', String(remaining));

    if (current.count > options.max) {
      const retryAfterSec = Math.max(1, Math.ceil((current.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      return res.status(429).json({ error: 'Too many requests. Please wait a moment and try again.' });
    }

    return next();
  };
}

const generalApiLimiter = createRateLimiter({ windowMs: 60_000, max: 120, keyPrefix: 'api' });
const strictMutationLimiter = createRateLimiter({
  windowMs: 60_000,
  max: 25,
  keyPrefix: 'strict',
});

app.use('/api', generalApiLimiter);
app.use('/api/ai', strictMutationLimiter);
app.use('/api/coupons/validate', strictMutationLimiter);
app.use('/api/orders', strictMutationLimiter);
app.use('/api/payments', strictMutationLimiter);
app.use('/api/users', strictMutationLimiter);

app.use(express.json({ limit: '256kb' }));

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// ---------------- DTO SERIALIZERS ----------------
function toUserDto(u: {
  uid: string;
  name: string;
  email: string;
  phone: string;
  role: 'customer' | 'admin';
  isBlocked: boolean;
  avatarInitials: string;
  createdAt: Date;
}) {
  return {
    id: u.uid,
    name: u.name,
    email: u.email,
    phone: u.phone,
    role: u.role,
    isBlocked: u.isBlocked,
    avatarInitials: u.avatarInitials,
    createdAt: u.createdAt.toISOString(),
  };
}

function toAddressDto(a: {
  id: number;
  userUid: string;
  label: 'Home' | 'Work' | 'Other';
  fullName: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  pinCode: string;
  isDefault: boolean;
}) {
  return {
    id: String(a.id),
    userId: a.userUid,
    label: a.label,
    fullName: a.fullName,
    phone: a.phone,
    line1: a.line1,
    line2: a.line2 ?? undefined,
    city: a.city,
    state: a.state,
    pinCode: a.pinCode,
    isDefault: a.isDefault,
  };
}

function toProductDto(p: {
  id: string;
  slug: string;
  name: string;
  seoTitle: string | null;
  brand: string;
  categoryId: string;
  categoryName: string;
  tagline: string;
  description: string;
  basePrice: number;
  mrp: number;
  images: string[];
  variants: Array<{
    id: string;
    name: string;
    colorName: string;
    colorHex: string;
    size?: string;
    sku: string;
    priceDelta: number;
    stock: number;
  }>;
  specs: Record<string, string>;
  rating: number;
  reviewCount: number;
  isFeatured: boolean;
  isTrending: boolean;
  isNewArrival: boolean;
  createdAt: Date;
}) {
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    seoTitle: p.seoTitle ?? undefined,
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
    createdAt: p.createdAt.toISOString(),
  };
}

function toOrderDto(o: {
  id: string;
  orderNumber: string;
  userUid: string;
  customerName: string;
  customerEmail: string;
  shippingAddress: {
    label: 'Home' | 'Work' | 'Other';
    fullName: string;
    phone: string;
    line1: string;
    line2?: string;
    city: string;
    state: string;
    pinCode: string;
  };
  shippingMethod: 'standard' | 'express';
  couponCode: string | null;
  subtotal: number;
  discount: number;
  gstAmount: number;
  shippingFee: number;
  grandTotal: number;
  status: string;
  paymentId: string;
  paymentMethod: string;
  paymentStatus: string;
  trackingTimeline: Array<{ status: string; timestamp: string; note: string }>;
  createdAt: Date;
  updatedAt: Date;
  items: Array<{
    productId: string | null;
    productSlug: string;
    productName: string;
    variantId: string;
    variantName: string;
    sku: string;
    image: string;
    unitPrice: number;
    quantity: number;
  }>;
}) {
  return {
    id: o.id,
    orderNumber: o.orderNumber,
    userId: o.userUid,
    customerName: o.customerName,
    customerEmail: o.customerEmail,
    items: o.items.map((it) => ({
      productId: it.productId || '',
      productSlug: it.productSlug,
      productName: it.productName,
      variantId: it.variantId,
      variantName: it.variantName,
      sku: it.sku,
      image: it.image,
      unitPrice: it.unitPrice,
      quantity: it.quantity,
    })),
    shippingAddress: o.shippingAddress,
    shippingMethod: o.shippingMethod,
    couponCode: o.couponCode ?? undefined,
    subtotal: o.subtotal,
    discount: o.discount,
    gstAmount: o.gstAmount,
    shippingFee: o.shippingFee,
    grandTotal: o.grandTotal,
    status: o.status,
    paymentId: o.paymentId,
    paymentMethod: o.paymentMethod,
    paymentStatus: o.paymentStatus,
    trackingTimeline: o.trackingTimeline,
    createdAt: o.createdAt.toISOString(),
    updatedAt: o.updatedAt.toISOString(),
  };
}

// ---------------- ZOD VALIDATION SCHEMAS ----------------
const safeImageSchema = z
  .string()
  .trim()
  .min(1, 'Image URL is required.')
  .max(500)
  .refine((val) => isSafeImageUrl(val), 'Image URL must use http(s) or a bundled asset path.');

const profilePatchSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(80),
  phone: z
    .string()
    .trim()
    .refine(
      (val) => val === '' || /^[6-9]\d{9}$/.test(val),
      'Enter a valid 10-digit Indian mobile number.'
    ),
});

const categorySaveSchema = z.object({
  id: z.string().trim().max(80).optional(),
  name: z.string().trim().min(2, 'Category name must be at least 2 characters.').max(60),
  slug: z.string().trim().max(80).optional(),
  description: z.string().trim().max(400).default(''),
  image: safeImageSchema,
});

const variantSchema = z.object({
  id: z.string().trim().min(1).max(80),
  name: z.string().trim().min(1).max(80),
  colorName: z.string().trim().min(1).max(60),
  colorHex: z.string().trim().regex(/^#[0-9a-fA-F]{3,8}$/, 'Invalid color hex.'),
  size: z.string().trim().max(30).optional(),
  sku: z.string().trim().min(2).max(60),
  priceDelta: z.number().int().min(-50000).max(200000),
  stock: z.number().int().min(0).max(100000),
});

const productSaveSchema = z.object({
  id: z.string().trim().max(80).optional(),
  slug: z.string().trim().max(120).optional(),
  name: z.string().trim().min(3, 'Product name must be at least 3 characters.').max(120),
  seoTitle: z.string().trim().max(120).optional(),
  brand: z.string().trim().min(1, 'Brand is required.').max(60),
  categoryId: z.string().trim().min(1).max(80),
  categoryName: z.string().trim().min(1).max(60),
  tagline: z.string().trim().min(2).max(240),
  description: z.string().trim().min(5).max(3000),
  basePrice: z.number().int().min(1, 'Selling price must be positive.').max(10000000),
  mrp: z.number().int().min(1, 'MRP must be positive.').max(10000000),
  images: z.array(safeImageSchema).min(1).max(8),
  variants: z.array(variantSchema).min(1).max(15),
  specs: z.record(z.string().max(60), z.string().max(240)).default({}),
  isFeatured: z.boolean().optional(),
  isTrending: z.boolean().optional(),
  isNewArrival: z.boolean().optional(),
});

const stockUpdateSchema = z.object({
  stock: z.number().int().min(0, 'Stock cannot be negative.').max(100000),
  reason: z.string().trim().max(200).optional(),
});

const reviewCreateSchema = z.object({
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().min(3, 'Review title must be at least 3 characters.').max(120),
  comment: z.string().trim().min(10, 'Review comment must be at least 10 characters.').max(1200),
});

const cartUpsertSchema = z.object({
  productId: z.string().trim().min(1).max(80),
  variantId: z.string().trim().min(1).max(80),
  quantity: z.number().int().min(1).max(25),
  savedForLater: z.boolean().optional(),
});

const cartPatchSchema = z
  .object({
    quantity: z.number().int().min(0).max(25).optional(),
    savedForLater: z.boolean().optional(),
  })
  .refine((v) => v.quantity !== undefined || v.savedForLater !== undefined, {
    message: 'No cart updates provided.',
  });

const cartMergeSchema = z.object({
  items: z.array(cartUpsertSchema).max(50),
});

const wishlistToggleSchema = z.object({
  productId: z.string().trim().min(1).max(80),
});

const addressSaveSchema = z.object({
  id: z.number().int().positive().optional(),
  label: z.enum(['Home', 'Work', 'Other']),
  fullName: z.string().trim().min(2, 'Recipient name is required.').max(100),
  phone: z.string().trim().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian phone number.'),
  line1: z.string().trim().min(5, 'Street address is required.').max(200),
  line2: z.string().trim().max(200).optional(),
  city: z.string().trim().min(2, 'City is required.').max(80),
  state: z.string().trim().min(2, 'State is required.').max(80),
  pinCode: z.string().trim().regex(/^\d{6}$/, 'Enter a valid 6-digit Indian PIN code.'),
  isDefault: z.boolean().optional(),
});

const couponValidateSchema = z.object({
  code: z.string().trim().min(1, 'Coupon code is required.').max(40),
  subtotal: z.number().min(0).max(10000000),
});

const couponCreateSchema = z.object({
  code: z.string().trim().min(3, 'Coupon code must be at least 3 characters.').max(32),
  type: z.enum(['percent', 'flat']),
  value: z.number().int().min(1).max(100000),
  minCartValue: z.number().int().min(0).max(1000000),
  maxDiscount: z.number().int().min(1).max(100000).optional(),
  expiresAt: z.string().refine((s) => !Number.isNaN(Date.parse(s)), 'Invalid expiration date.'),
  usageLimit: z.number().int().min(1).max(100000),
});

const createOrderSchema = z.object({
  customerName: z.string().trim().min(2).max(100),
  items: z
    .array(
      z.object({
        productId: z.string().trim().min(1).max(80),
        variantId: z.string().trim().min(1).max(80),
        quantity: z.number().int().min(1).max(25),
      })
    )
    .min(1, 'Order must contain at least one item.')
    .max(50),
  shippingAddress: addressSaveSchema.omit({ id: true, isDefault: true }),
  shippingMethod: z.enum(['standard', 'express']),
  couponCode: z.string().trim().max(40).optional(),
  paymentMethod: z.enum(['UPI', 'Card', 'NetBanking', 'Wallet', 'COD']),
});

const verifyPaymentSchema = z.object({
  orderId: z.string().trim().min(1).max(80),
  paymentId: z.string().trim().min(1).max(80),
  method: z.enum(['UPI', 'Card', 'NetBanking', 'Wallet', 'COD']),
  outcome: z.enum(['success', 'failure', 'pending']),
  failureReason: z.string().trim().max(240).optional(),
});

const cancelReturnSchema = z.object({
  action: z.enum(['cancel', 'return']),
  reason: z.string().trim().max(300).optional(),
});

const orderStatusSchema = z.object({
  status: z.enum([
    'Placed',
    'Packed',
    'Shipped',
    'Out for delivery',
    'Delivered',
    'Cancelled',
    'Return Requested',
    'Refunded',
  ]),
  note: z.string().trim().max(300).optional(),
});

const aiChatSchema = z.object({
  message: z.string().trim().min(1, 'Message is required.').max(1000),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'model']),
        text: z.string().max(1500),
      })
    )
    .max(8)
    .optional()
    .default([]),
});

const aiGenDescSchema = z.object({
  name: z.string().trim().min(2, 'Product name is required.').max(120),
  category: z.string().trim().max(60).optional(),
  brand: z.string().trim().max(60).optional(),
  specs: z.record(z.string().max(60), z.string().max(200)).optional(),
});

// ---------------- USER & PROFILE ROUTES ----------------
app.get('/api/users/me', requireAuth, async (req: AuthRequest, res) => {
  return res.json({ user: toUserDto(req.dbUser!) });
});

app.patch('/api/users/me', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const parsed = profilePatchSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid profile details.' });
    }
    const cleanName = sanitizeText(parsed.data.name);
    if (cleanName.length < 2) {
      return res.status(400).json({ error: 'Name must be at least 2 characters.' });
    }
    const updated = await updateUserProfileInDb(req.dbUser!.uid, cleanName, parsed.data.phone);
    if (!updated) return res.status(404).json({ error: 'User record not found.' });
    return res.json({ user: toUserDto(updated) });
  } catch (err) {
    return next(err);
  }
});

app.get('/api/users', requireAuth, requireAdmin, async (_req: AuthRequest, res, next) => {
  try {
    const all = await getAllUsersFromDb();
    return res.json({ users: all.map(toUserDto) });
  } catch (err) {
    return next(err);
  }
});

app.patch('/api/users/:uid/block', requireAuth, requireAdmin, async (req: AuthRequest, res, next) => {
  try {
    const result = await storeRepo.toggleBlockUser(req.dbUser!.email, String(req.params.uid));
    if ('error' in result) {
      return res.status(400).json({ error: result.error });
    }
    return res.json({ user: toUserDto(result.user) });
  } catch (err) {
    return next(err);
  }
});

// ---------------- ADDRESSES ROUTES ----------------
app.get('/api/addresses', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const rows = await storeRepo.getUserAddresses(req.dbUser!.uid);
    return res.json({ addresses: rows.map(toAddressDto) });
  } catch (err) {
    return next(err);
  }
});

app.post('/api/addresses', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const body = {
      ...req.body,
      id: req.body?.id !== undefined ? Number(req.body.id) : undefined,
    };
    const parsed = addressSaveSchema.safeParse(body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid address.' });
    }
    const saved = await storeRepo.saveUserAddress(req.dbUser!.uid, parsed.data);
    if (!saved) return res.status(404).json({ error: 'Address not found.' });
    return res.status(parsed.data.id ? 200 : 201).json({ address: toAddressDto(saved) });
  } catch (err) {
    return next(err);
  }
});

app.delete('/api/addresses/:id', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const idNum = Number(req.params.id);
    if (!Number.isInteger(idNum) || idNum <= 0) {
      return res.status(400).json({ error: 'Invalid address ID.' });
    }
    const deleted = await storeRepo.deleteUserAddress(req.dbUser!.uid, idNum);
    if (!deleted) return res.status(404).json({ error: 'Address not found.' });
    return res.json({ deleted: true });
  } catch (err) {
    return next(err);
  }
});

// ---------------- CATEGORIES ROUTES ----------------
app.get('/api/categories', async (_req, res, next) => {
  try {
    const cats = await storeRepo.listCategories();
    return res.json({ categories: cats });
  } catch (err) {
    return next(err);
  }
});

app.post('/api/categories', requireAuth, requireAdmin, async (req: AuthRequest, res, next) => {
  try {
    const parsed = categorySaveSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid category.' });
    }
    const saved = await storeRepo.saveCategory(req.dbUser!.email, parsed.data);
    if (!saved) return res.status(404).json({ error: 'Category not found.' });
    return res.status(parsed.data.id ? 200 : 201).json({ category: saved });
  } catch (err) {
    return next(err);
  }
});

app.delete('/api/categories/:id', requireAuth, requireAdmin, async (req: AuthRequest, res, next) => {
  try {
    const ok = await storeRepo.deleteCategory(req.dbUser!.email, String(req.params.id));
    if (!ok) return res.status(404).json({ error: 'Category not found.' });
    return res.json({ deleted: true });
  } catch (err) {
    return res.status(409).json({
      error: 'Cannot delete a category while products are assigned to it.',
    });
  }
});

// ---------------- PRODUCTS & REVIEWS ROUTES ----------------
app.get('/api/products', async (_req, res, next) => {
  try {
    const rows = await storeRepo.listAllProducts();
    return res.json({ products: rows.map(toProductDto) });
  } catch (err) {
    return next(err);
  }
});

app.get('/api/products/query', async (req, res, next) => {
  try {
    const all = (await storeRepo.listAllProducts()).map(toProductDto);
    const brands = Array.from(new Set(all.map((p) => p.brand))).sort();

    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : 'all';
    const brand = typeof req.query.brand === 'string' ? req.query.brand.trim() : 'all';
    const minPrice = Number(req.query.minPrice);
    const maxPrice = Number(req.query.maxPrice);
    const minRating = Number(req.query.minRating);
    const inStockOnly = req.query.inStockOnly === '1' || req.query.inStockOnly === 'true';
    const sort = typeof req.query.sort === 'string' ? req.query.sort : 'relevance';
    const rawPage = Number(req.query.page);
    const rawPageSize = Number(req.query.pageSize);

    let filtered = [...all];
    if (search) {
      filtered = filtered.filter(
        (p) =>
          p.name.toLowerCase().includes(search) ||
          p.brand.toLowerCase().includes(search) ||
          p.categoryName.toLowerCase().includes(search) ||
          p.tagline.toLowerCase().includes(search)
      );
    }
    if (category && category !== 'all') {
      const catLower = category.toLowerCase();
      filtered = filtered.filter(
        (p) => p.categoryName.toLowerCase() === catLower || p.categoryId.toLowerCase() === catLower
      );
    }
    if (brand && brand !== 'all') {
      filtered = filtered.filter((p) => p.brand === brand);
    }
    if (Number.isFinite(minPrice) && minPrice > 0) {
      filtered = filtered.filter((p) => p.basePrice >= minPrice);
    }
    if (Number.isFinite(maxPrice) && maxPrice > 0) {
      filtered = filtered.filter((p) => p.basePrice <= maxPrice);
    }
    if (Number.isFinite(minRating) && minRating > 0) {
      filtered = filtered.filter((p) => p.rating >= minRating);
    }
    if (inStockOnly) {
      filtered = filtered.filter((p) => p.variants.some((v) => v.stock > 0));
    }

    switch (sort) {
      case 'price-asc':
        filtered.sort((a, b) => a.basePrice - b.basePrice);
        break;
      case 'price-desc':
        filtered.sort((a, b) => b.basePrice - a.basePrice);
        break;
      case 'rating':
        filtered.sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
        break;
      case 'newest':
        filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        break;
      default:
        filtered.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured) || b.rating - a.rating);
    }

    const pageSize =
      Number.isFinite(rawPageSize) && rawPageSize >= 1 && rawPageSize <= 50 ? Math.floor(rawPageSize) : 12;
    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const page = Number.isFinite(rawPage)
      ? Math.min(Math.max(1, Math.floor(rawPage)), totalPages)
      : 1;
    const start = (page - 1) * pageSize;

    return res.json({
      items: filtered.slice(start, start + pageSize),
      total,
      page,
      totalPages,
      brands,
    });
  } catch (err) {
    return next(err);
  }
});

app.get('/api/products/:slug', async (req, res, next) => {
  try {
    const prod = await storeRepo.getProductBySlug(String(req.params.slug));
    if (!prod) return res.status(404).json({ error: 'Product not found.' });
    return res.json({ product: toProductDto(prod) });
  } catch (err) {
    return next(err);
  }
});

app.post('/api/products', requireAuth, requireAdmin, async (req: AuthRequest, res, next) => {
  try {
    const parsed = productSaveSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid product payload.' });
    }
    const saved = await storeRepo.saveProduct(req.dbUser!.email, parsed.data);
    if (!saved) return res.status(404).json({ error: 'Product not found.' });
    return res.status(parsed.data.id ? 200 : 201).json({ product: toProductDto(saved) });
  } catch (err) {
    return next(err);
  }
});

app.delete('/api/products/:id', requireAuth, requireAdmin, async (req: AuthRequest, res, next) => {
  try {
    const ok = await storeRepo.deleteProduct(req.dbUser!.email, String(req.params.id));
    if (!ok) return res.status(404).json({ error: 'Product not found.' });
    return res.json({ deleted: true });
  } catch (err) {
    return next(err);
  }
});

app.patch(
  '/api/products/:productId/variants/:variantId/stock',
  requireAuth,
  requireAdmin,
  async (req: AuthRequest, res, next) => {
    try {
      const parsed = stockUpdateSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid stock value.' });
      }
      const result = await storeRepo.updateVariantStock(
        req.dbUser!.email,
        String(req.params.productId),
        String(req.params.variantId),
        parsed.data.stock,
        parsed.data.reason
      );
      if ('error' in result) {
        return res.status(404).json({ error: result.error });
      }
      return res.json({ product: toProductDto(result.product) });
    } catch (err) {
      return next(err);
    }
  }
);

app.get('/api/products/:productId/reviews', async (req, res, next) => {
  try {
    const rows = await storeRepo.getProductReviews(String(req.params.productId));
    return res.json({
      reviews: rows.map((r) => ({
        id: r.id,
        productId: r.productId,
        userId: r.userUid,
        userName: r.userName,
        rating: r.rating,
        title: r.title,
        comment: r.comment,
        verifiedPurchase: r.verifiedPurchase,
        createdAt: r.createdAt.toISOString(),
      })),
    });
  } catch (err) {
    return next(err);
  }
});

app.post('/api/products/:productId/reviews', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const parsed = reviewCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid review.' });
    }
    const result = await storeRepo.createReview({
      productId: String(req.params.productId),
      userUid: req.dbUser!.uid,
      userName: req.dbUser!.name,
      rating: parsed.data.rating,
      title: parsed.data.title,
      comment: parsed.data.comment,
    });
    if ('error' in result) {
      return res.status(404).json({ error: result.error });
    }
    const r = result.review;
    return res.status(201).json({
      review: {
        id: r.id,
        productId: r.productId,
        userId: r.userUid,
        userName: r.userName,
        rating: r.rating,
        title: r.title,
        comment: r.comment,
        verifiedPurchase: r.verifiedPurchase,
        createdAt: r.createdAt.toISOString(),
      },
    });
  } catch (err) {
    return next(err);
  }
});

// ---------------- CART CRUD ROUTES ----------------
app.get('/api/cart', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const rows = await storeRepo.getUserCart(req.dbUser!.uid);
    return res.json({
      items: rows.map((r) => ({
        id: String(r.id),
        productId: r.productId,
        variantId: r.variantId,
        quantity: r.quantity,
        savedForLater: r.savedForLater,
      })),
    });
  } catch (err) {
    return next(err);
  }
});

app.post('/api/cart', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const parsed = cartUpsertSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid cart item.' });
    }
    const result = await storeRepo.upsertCartItem(req.dbUser!.uid, parsed.data);
    if ('error' in result) {
      return res.status(400).json({ error: result.error });
    }
    const r = result.item;
    return res.status(201).json({
      item: {
        id: String(r.id),
        productId: r.productId,
        variantId: r.variantId,
        quantity: r.quantity,
        savedForLater: r.savedForLater,
      },
    });
  } catch (err) {
    return next(err);
  }
});

app.post('/api/cart/merge', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const parsed = cartMergeSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid cart merge payload.' });
    }
    const rows = await storeRepo.mergeUserCart(req.dbUser!.uid, parsed.data.items);
    return res.json({
      items: rows.map((r) => ({
        id: String(r.id),
        productId: r.productId,
        variantId: r.variantId,
        quantity: r.quantity,
        savedForLater: r.savedForLater,
      })),
    });
  } catch (err) {
    return next(err);
  }
});

app.patch('/api/cart/:id', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const cartId = Number(req.params.id);
    if (!Number.isInteger(cartId) || cartId <= 0) {
      return res.status(400).json({ error: 'Invalid cart item ID.' });
    }
    const parsed = cartPatchSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid cart update.' });
    }
    const result = await storeRepo.updateCartItem(req.dbUser!.uid, cartId, parsed.data);
    if ('error' in result) {
      return res.status(404).json({ error: result.error });
    }
    if ('deleted' in result) {
      return res.json({ deleted: true });
    }
    const r = result.item;
    return res.json({
      item: {
        id: String(r.id),
        productId: r.productId,
        variantId: r.variantId,
        quantity: r.quantity,
        savedForLater: r.savedForLater,
      },
    });
  } catch (err) {
    return next(err);
  }
});

app.delete('/api/cart/:id', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const cartId = Number(req.params.id);
    if (!Number.isInteger(cartId) || cartId <= 0) {
      return res.status(400).json({ error: 'Invalid cart item ID.' });
    }
    const deleted = await storeRepo.deleteCartItem(req.dbUser!.uid, cartId);
    if (!deleted) return res.status(404).json({ error: 'Cart item not found.' });
    return res.json({ deleted: true });
  } catch (err) {
    return next(err);
  }
});

// ---------------- WISHLIST ROUTES ----------------
app.get('/api/wishlist', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const productIds = await storeRepo.getUserWishlist(req.dbUser!.uid);
    return res.json({ productIds });
  } catch (err) {
    return next(err);
  }
});

app.post('/api/wishlist/toggle', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const parsed = wishlistToggleSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid product ID.' });
    }
    const result = await storeRepo.toggleWishlist(req.dbUser!.uid, parsed.data.productId);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
});

// ---------------- COUPONS ROUTES ----------------
app.post('/api/coupons/validate', async (req, res, next) => {
  try {
    const parsed = couponValidateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid coupon payload.' });
    }
    const result = await storeRepo.validateCoupon(parsed.data.code, parsed.data.subtotal);
    if (!result.valid) {
      return res.status(400).json({ error: result.error });
    }
    return res.json({ coupon: result.coupon, discount: result.discount });
  } catch (err) {
    return next(err);
  }
});

app.get('/api/coupons', requireAuth, requireAdmin, async (_req: AuthRequest, res, next) => {
  try {
    const rows = await storeRepo.listCoupons();
    return res.json({
      coupons: rows.map((c) => ({
        id: c.id,
        code: c.code,
        type: c.type,
        value: c.value,
        minCartValue: c.minCartValue,
        maxDiscount: c.maxDiscount ?? undefined,
        expiresAt: c.expiresAt.toISOString(),
        usageLimit: c.usageLimit,
        usedCount: c.usedCount,
        isActive: c.isActive,
      })),
    });
  } catch (err) {
    return next(err);
  }
});

app.post('/api/coupons', requireAuth, requireAdmin, async (req: AuthRequest, res, next) => {
  try {
    const parsed = couponCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid coupon details.' });
    }
    const result = await storeRepo.saveCoupon(req.dbUser!.email, parsed.data);
    if ('error' in result) {
      return res.status(400).json({ error: result.error });
    }
    const c = result.coupon;
    return res.status(201).json({
      coupon: {
        id: c.id,
        code: c.code,
        type: c.type,
        value: c.value,
        minCartValue: c.minCartValue,
        maxDiscount: c.maxDiscount ?? undefined,
        expiresAt: c.expiresAt.toISOString(),
        usageLimit: c.usageLimit,
        usedCount: c.usedCount,
        isActive: c.isActive,
      },
    });
  } catch (err) {
    return next(err);
  }
});

app.delete('/api/coupons/:id', requireAuth, requireAdmin, async (req: AuthRequest, res, next) => {
  try {
    const ok = await storeRepo.deleteCoupon(req.dbUser!.email, String(req.params.id));
    if (!ok) return res.status(404).json({ error: 'Coupon not found.' });
    return res.json({ deleted: true });
  } catch (err) {
    return next(err);
  }
});

// ---------------- ORDERS & PAYMENTS ROUTES ----------------
app.get('/api/orders/my', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const rows = await storeRepo.listOrdersForUser(req.dbUser!.uid);
    return res.json({ orders: rows.map(toOrderDto) });
  } catch (err) {
    return next(err);
  }
});

app.get('/api/orders', requireAuth, requireAdmin, async (_req: AuthRequest, res, next) => {
  try {
    const rows = await storeRepo.listAllOrders();
    return res.json({ orders: rows.map(toOrderDto) });
  } catch (err) {
    return next(err);
  }
});

app.post('/api/orders', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const parsed = createOrderSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid order details.' });
    }
    const result = await storeRepo.createOrderWithPayment({
      userUid: req.dbUser!.uid,
      customerName: parsed.data.customerName,
      customerEmail: req.dbUser!.email,
      items: parsed.data.items,
      shippingAddress: parsed.data.shippingAddress,
      shippingMethod: parsed.data.shippingMethod,
      couponCode: parsed.data.couponCode,
      paymentMethod: parsed.data.paymentMethod,
    });
    if ('error' in result) {
      return res.status(400).json({ error: result.error });
    }
    return res.status(201).json({
      order: toOrderDto(result.order),
      paymentId: result.paymentId,
    });
  } catch (err) {
    return next(err);
  }
});

app.post('/api/payments/verify', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const parsed = verifyPaymentSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid payment payload.' });
    }
    const result = await storeRepo.verifyAndFinalizePayment({
      userUid: req.dbUser!.uid,
      orderId: parsed.data.orderId,
      paymentId: parsed.data.paymentId,
      method: parsed.data.method,
      outcome: parsed.data.outcome,
      failureReason: parsed.data.failureReason,
    });
    if ('error' in result) {
      return res.status(400).json({ error: result.error });
    }
    return res.json({ order: toOrderDto(result.order) });
  } catch (err) {
    return next(err);
  }
});

app.post('/api/orders/:id/cancel-return', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const parsed = cancelReturnSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid request.' });
    }
    const result = await storeRepo.requestCancelOrReturn(
      req.dbUser!.uid,
      String(req.params.id),
      parsed.data.action,
      parsed.data.reason || ''
    );
    if ('error' in result) {
      return res.status(400).json({ error: result.error });
    }
    return res.json({ order: toOrderDto(result.order) });
  } catch (err) {
    return next(err);
  }
});

app.patch('/api/orders/:id/status', requireAuth, requireAdmin, async (req: AuthRequest, res, next) => {
  try {
    const parsed = orderStatusSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid status.' });
    }
    const updated = await storeRepo.updateOrderStatus(
      req.dbUser!.email,
      String(req.params.id),
      parsed.data.status,
      parsed.data.note
    );
    if (!updated) return res.status(404).json({ error: 'Order not found.' });
    return res.json({ order: toOrderDto(updated) });
  } catch (err) {
    return next(err);
  }
});

app.post('/api/orders/:id/refund', requireAuth, requireAdmin, async (req: AuthRequest, res, next) => {
  try {
    const result = await storeRepo.refundOrder(req.dbUser!.email, String(req.params.id));
    if ('error' in result) {
      return res.status(400).json({ error: result.error });
    }
    return res.json({ order: toOrderDto(result.order) });
  } catch (err) {
    return next(err);
  }
});

// ---------------- ADMIN LOGS ROUTE ----------------
app.get('/api/admin/logs', requireAuth, requireAdmin, async (_req: AuthRequest, res, next) => {
  try {
    const logs = await storeRepo.listLogs();
    return res.json({
      adminLogs: logs.adminLogs.map((l) => ({
        id: l.id,
        actorEmail: l.actorEmail,
        action: l.action,
        targetType: l.targetType,
        targetId: l.targetId,
        details: l.details,
        createdAt: l.createdAt.toISOString(),
      })),
      inventoryLogs: logs.inventoryLogs.map((l) => ({
        id: l.id,
        productId: l.productId,
        productName: l.productName,
        variantId: l.variantId,
        variantName: l.variantName,
        previousStock: l.previousStock,
        newStock: l.newStock,
        reason: l.reason,
        actorEmail: l.actorEmail,
        createdAt: l.createdAt.toISOString(),
      })),
    });
  } catch (err) {
    return next(err);
  }
});

// ---------------- AI ROUTES (HARDENED) ----------------
// Streaming SSE endpoint for Lumen Assistant — grounded on server-side PostgreSQL catalog
app.post('/api/ai/chat', async (req, res) => {
  try {
    const parsed = aiChatSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Message is required.' });
    }

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'GEMINI_KEY_UNCONFIGURED',
        message: 'Gemini API key is not configured in environment secrets.',
      });
    }

    // Load authoritative catalog directly from PostgreSQL (never trust client-supplied catalog)
    const dbProducts = await storeRepo.listAllProducts();

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const catalogContext = dbProducts
      .slice(0, 45)
      .map(
        (p) =>
          `- ${p.name} (/product/${p.slug}) | ${p.categoryName} | ₹${p.basePrice} | Rating ${p.rating} | ${
            p.variants.some((v) => v.stock > 0) ? 'In Stock' : 'Out of Stock'
          } — ${p.tagline}`
      )
      .join('\n');

    const conversation = parsed.data.history
      .slice(-8)
      .map((m) => `${m.role === 'user' ? 'Customer' : 'Assistant'}: ${m.text}`)
      .join('\n');

    const prompt = `Available LUMEN Catalog:\n${catalogContext}\n\n${
      conversation ? `Recent Conversation:\n${conversation}\n\n` : ''
    }Customer: ${parsed.data.message}\nAssistant:`;

    const stream = await ai.models.generateContentStream({
      model: AI_CONFIG.model,
      contents: prompt,
      config: {
        systemInstruction: AI_CONFIG.assistantSystemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    for await (const chunk of stream) {
      const text = chunk.text ?? '';
      if (text) {
        res.write(`data: ${JSON.stringify({ text })}\n\n`);
      }
    }

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (err) {
    console.error('AI Chat Error:', err instanceof Error ? err.message : 'Unknown error');
    if (!res.headersSent) {
      return res.status(500).json({
        error: 'AI_ERROR',
        message: 'Unable to reach Lumen Assistant right now.',
      });
    }
    res.write(`data: ${JSON.stringify({ error: 'Stream interrupted' })}\n\n`);
    res.end();
  }
});

// Admin-only endpoint: generate product description & SEO title
app.post('/api/ai/generate-description', requireAuth, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const parsed = aiGenDescSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Product name is required.' });
    }

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'GEMINI_KEY_UNCONFIGURED',
        message: 'Gemini API key is not configured.',
      });
    }

    const { name, category, brand, specs } = parsed.data;
    const specText = specs
      ? Object.entries(specs)
          .map(([k, v]) => `${sanitizeText(k)}: ${sanitizeText(v)}`)
          .join('; ')
      : '';

    const response = await ai.models.generateContent({
      model: AI_CONFIG.model,
      contents: `Product: ${sanitizeText(name)}\nBrand: ${sanitizeText(brand || 'LUMEN')}\nCategory: ${sanitizeText(category || 'Electronics')}\nSpecs: ${specText || 'Minimalist modern hardware'}`,
      config: {
        systemInstruction: AI_CONFIG.adminDescriptionInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            description: {
              type: Type.STRING,
              description: 'Clean 2-3 sentence e-commerce product description.',
            },
            seoTitle: {
              type: Type.STRING,
              description: 'SEO optimized title between 45 and 65 characters.',
            },
          },
          required: ['description', 'seoTitle'],
        },
      },
    });

    const parsedJson = JSON.parse((response.text ?? '{}').trim()) as {
      description?: string;
      seoTitle?: string;
    };
    return res.json({
      description: parsedJson.description || '',
      seoTitle: parsedJson.seoTitle || `${name} | LUMEN`,
    });
  } catch (err) {
    console.error('AI Description Error:', err instanceof Error ? err.message : 'Unknown error');
    return res.status(500).json({
      error: 'AI_ERROR',
      message: 'Failed to generate product description.',
    });
  }
});

// ---------------- GLOBAL ERROR HANDLER ----------------
app.use('/api/*', (_req, res) => {
  return res.status(404).json({ error: 'API endpoint not found.' });
});

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof SyntaxError && 'status' in err && (err as { status?: number }).status === 400) {
    return res.status(400).json({ error: 'Malformed JSON request body.' });
  }
  console.error('Unhandled API Error:', err instanceof Error ? err.message : 'Unknown error');
  if (!res.headersSent) {
    return res.status(500).json({ error: 'An unexpected server error occurred.' });
  }
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LUMEN server running on http://localhost:${PORT}`);
  });
}

if (!process.env.VERCEL) {
  startServer();
}

export { app };
export default app;
