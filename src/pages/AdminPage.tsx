import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Box,
  FolderTree,
  PackageCheck,
  Plus,
  Search,
  Sparkles,
  Tag,
  Trash2,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { IMG } from '../data/seed';
import { formatDate, formatDateTime, formatINR, isSafeImageUrl } from '../lib/format';
import { aiService } from '../services/aiService';
import { authService } from '../services/authService';
import { catalogService } from '../services/catalogService';
import { orderService } from '../services/orderService';
import { useApp } from '../store/AppContext';
import type {
  AdminLog,
  Category,
  Coupon,
  InventoryLog,
  Order,
  OrderStatus,
  Product,
  User,
} from '../types';

type AdminTab =
  | 'overview'
  | 'products'
  | 'categories'
  | 'orders'
  | 'customers'
  | 'inventory'
  | 'coupons'
  | 'logs';

export default function AdminPage() {
  const { user, products, categories, refreshCatalog, showToast } = useApp();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [orders, setOrders] = useState<Order[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [adminLogs, setAdminLogs] = useState<AdminLog[]>([]);
  const [inventoryLogs, setInventoryLogs] = useState<InventoryLog[]>([]);

  const [revPeriod, setRevPeriod] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  // Product Form Modal state
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [prodModalOpen, setProdModalOpen] = useState(false);
  const [pName, setPName] = useState('');
  const [pBrand, setPBrand] = useState('LUMEN Acoustics');
  const [pCategoryId, setPCategoryId] = useState('cat-audio');
  const [pPrice, setPPrice] = useState(9999);
  const [pMrp, setPMrp] = useState(11999);
  const [pImage, setPImage] = useState(IMG.audio);
  const [pTagline, setPTagline] = useState('');
  const [pDescription, setPDescription] = useState('');
  const [pSeoTitle, setPSeoTitle] = useState('');
  const [pSpecsText, setPSpecsText] = useState('Material: Anodized Aluminum\nWarranty: 1 Year');
  const [pStock, setPStock] = useState(15);
  const [generatingCopy, setGeneratingCopy] = useState(false);

  // Category Form
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');

  // Coupon Form
  const [cCode, setCCode] = useState('');
  const [cType, setCType] = useState<'percent' | 'flat'>('percent');
  const [cValue, setCValue] = useState(15);
  const [cMinCart, setCMinCart] = useState(1500);
  const [cLimit, setCLimit] = useState(100);
  const [cExpiry, setCExpiry] = useState('2027-12-31');

  // Inline inventory edit map
  const [stockDrafts, setStockDrafts] = useState<Record<string, number>>({});

  const loadAdminData = useCallback(async () => {
    const [oRes, uRes, cRes, logsRes] = await Promise.all([
      orderService.getAllOrders(),
      authService.getAllUsers(),
      catalogService.getCoupons(),
      catalogService.getLogs(),
    ]);
    if (oRes.success && oRes.data) setOrders(oRes.data);
    if (uRes.success && uRes.data) setUsers(uRes.data);
    if (cRes.success && cRes.data) setCoupons(cRes.data);
    if (logsRes.success && logsRes.data) {
      setAdminLogs(logsRes.data.adminLogs);
      setInventoryLogs(logsRes.data.inventoryLogs);
    }
  }, []);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  useEffect(() => {
    setPage(1);
  }, [tab, searchTerm]);

  // Analytics metrics
  const metrics = useMemo(() => {
    const validOrders = orders.filter((o) => o.status !== 'Cancelled' && o.status !== 'Refunded');
    const revenue = validOrders.reduce((s, o) => s + o.grandTotal, 0);
    const customersCount = users.filter((u) => u.role === 'customer').length;
    const aov = validOrders.length > 0 ? Math.round(revenue / validOrders.length) : 0;
    return { revenue, orderCount: orders.length, customersCount, aov };
  }, [orders, users]);

  const revenueSeries = useMemo(() => {
    const validOrders = orders.filter((o) => o.status !== 'Cancelled' && o.status !== 'Refunded');
    const bucketMap = new Map<string, { label: string; sortKey: number; revenue: number }>();

    for (const ord of validOrders) {
      const dt = new Date(ord.createdAt);
      if (Number.isNaN(dt.getTime())) continue;
      let key: string;
      let label: string;
      let sortKey: number;

      if (revPeriod === 'monthly') {
        key = `${dt.getFullYear()}-${dt.getMonth()}`;
        label = dt.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
        sortKey = new Date(dt.getFullYear(), dt.getMonth(), 1).getTime();
      } else if (revPeriod === 'weekly') {
        const dayOfWeek = dt.getDay();
        const weekStart = new Date(dt);
        weekStart.setHours(0, 0, 0, 0);
        weekStart.setDate(dt.getDate() - dayOfWeek);
        key = weekStart.toISOString().slice(0, 10);
        label = `Wk ${weekStart.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}`;
        sortKey = weekStart.getTime();
      } else {
        key = dt.toISOString().slice(0, 10);
        label = dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
        sortKey = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate()).getTime();
      }

      const current = bucketMap.get(key);
      if (current) {
        current.revenue += ord.grandTotal;
      } else {
        bucketMap.set(key, { label, sortKey, revenue: ord.grandTotal });
      }
    }

    return Array.from(bucketMap.values())
      .sort((a, b) => a.sortKey - b.sortKey)
      .slice(-12)
      .map(({ label, revenue }) => ({ label, revenue }));
  }, [orders, revPeriod]);

  const categorySales = useMemo(() => {
    const map: Record<string, number> = {};
    for (const ord of orders) {
      for (const item of ord.items) {
        const prod = products.find((p) => p.id === item.productId);
        const cat = prod?.categoryName || 'Other';
        map[cat] = (map[cat] || 0) + item.unitPrice * item.quantity;
      }
    }
    return Object.entries(map).map(([name, revenue]) => ({ name, revenue }));
  }, [orders, products]);

  const topProducts = useMemo(() => {
    const map: Record<string, { name: string; revenue: number; units: number }> = {};
    for (const ord of orders) {
      for (const item of ord.items) {
        if (!map[item.productId]) {
          map[item.productId] = { name: item.productName, revenue: 0, units: 0 };
        }
        map[item.productId].revenue += item.unitPrice * item.quantity;
        map[item.productId].units += item.quantity;
      }
    }
    return Object.values(map)
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);
  }, [orders]);

  const lowStockRows = useMemo(() => {
    const rows: Array<{ product: Product; variantId: string; variantName: string; sku: string; stock: number }> = [];
    for (const p of products) {
      for (const v of p.variants) {
        rows.push({
          product: p,
          variantId: v.id,
          variantName: v.name,
          sku: v.sku,
          stock: v.stock,
        });
      }
    }
    return rows.sort((a, b) => a.stock - b.stock);
  }, [products]);

  const openNewProductModal = () => {
    setEditingProduct(null);
    setPName('');
    setPBrand('LUMEN Acoustics');
    setPCategoryId(categories[0]?.id || 'cat-audio');
    setPPrice(8999);
    setPMrp(10999);
    setPImage(IMG.audio);
    setPTagline('');
    setPDescription('');
    setPSeoTitle('');
    setPSpecsText('Material: Anodized Aluminum\nWarranty: 1 Year');
    setPStock(15);
    setProdModalOpen(true);
  };

  const openEditProductModal = (prod: Product) => {
    setEditingProduct(prod);
    setPName(prod.name);
    setPBrand(prod.brand);
    setPCategoryId(prod.categoryId);
    setPPrice(prod.basePrice);
    setPMrp(prod.mrp);
    setPImage(prod.images[0]);
    setPTagline(prod.tagline);
    setPDescription(prod.description);
    setPSeoTitle(prod.seoTitle || '');
    setPSpecsText(
      Object.entries(prod.specs)
        .map(([k, v]) => `${k}: ${v}`)
        .join('\n')
    );
    setPStock(prod.variants[0]?.stock ?? 10);
    setProdModalOpen(true);
  };

  const parseSpecs = (): Record<string, string> => {
    const out: Record<string, string> = {};
    for (const line of pSpecsText.split('\n')) {
      const [k, ...rest] = line.split(':');
      if (k && rest.length > 0) {
        out[k.trim()] = rest.join(':').trim();
      }
    }
    return out;
  };

  const handleGenerateCopy = async () => {
    if (!pName.trim()) {
      showToast('Enter a product name first.', 'info');
      return;
    }
    setGeneratingCopy(true);
    const catName = categories.find((c) => c.id === pCategoryId)?.name || 'Electronics';
    const res = await aiService.generateProductCopy({
      name: pName,
      category: catName,
      brand: pBrand,
      specs: parseSpecs(),
    });
    setGeneratingCopy(false);
    setPDescription(res.description);
    setPSeoTitle(res.seoTitle);
    if (res.missingKey && res.errorMessage) {
      showToast(`${res.errorMessage} Using catalog template.`, 'error');
    } else {
      showToast(
        res.usedFallback ? 'Generated copy using catalog template.' : 'Generated copy with Gemini AI.',
        'success'
      );
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!isSafeImageUrl(pImage)) {
      showToast('Enter a valid http(s) or asset image URL.', 'error');
      return;
    }
    if (!Number.isFinite(pPrice) || pPrice <= 0 || !Number.isFinite(pMrp) || pMrp <= 0) {
      showToast('Price and MRP must be positive numbers.', 'error');
      return;
    }
    const safeStock = Number.isFinite(pStock) ? Math.max(0, Math.floor(pStock)) : 0;

    const cat = categories.find((c) => c.id === pCategoryId);
    const variants = editingProduct
      ? editingProduct.variants.map((v, i) => (i === 0 ? { ...v, stock: safeStock } : v))
      : [
          {
            id: `var-${Date.now()}-a`,
            name: 'Standard Obsidian',
            colorName: 'Obsidian',
            colorHex: '#18181B',
            sku: `LMN-${Date.now().toString(36).slice(-4).toUpperCase()}`,
            priceDelta: 0,
            stock: safeStock,
          },
        ];

    const images = editingProduct
      ? [pImage.trim(), ...editingProduct.images.slice(1).filter(isSafeImageUrl)]
      : [pImage.trim(), IMG.hero];

    const res = await catalogService.saveProduct(user.email, {
      id: editingProduct?.id,
      slug: editingProduct?.slug || '',
      name: pName,
      seoTitle: pSeoTitle,
      brand: pBrand,
      categoryId: pCategoryId,
      categoryName: cat?.name || 'Audio',
      tagline: pTagline || 'Precision hardware engineered for everyday use.',
      description: pDescription || pTagline,
      basePrice: Math.round(pPrice),
      mrp: Math.round(pMrp),
      images,
      variants,
      specs: parseSpecs(),
      isFeatured: editingProduct?.isFeatured ?? true,
      isTrending: editingProduct?.isTrending ?? false,
      isNewArrival: editingProduct?.isNewArrival ?? true,
    });

    if (!res.success) {
      showToast(res.error || 'Could not save product.', 'error');
      return;
    }
    setProdModalOpen(false);
    await refreshCatalog();
    await loadAdminData();
    showToast(editingProduct ? 'Product updated.' : 'Product created.', 'success');
  };

  const handleDeleteProduct = async (prodId: string) => {
    if (!user) return;
    const res = await catalogService.deleteProduct(user.email, prodId);
    if (!res.success) {
      showToast(res.error || 'Could not delete product.', 'error');
      return;
    }
    await refreshCatalog();
    await loadAdminData();
    showToast('Product removed.', 'info');
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const res = await catalogService.saveCategory(user.email, {
      name: catName,
      slug: '',
      description: catDesc,
      image: IMG.home,
    });
    if (!res.success) {
      showToast(res.error || 'Failed to add category.', 'error');
      return;
    }
    setCatName('');
    setCatDesc('');
    await refreshCatalog();
    await loadAdminData();
    showToast('Category added.', 'success');
  };

  const handleOrderStatus = async (orderId: string, status: OrderStatus) => {
    if (!user) return;
    const res = await orderService.updateOrderStatus(user.email, orderId, status);
    if (res.success) {
      await loadAdminData();
      showToast(`Order marked ${status}.`, 'success');
    }
  };

  const handleRefundOrder = async (orderId: string) => {
    if (!user) return;
    const res = await orderService.refundOrder(user.email, orderId);
    if (!res.success) {
      showToast(res.error || 'Refund failed.', 'error');
      return;
    }
    await loadAdminData();
    showToast('Refund processed via payment gateway.', 'success');
  };

  const handleToggleBlockCustomer = async (targetId: string) => {
    if (!user) return;
    const res = await authService.toggleBlockUser(user.email, targetId);
    if (!res.success) {
      showToast(res.error || 'Action failed.', 'error');
      return;
    }
    await loadAdminData();
    showToast('Customer status updated.', 'success');
  };

  const handleInlineStockSave = async (productId: string, variantId: string, stock: number) => {
    if (!user) return;
    if (!Number.isFinite(stock) || stock < 0) {
      showToast('Enter a valid non-negative integer for stock.', 'error');
      return;
    }
    const res = await catalogService.updateVariantStock(
      user.email,
      productId,
      variantId,
      Math.floor(stock)
    );
    if (!res.success) {
      showToast(res.error || 'Stock update failed.', 'error');
      return;
    }
    await refreshCatalog();
    await loadAdminData();
    showToast('Inventory updated.', 'success');
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const expiryDate = new Date(cExpiry);
    if (!cExpiry || Number.isNaN(expiryDate.getTime())) {
      showToast('Please select a valid expiry date.', 'error');
      return;
    }
    const res = await catalogService.saveCoupon(user.email, {
      code: cCode,
      type: cType,
      value: Number(cValue),
      minCartValue: Number(cMinCart),
      usageLimit: Number(cLimit),
      expiresAt: expiryDate.toISOString(),
      isActive: true,
    });
    if (!res.success) {
      showToast(res.error || 'Could not create coupon.', 'error');
      return;
    }
    setCCode('');
    await loadAdminData();
    showToast('Coupon created.', 'success');
  };

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return products.filter(
      (p) =>
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q)
    );
  }, [products, searchTerm]);

  const paginatedProducts = filteredProducts.slice((page - 1) * pageSize, page * pageSize);
  const totalProductPages = Math.max(1, Math.ceil(filteredProducts.length / pageSize));

  const filteredOrders = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return orders.filter(
      (o) =>
        !q ||
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.status.toLowerCase().includes(q)
    );
  }, [orders, searchTerm]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-neutral-200 dark:border-neutral-800">
        <div>
          <p className="text-xs font-mono text-neutral-500">LUMEN / ADMIN CONSOLE</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-neutral-900 dark:text-neutral-100">
            Store Operations &amp; Analytics
          </h1>
        </div>
        <button
          type="button"
          onClick={openNewProductModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" /> Add Product
        </button>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-neutral-200 dark:border-neutral-800 pb-3">
        {(
          [
            { id: 'overview', label: 'Overview', icon: BarChart3 },
            { id: 'products', label: 'Products', icon: Box },
            { id: 'categories', label: 'Categories', icon: FolderTree },
            { id: 'orders', label: 'Orders', icon: PackageCheck },
            { id: 'customers', label: 'Customers', icon: Users },
            { id: 'inventory', label: 'Inventory', icon: AlertTriangle },
            { id: 'coupons', label: 'Coupons', icon: Tag },
            { id: 'logs', label: 'Activity Log', icon: Activity },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900'
                  : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* OVERVIEW */}
      {tab === 'overview' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Gross Revenue', value: formatINR(metrics.revenue), trend: '+14.2% vs last month' },
              { label: 'Total Orders', value: String(metrics.orderCount), trend: '+8.4% this week' },
              { label: 'Registered Customers', value: String(metrics.customersCount), trend: '+3 new accounts' },
              { label: 'Average Order Value', value: formatINR(metrics.aov), trend: '+5.1% basket size' },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="p-5 rounded-2xl bg-white dark:bg-[#14161A] border border-neutral-200 dark:border-neutral-800 space-y-1.5"
              >
                <p className="text-xs text-neutral-500">{kpi.label}</p>
                <p className="font-display text-2xl font-bold tabular-nums text-neutral-900 dark:text-neutral-100">
                  {kpi.value}
                </p>
                <p className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  <TrendingUp className="w-3.5 h-3.5" />
                  {kpi.trend}
                </p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 p-6 rounded-2xl bg-white dark:bg-[#14161A] border border-neutral-200 dark:border-neutral-800 space-y-4">
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display text-lg font-semibold">Revenue Over Time</h2>
                <div className="inline-flex p-1 bg-neutral-100 dark:bg-neutral-800 rounded-lg text-xs">
                  {(['daily', 'weekly', 'monthly'] as const).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setRevPeriod(p)}
                      className={`px-2.5 py-1 rounded-md capitalize ${
                        revPeriod === p
                          ? 'bg-white dark:bg-[#14161A] font-semibold shadow-xs'
                          : 'text-neutral-500'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={revenueSeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" opacity={0.4} />
                    <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip formatter={(val) => formatINR(Number(val ?? 0))} />
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      stroke="#1D4ED8"
                      fill="#1D4ED8"
                      fillOpacity={0.14}
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-4 p-6 rounded-2xl bg-white dark:bg-[#14161A] border border-neutral-200 dark:border-neutral-800 space-y-4">
              <h2 className="font-display text-lg font-semibold">Sales by Category</h2>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categorySales}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" opacity={0.4} />
                    <XAxis dataKey="name" interval={0} tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(val) => formatINR(Number(val ?? 0))} />
                    <Bar dataKey="revenue" fill="#1D4ED8" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="p-6 rounded-2xl bg-white dark:bg-[#14161A] border border-neutral-200 dark:border-neutral-800 space-y-4">
            <h2 className="font-display text-lg font-semibold">Top 5 Products by Revenue</h2>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topProducts} layout="vertical" margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" opacity={0.4} />
                  <XAxis type="number" tick={{ fontSize: 11 }} />
                  <YAxis dataKey="name" type="category" width={180} tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(val) => formatINR(Number(val ?? 0))} />
                  <Bar dataKey="revenue" fill="#3B82F6" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* PRODUCTS CRUD */}
      {tab === 'products' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search products..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-white dark:bg-[#14161A] border border-neutral-200 dark:border-neutral-800 text-sm"
              />
            </div>
            <span className="text-xs text-neutral-500 tabular-nums">
              {filteredProducts.length} products
            </span>
          </div>

          <div className="bg-white dark:bg-[#14161A] border border-neutral-200 dark:border-neutral-800 rounded-2xl overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-neutral-200 dark:border-neutral-800 text-xs text-neutral-500 text-left">
                <tr>
                  <th className="py-3 px-4">Product</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4 text-right">Price</th>
                  <th className="py-3 px-4 text-right">Total Stock</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                {paginatedProducts.map((p) => {
                  const totalStock = p.variants.reduce((s, v) => s + v.stock, 0);
                  return (
                    <tr key={p.id} className="hover:bg-neutral-50 dark:hover:bg-neutral-800/40">
                      <td className="py-3 px-4">
                        <p className="font-semibold">{p.name}</p>
                        <p className="text-xs text-neutral-500">{p.brand}</p>
                      </td>
                      <td className="py-3 px-4 text-neutral-600 dark:text-neutral-400">
                        {p.categoryName}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        {formatINR(p.basePrice)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        {totalStock}
                      </td>
                      <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEditProductModal(p)}
                          className="text-xs font-medium text-[#1D4ED8] dark:text-blue-400 hover:underline"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(p.id)}
                          className="text-xs font-medium text-red-600 dark:text-red-400 hover:underline"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex justify-between items-center text-xs">
            <span className="text-neutral-500">
              Page {page} of {totalProductPages}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 disabled:opacity-40"
              >
                Prev
              </button>
              <button
                type="button"
                disabled={page >= totalProductPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CATEGORIES */}
      {tab === 'categories' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleSaveCategory}
            className="lg:col-span-4 p-6 rounded-2xl bg-white dark:bg-[#14161A] border border-neutral-200 dark:border-neutral-800 space-y-4 self-start"
          >
            <h2 className="font-display text-lg font-semibold">Add Category</h2>
            <input
              type="text"
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="Category name"
              className="w-full px-3.5 py-2 rounded-xl bg-[#FAF9F7] dark:bg-[#0E1014] border border-neutral-200 dark:border-neutral-800 text-sm"
            />
            <textarea
              rows={2}
              value={catDesc}
              onChange={(e) => setCatDesc(e.target.value)}
              placeholder="Short description"
              className="w-full px-3.5 py-2 rounded-xl bg-[#FAF9F7] dark:bg-[#0E1014] border border-neutral-200 dark:border-neutral-800 text-sm"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold"
            >
              Create Category
            </button>
          </form>

          <div className="lg:col-span-8 bg-white dark:bg-[#14161A] border border-neutral-200 dark:border-neutral-800 rounded-2xl divide-y divide-neutral-200 dark:divide-neutral-800">
            {categories.map((cat: Category) => (
              <div key={cat.id} className="p-4 flex items-center justify-between gap-4">
                <div>
                  <p className="font-semibold text-sm">{cat.name}</p>
                  <p className="text-xs text-neutral-500">{cat.description}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-mono tabular-nums text-neutral-500">
                    {cat.productCount ?? 0} items
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!user) return;
                      const res = await catalogService.deleteCategory(user.email, cat.id);
                      if (!res.success) {
                        showToast(res.error || 'Could not delete category.', 'error');
                        return;
                      }
                      await refreshCatalog();
                      await loadAdminData();
                      showToast('Category deleted.', 'info');
                    }}
                    aria-label={`Delete ${cat.name}`}
                    className="p-1.5 text-neutral-400 hover:text-red-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ORDERS */}
      {tab === 'orders' && (
        <div className="space-y-4">
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search order # or customer..."
            className="w-full sm:w-72 px-3.5 py-2 rounded-xl bg-white dark:bg-[#14161A] border border-neutral-200 dark:border-neutral-800 text-sm"
          />
          <div className="bg-white dark:bg-[#14161A] border border-neutral-200 dark:border-neutral-800 rounded-2xl overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-neutral-200 dark:border-neutral-800 text-xs text-neutral-500 text-left">
                <tr>
                  <th className="py-3 px-4">Order</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Payment</th>
                  <th className="py-3 px-4 text-right">Total</th>
                  <th className="py-3 px-4">Fulfillment Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                {filteredOrders.map((o) => (
                  <tr key={o.id}>
                    <td className="py-3 px-4 font-mono text-xs font-semibold">
                      {o.orderNumber}
                      <span className="block font-sans font-normal text-neutral-500">
                        {formatDate(o.createdAt)}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium">{o.customerName}</p>
                      <p className="text-xs text-neutral-500">{o.customerEmail}</p>
                    </td>
                    <td className="py-3 px-4 text-xs">
                      {o.paymentMethod} · {o.paymentStatus}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold">
                      {formatINR(o.grandTotal)}
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={o.status}
                        aria-label={`Status for ${o.orderNumber}`}
                        onChange={(e) => handleOrderStatus(o.id, e.target.value as OrderStatus)}
                        className="px-2.5 py-1.5 rounded-lg bg-[#FAF9F7] dark:bg-[#0E1014] border border-neutral-200 dark:border-neutral-800 text-xs"
                      >
                        {(['Placed', 'Packed', 'Shipped', 'Out for delivery', 'Delivered', 'Cancelled', 'Refunded'] as OrderStatus[]).map(
                          (st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          )
                        )}
                      </select>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {o.paymentStatus !== 'Refunded' && (
                        <button
                          type="button"
                          onClick={() => handleRefundOrder(o.id)}
                          className="text-xs font-medium text-red-600 dark:text-red-400 hover:underline"
                        >
                          Refund
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CUSTOMERS */}
      {tab === 'customers' && (
        <div className="bg-white dark:bg-[#14161A] border border-neutral-200 dark:border-neutral-800 rounded-2xl overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-neutral-200 dark:border-neutral-800 text-xs text-neutral-500 text-left">
              <tr>
                <th className="py-3 px-4">Name</th>
                <th className="py-3 px-4">Email</th>
                <th className="py-3 px-4">Phone</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="py-3 px-4 font-medium">{u.name}</td>
                  <td className="py-3 px-4 text-neutral-600 dark:text-neutral-400">{u.email}</td>
                  <td className="py-3 px-4 font-mono text-xs">{u.phone}</td>
                  <td className="py-3 px-4 capitalize text-xs">{u.role}</td>
                  <td className="py-3 px-4 text-xs">
                    {u.isBlocked ? (
                      <span className="text-red-600 font-semibold">Blocked</span>
                    ) : (
                      <span className="text-emerald-700 dark:text-emerald-400">Active</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right">
                    {u.role !== 'admin' && (
                      <button
                        type="button"
                        onClick={() => handleToggleBlockCustomer(u.id)}
                        className="text-xs font-medium text-[#1D4ED8] dark:text-blue-400 hover:underline"
                      >
                        {u.isBlocked ? 'Unblock' : 'Block'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* INVENTORY */}
      {tab === 'inventory' && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 text-xs text-amber-900 dark:text-amber-200 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              Low-stock alert threshold: variants with 5 or fewer units appear first for immediate restocking.
            </span>
          </div>

          <div className="bg-white dark:bg-[#14161A] border border-neutral-200 dark:border-neutral-800 rounded-2xl overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-neutral-200 dark:border-neutral-800 text-xs text-neutral-500 text-left">
                <tr>
                  <th className="py-3 px-4">SKU</th>
                  <th className="py-3 px-4">Product &amp; Variant</th>
                  <th className="py-3 px-4 text-right">Stock Level</th>
                  <th className="py-3 px-4 text-right">Inline Update</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                {lowStockRows.slice(0, 25).map((row) => {
                  const key = row.variantId;
                  const val = stockDrafts[key] ?? row.stock;
                  return (
                    <tr key={key}>
                      <td className="py-3 px-4 font-mono text-xs">{row.sku}</td>
                      <td className="py-3 px-4">
                        <p className="font-medium">{row.product.name}</p>
                        <p className="text-xs text-neutral-500">{row.variantName}</p>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        <span
                          className={
                            row.stock === 0
                              ? 'text-red-600 font-semibold'
                              : row.stock <= 5
                                ? 'text-amber-600 font-semibold'
                                : ''
                          }
                        >
                          {row.stock}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <input
                            type="number"
                            min={0}
                            value={val}
                            onChange={(e) =>
                              setStockDrafts((d) => ({ ...d, [key]: Number(e.target.value) }))
                            }
                            aria-label={`Stock for ${row.sku}`}
                            className="w-20 px-2 py-1 rounded-lg bg-[#FAF9F7] dark:bg-[#0E1014] border border-neutral-200 dark:border-neutral-800 text-xs font-mono text-right"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              handleInlineStockSave(row.product.id, row.variantId, val)
                            }
                            className="px-3 py-1 rounded-lg bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 text-xs font-medium"
                          >
                            Save
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* COUPONS */}
      {tab === 'coupons' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleCreateCoupon}
            className="lg:col-span-4 p-6 rounded-2xl bg-white dark:bg-[#14161A] border border-neutral-200 dark:border-neutral-800 space-y-3 self-start"
          >
            <h2 className="font-display text-lg font-semibold">Create Coupon</h2>
            <input
              type="text"
              value={cCode}
              onChange={(e) => setCCode(e.target.value.toUpperCase())}
              placeholder="Code (e.g. DIWALI15)"
              className="w-full px-3 py-2 rounded-xl bg-[#FAF9F7] dark:bg-[#0E1014] border border-neutral-200 dark:border-neutral-800 text-sm font-mono"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={cType}
                onChange={(e) => setCType(e.target.value as 'percent' | 'flat')}
                className="px-3 py-2 rounded-xl bg-[#FAF9F7] dark:bg-[#0E1014] border border-neutral-200 dark:border-neutral-800 text-sm"
              >
                <option value="percent">Percent (%)</option>
                <option value="flat">Flat (₹)</option>
              </select>
              <input
                type="number"
                value={cValue}
                onChange={(e) => setCValue(Number(e.target.value))}
                placeholder="Value"
                className="px-3 py-2 rounded-xl bg-[#FAF9F7] dark:bg-[#0E1014] border border-neutral-200 dark:border-neutral-800 text-sm font-mono"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <label className="text-xs text-neutral-500">
                Min Cart (₹)
                <input
                  type="number"
                  value={cMinCart}
                  onChange={(e) => setCMinCart(Number(e.target.value))}
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[#FAF9F7] dark:bg-[#0E1014] border border-neutral-200 dark:border-neutral-800 text-sm font-mono"
                />
              </label>
              <label className="text-xs text-neutral-500">
                Usage Limit
                <input
                  type="number"
                  value={cLimit}
                  onChange={(e) => setCLimit(Number(e.target.value))}
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[#FAF9F7] dark:bg-[#0E1014] border border-neutral-200 dark:border-neutral-800 text-sm font-mono"
                />
              </label>
            </div>
            <label className="block text-xs text-neutral-500">
              Expiry Date
              <input
                type="date"
                value={cExpiry}
                onChange={(e) => setCExpiry(e.target.value)}
                className="mt-1 w-full px-3 py-2 rounded-xl bg-[#FAF9F7] dark:bg-[#0E1014] border border-neutral-200 dark:border-neutral-800 text-sm"
              />
            </label>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold"
            >
              Create Coupon
            </button>
          </form>

          <div className="lg:col-span-8 bg-white dark:bg-[#14161A] border border-neutral-200 dark:border-neutral-800 rounded-2xl divide-y divide-neutral-200 dark:divide-neutral-800">
            {coupons.map((c) => (
              <div key={c.id} className="p-4 flex items-center justify-between gap-4">
                <div>
                  <p className="font-mono text-sm font-bold">{c.code}</p>
                  <p className="text-xs text-neutral-500">
                    {c.type === 'percent' ? `${c.value}% off` : `${formatINR(c.value)} off`} · Min{' '}
                    {formatINR(c.minCartValue)} · Used {c.usedCount}/{c.usageLimit} · Exp{' '}
                    {formatDate(c.expiresAt)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    if (!user) return;
                    const res = await catalogService.deleteCoupon(user.email, c.id);
                    if (!res.success) {
                      showToast(res.error || 'Could not delete coupon.', 'error');
                      return;
                    }
                    await loadAdminData();
                    showToast('Coupon deleted.', 'info');
                  }}
                  aria-label={`Delete coupon ${c.code}`}
                  className="p-1.5 text-neutral-400 hover:text-red-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ACTIVITY LOGS */}
      {tab === 'logs' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-[#14161A] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold">Admin Audit Log</h2>
            <div className="divide-y divide-neutral-100 dark:divide-neutral-800 text-xs">
              {adminLogs.map((l) => (
                <div key={l.id} className="py-3 space-y-1">
                  <div className="flex justify-between font-semibold">
                    <span>
                      {l.action} · {l.targetType} ({l.targetId})
                    </span>
                    <span className="text-neutral-400">{formatDateTime(l.createdAt)}</span>
                  </div>
                  <p className="text-neutral-600 dark:text-neutral-400">
                    {l.details} — by {l.actorEmail}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white dark:bg-[#14161A] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold">Inventory Adjustments</h2>
            <div className="divide-y divide-neutral-100 dark:divide-neutral-800 text-xs">
              {inventoryLogs.map((l) => (
                <div key={l.id} className="py-3 space-y-1">
                  <div className="flex justify-between font-semibold">
                    <span>
                      {l.productName} ({l.variantName})
                    </span>
                    <span className="font-mono tabular-nums">
                      {l.previousStock} → {l.newStock}
                    </span>
                  </div>
                  <p className="text-neutral-600 dark:text-neutral-400">
                    {l.reason} · {formatDateTime(l.createdAt)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Product Create / Edit Modal with Gemini AI Copy Generator */}
      {prodModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white dark:bg-[#14161A] border border-neutral-200 dark:border-neutral-800 rounded-3xl p-6 sm:p-8 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold">
                {editingProduct ? 'Edit Product' : 'Create New Product'}
              </h2>
              <button
                type="button"
                onClick={() => setProdModalOpen(false)}
                className="text-sm text-neutral-500 hover:text-neutral-900"
              >
                Close
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="text-xs font-medium">
                  Product Name
                  <input
                    type="text"
                    required
                    value={pName}
                    onChange={(e) => setPName(e.target.value)}
                    className="mt-1 w-full px-3 py-2 rounded-xl bg-[#FAF9F7] dark:bg-[#0E1014] border border-neutral-200 dark:border-neutral-800 text-sm"
                  />
                </label>
                <label className="text-xs font-medium">
                  Brand
                  <input
                    type="text"
                    value={pBrand}
                    onChange={(e) => setPBrand(e.target.value)}
                    className="mt-1 w-full px-3 py-2 rounded-xl bg-[#FAF9F7] dark:bg-[#0E1014] border border-neutral-200 dark:border-neutral-800 text-sm"
                  />
                </label>
                <label className="text-xs font-medium">
                  Category
                  <select
                    value={pCategoryId}
                    onChange={(e) => setPCategoryId(e.target.value)}
                    className="mt-1 w-full px-3 py-2 rounded-xl bg-[#FAF9F7] dark:bg-[#0E1014] border border-neutral-200 dark:border-neutral-800 text-sm"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-xs font-medium">
                  Selling Price (INR ₹)
                  <input
                    type="number"
                    required
                    value={pPrice}
                    onChange={(e) => setPPrice(Number(e.target.value))}
                    className="mt-1 w-full px-3 py-2 rounded-xl bg-[#FAF9F7] dark:bg-[#0E1014] border border-neutral-200 dark:border-neutral-800 text-sm font-mono"
                  />
                </label>
                <label className="text-xs font-medium">
                  MRP (INR ₹)
                  <input
                    type="number"
                    value={pMrp}
                    onChange={(e) => setPMrp(Number(e.target.value))}
                    className="mt-1 w-full px-3 py-2 rounded-xl bg-[#FAF9F7] dark:bg-[#0E1014] border border-neutral-200 dark:border-neutral-800 text-sm font-mono"
                  />
                </label>
                <label className="text-xs font-medium">
                  Primary Variant Stock
                  <input
                    type="number"
                    min={0}
                    value={pStock}
                    onChange={(e) => setPStock(Number(e.target.value))}
                    className="mt-1 w-full px-3 py-2 rounded-xl bg-[#FAF9F7] dark:bg-[#0E1014] border border-neutral-200 dark:border-neutral-800 text-sm font-mono"
                  />
                </label>
              </div>

              <label className="block text-xs font-medium">
                Image URL
                <input
                  type="text"
                  value={pImage}
                  onChange={(e) => setPImage(e.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[#FAF9F7] dark:bg-[#0E1014] border border-neutral-200 dark:border-neutral-800 text-sm font-mono"
                />
              </label>

              <label className="block text-xs font-medium">
                Specs (one per line: Key: Value)
                <textarea
                  rows={3}
                  value={pSpecsText}
                  onChange={(e) => setPSpecsText(e.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[#FAF9F7] dark:bg-[#0E1014] border border-neutral-200 dark:border-neutral-800 text-xs font-mono"
                />
              </label>

              <div className="flex items-center justify-between pt-2">
                <span className="text-xs font-semibold text-neutral-600 dark:text-neutral-300">
                  Product Copy &amp; SEO
                </span>
                <button
                  type="button"
                  disabled={generatingCopy}
                  onClick={handleGenerateCopy}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 text-xs font-semibold hover:bg-[#1D4ED8] dark:hover:bg-[#3B82F6] dark:hover:text-white transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {generatingCopy ? 'Generating...' : 'Generate description'}
                </button>
              </div>

              <label className="block text-xs font-medium">
                Tagline
                <input
                  type="text"
                  value={pTagline}
                  onChange={(e) => setPTagline(e.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[#FAF9F7] dark:bg-[#0E1014] border border-neutral-200 dark:border-neutral-800 text-sm"
                />
              </label>

              <label className="block text-xs font-medium">
                SEO Title
                <input
                  type="text"
                  value={pSeoTitle}
                  onChange={(e) => setPSeoTitle(e.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[#FAF9F7] dark:bg-[#0E1014] border border-neutral-200 dark:border-neutral-800 text-sm"
                />
              </label>

              <label className="block text-xs font-medium">
                Description
                <textarea
                  rows={3}
                  value={pDescription}
                  onChange={(e) => setPDescription(e.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[#FAF9F7] dark:bg-[#0E1014] border border-neutral-200 dark:border-neutral-800 text-sm"
                />
              </label>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setProdModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold"
                >
                  Save Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
