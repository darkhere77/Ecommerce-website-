import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  Heart,
  LogOut,
  MapPin,
  Package,
  Printer,
  Settings,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { formatDate, formatDateTime, formatINR } from '../lib/format';
import { authService } from '../services/authService';
import { orderService } from '../services/orderService';
import { useApp } from '../store/AppContext';
import type { Address, Order, OrderStatus } from '../types';
import { ProductCard } from '../components/ui/ProductCard';

type Tab = 'orders' | 'wishlist' | 'addresses' | 'settings';

const TRACKING_STAGES: OrderStatus[] = [
  'Placed',
  'Packed',
  'Shipped',
  'Out for delivery',
  'Delivered',
];

export default function AccountPage() {
  const {
    user,
    products,
    wishlist,
    logoutUser,
    refreshUser,
    showToast,
    theme,
    toggleTheme,
  } = useApp();

  const [tab, setTab] = useState<Tab>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);
  const [addresses, setAddresses] = useState<Address[]>([]);

  const [profileName, setProfileName] = useState(user?.name || '');
  const [profilePhone, setProfilePhone] = useState(user?.phone || '');

  // Address form
  const [addrFormOpen, setAddrFormOpen] = useState(false);
  const [addrLabel, setAddrLabel] = useState<'Home' | 'Work' | 'Other'>('Home');
  const [addrName, setAddrName] = useState(user?.name || '');
  const [addrPhone, setAddrPhone] = useState(user?.phone || '');
  const [addrLine1, setAddrLine1] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrState, setAddrState] = useState('');
  const [addrPin, setAddrPin] = useState('');
  const [addrError, setAddrError] = useState('');

  useEffect(() => {
    if (!user) return;
    setProfileName(user.name);
    setProfilePhone(user.phone);
    orderService.getOrdersByUser(user.id).then((res) => {
      if (res.success && res.data) {
        setOrders(res.data);
        if (res.data[0]) setSelectedOrder(res.data[0]);
      }
    });
    authService.getAddresses(user.id).then((res) => {
      if (res.success && res.data) setAddresses(res.data);
    });
  }, [user]);

  if (!user) return null;

  const wishlistProducts = products.filter((p) => wishlist.includes(p.id));

  const handleCancelOrReturn = async (order: Order, action: 'cancel' | 'return') => {
    const res = await orderService.requestCancelOrReturn(
      order.id,
      user.id,
      action,
      action === 'cancel' ? 'Cancelled by customer before dispatch.' : 'Return requested via customer portal.'
    );
    if (!res.success || !res.data) {
      showToast(res.error || 'Action failed.', 'error');
      return;
    }
    setOrders((prev) => prev.map((o) => (o.id === order.id ? res.data! : o)));
    setSelectedOrder(res.data);
    showToast(
      action === 'cancel' ? 'Order cancelled.' : 'Return request logged.',
      'success'
    );
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddrError('');
    const res = await authService.saveAddress(user.id, {
      label: addrLabel,
      fullName: addrName,
      phone: addrPhone,
      line1: addrLine1,
      city: addrCity,
      state: addrState,
      pinCode: addrPin,
      isDefault: addresses.length === 0,
    });
    if (!res.success || !res.data) {
      setAddrError(res.error || 'Invalid address.');
      return;
    }
    const refreshed = await authService.getAddresses(user.id);
    if (refreshed.success && refreshed.data) {
      setAddresses(refreshed.data);
    } else {
      setAddresses((prev) => [...prev, res.data!]);
    }
    setAddrFormOpen(false);
    setAddrLine1('');
    setAddrCity('');
    setAddrState('');
    setAddrPin('');
    showToast('Address saved.', 'success');
  };

  const handleDeleteAddress = async (id: string) => {
    const res = await authService.deleteAddress(user.id, id);
    if (!res.success) {
      showToast(res.error || 'Could not remove address.', 'error');
      return;
    }
    setAddresses((prev) => prev.filter((a) => a.id !== id));
    showToast('Address removed.', 'info');
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authService.updateProfile(user.id, {
      name: profileName,
      phone: profilePhone,
    });
    if (!res.success) {
      showToast(res.error || 'Update failed.', 'error');
      return;
    }
    await refreshUser();
    showToast('Profile updated.', 'success');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-neutral-200 dark:border-neutral-800 no-print">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#1D4ED8] text-white font-display font-bold flex items-center justify-center text-lg">
            {user.avatarInitials}
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold text-neutral-900 dark:text-neutral-100">
              {user.name}
            </h1>
            <p className="text-xs text-neutral-500">
              {user.email} · +91 {user.phone} · {user.role === 'admin' ? 'Administrator' : 'Member'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {user.role === 'admin' && (
            <Link
              to="/admin"
              className="px-4 py-2 rounded-xl bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 text-xs font-semibold"
            >
              Open Admin Console
            </Link>
          )}
          <button
            type="button"
            onClick={logoutUser}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 text-xs font-medium hover:bg-neutral-100 dark:hover:bg-neutral-800"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-neutral-200 dark:border-neutral-800 pb-3 no-print">
        {(
          [
            { id: 'orders', label: `Orders (${orders.length})`, icon: Package },
            { id: 'wishlist', label: `Wishlist (${wishlistProducts.length})`, icon: Heart },
            { id: 'addresses', label: `Addresses (${addresses.length})`, icon: MapPin },
            { id: 'settings', label: 'Profile & Settings', icon: Settings },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900'
                  : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800'
              }`}
            >
              <Icon className="w-4 h-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Tab: Orders */}
      {tab === 'orders' && !invoiceOrder && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-3">
            {orders.length === 0 ? (
              <div className="p-8 rounded-2xl bg-white dark:bg-[#14161A] border border-neutral-200 dark:border-neutral-800 text-center space-y-3">
                <p className="text-sm text-neutral-500">You have not placed any orders yet.</p>
                <Link
                  to="/shop"
                  className="inline-block px-4 py-2 rounded-lg bg-[#1D4ED8] text-white text-xs font-medium"
                >
                  Start Shopping
                </Link>
              </div>
            ) : (
              orders.map((ord) => (
                <button
                  key={ord.id}
                  type="button"
                  onClick={() => setSelectedOrder(ord)}
                  className={`w-full p-4 rounded-2xl border text-left transition-colors ${
                    selectedOrder?.id === ord.id
                      ? 'border-[#1D4ED8] bg-white dark:bg-[#14161A] shadow-sm'
                      : 'border-neutral-200/80 dark:border-neutral-800 bg-white dark:bg-[#14161A] hover:border-neutral-300'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-semibold text-neutral-900 dark:text-neutral-100">
                      {ord.orderNumber}
                    </span>
                    <span className="text-neutral-500">{formatDate(ord.createdAt)}</span>
                  </div>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-sm font-medium">
                      {ord.items.length} {ord.items.length === 1 ? 'item' : 'items'} · {ord.status}
                    </span>
                    <span className="text-sm font-semibold tabular-nums">
                      {formatINR(ord.grandTotal)}
                    </span>
                  </div>
                </button>
              ))
            )}
          </div>

          {selectedOrder && (
            <div className="lg:col-span-7 bg-white dark:bg-[#14161A] border border-neutral-200/80 dark:border-neutral-800 rounded-3xl p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-neutral-200 dark:border-neutral-800">
                <div>
                  <p className="text-xs font-mono text-neutral-500">{selectedOrder.orderNumber}</p>
                  <h2 className="font-display text-xl font-semibold mt-0.5">
                    Status: {selectedOrder.status}
                  </h2>
                  <p className="text-xs text-neutral-500 mt-1">
                    Payment: {selectedOrder.paymentMethod} ({selectedOrder.paymentStatus})
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setInvoiceOrder(selectedOrder)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 text-xs font-medium hover:bg-neutral-100 dark:hover:bg-neutral-800"
                  >
                    <Printer className="w-3.5 h-3.5" /> Printable Invoice
                  </button>
                  {(selectedOrder.status === 'Placed' || selectedOrder.status === 'Packed') && (
                    <button
                      type="button"
                      onClick={() => handleCancelOrReturn(selectedOrder, 'cancel')}
                      className="px-3.5 py-2 rounded-xl border border-red-300 dark:border-red-900 text-red-700 dark:text-red-400 text-xs font-medium"
                    >
                      Cancel Order
                    </button>
                  )}
                  {selectedOrder.status === 'Delivered' && (
                    <button
                      type="button"
                      onClick={() => handleCancelOrReturn(selectedOrder, 'return')}
                      className="px-3.5 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 text-xs font-medium"
                    >
                      Request Return
                    </button>
                  )}
                </div>
              </div>

              {/* Visual 5-step tracking timeline */}
              <div className="space-y-3">
                <p className="text-xs font-semibold text-neutral-500">Tracking Progress</p>
                <div className="grid grid-cols-5 gap-2">
                  {TRACKING_STAGES.map((stage, idx) => {
                    const currentIdx = TRACKING_STAGES.indexOf(selectedOrder.status);
                    const reached =
                      selectedOrder.status === 'Cancelled' || selectedOrder.status === 'Refunded'
                        ? idx === 0
                        : currentIdx >= idx;
                    return (
                      <div key={stage} className="space-y-1.5">
                        <div
                          className={`h-1.5 rounded-full ${
                            reached ? 'bg-[#1D4ED8]' : 'bg-neutral-200 dark:bg-neutral-800'
                          }`}
                        />
                        <p
                          className={`text-[11px] leading-tight ${
                            reached
                              ? 'font-semibold text-neutral-900 dark:text-neutral-100'
                              : 'text-neutral-400'
                          }`}
                        >
                          {stage}
                        </p>
                      </div>
                    );
                  })}
                </div>
                <div className="space-y-2 pt-2">
                  {selectedOrder.trackingTimeline.map((ev, idx) => (
                    <div key={idx} className="flex items-start gap-2.5 text-xs">
                      <Check className="w-3.5 h-3.5 text-[#1D4ED8] mt-0.5 shrink-0" />
                      <div>
                        <span className="font-semibold">{ev.status}</span> — {ev.note}{' '}
                        <span className="text-neutral-400">({formatDateTime(ev.timestamp)})</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Line items */}
              <div className="divide-y divide-neutral-200 dark:divide-neutral-800 border-t border-neutral-200 dark:border-neutral-800 pt-4">
                {selectedOrder.items.map((item, i) => (
                  <div key={i} className="py-3 flex items-center justify-between text-sm">
                    <div>
                      <Link
                        to={`/product/${item.productSlug}`}
                        className="font-medium hover:text-[#1D4ED8]"
                      >
                        {item.productName}
                      </Link>
                      <p className="text-xs text-neutral-500">
                        {item.variantName} · Qty {item.quantity}
                      </p>
                    </div>
                    <span className="font-semibold tabular-nums">
                      {formatINR(item.unitPrice * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Printable Invoice View */}
      {invoiceOrder && (
        <div className="bg-white text-neutral-900 border border-neutral-200 rounded-3xl p-8 sm:p-12 max-w-3xl mx-auto space-y-6">
          <div className="flex items-center justify-between no-print pb-4 border-b border-neutral-200">
            <button
              type="button"
              onClick={() => setInvoiceOrder(null)}
              className="text-sm font-medium text-neutral-600 hover:text-neutral-900"
            >
              ← Back to Orders
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#1D4ED8] text-white text-sm font-medium"
            >
              <Printer className="w-4 h-4" /> Print / Save PDF
            </button>
          </div>

          <div className="flex justify-between items-start">
            <div>
              <h2 className="font-display text-2xl font-bold">LUMEN TAX INVOICE</h2>
              <p className="text-xs text-neutral-600 mt-1">
                LUMEN Objects Pvt. Ltd. · Bengaluru, Karnataka · GSTIN: 29AABCL9012M1Z5
              </p>
            </div>
            <div className="text-right text-xs">
              <p className="font-mono font-semibold">{invoiceOrder.orderNumber}</p>
              <p className="text-neutral-600">Date: {formatDate(invoiceOrder.createdAt)}</p>
            </div>
          </div>

          <div className="text-sm border-t border-b border-neutral-200 py-4">
            <p className="font-semibold">Billed &amp; Shipped To:</p>
            <p>{invoiceOrder.shippingAddress.fullName}</p>
            <p className="text-neutral-600">
              {invoiceOrder.shippingAddress.line1}, {invoiceOrder.shippingAddress.city},{' '}
              {invoiceOrder.shippingAddress.state} — {invoiceOrder.shippingAddress.pinCode}
            </p>
          </div>

          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-neutral-200 text-left text-xs text-neutral-500">
                <th className="py-2">Item</th>
                <th className="py-2 text-right">Qty</th>
                <th className="py-2 text-right">Rate</th>
                <th className="py-2 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {invoiceOrder.items.map((item, idx) => (
                <tr key={idx}>
                  <td className="py-3">
                    {item.productName} ({item.variantName})
                  </td>
                  <td className="py-3 text-right tabular-nums">{item.quantity}</td>
                  <td className="py-3 text-right tabular-nums">{formatINR(item.unitPrice)}</td>
                  <td className="py-3 text-right tabular-nums">
                    {formatINR(item.unitPrice * item.quantity)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="ml-auto max-w-xs space-y-1.5 text-sm pt-4 border-t border-neutral-200">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span className="tabular-nums">{formatINR(invoiceOrder.subtotal)}</span>
            </div>
            {invoiceOrder.discount > 0 && (
              <div className="flex justify-between">
                <span>Discount ({invoiceOrder.couponCode})</span>
                <span className="tabular-nums">-{formatINR(invoiceOrder.discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-xs text-neutral-600">
              <span>Included 18% GST</span>
              <span className="tabular-nums">{formatINR(invoiceOrder.gstAmount)}</span>
            </div>
            <div className="flex justify-between">
              <span>Shipping</span>
              <span className="tabular-nums">
                {invoiceOrder.shippingFee === 0 ? 'Free' : formatINR(invoiceOrder.shippingFee)}
              </span>
            </div>
            <div className="flex justify-between font-bold text-base pt-2 border-t border-neutral-200">
              <span>Grand Total</span>
              <span className="tabular-nums">{formatINR(invoiceOrder.grandTotal)}</span>
            </div>
          </div>
        </div>
      )}

      {/* Tab: Wishlist */}
      {tab === 'wishlist' && (
        <div>
          {wishlistProducts.length === 0 ? (
            <div className="bg-white dark:bg-[#14161A] border border-neutral-200 dark:border-neutral-800 rounded-3xl p-12 text-center space-y-3">
              <Heart className="w-10 h-10 mx-auto text-neutral-400" strokeWidth={1.5} />
              <p className="text-sm text-neutral-500">Your wishlist is empty.</p>
              <Link
                to="/shop"
                className="inline-block px-5 py-2.5 rounded-xl bg-[#1D4ED8] text-white text-xs font-medium"
              >
                Explore Products
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {wishlistProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab: Saved Addresses */}
      {tab === 'addresses' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="font-display text-xl font-semibold">Saved Addresses</h2>
            <button
              type="button"
              onClick={() => setAddrFormOpen((v) => !v)}
              className="px-4 py-2 rounded-xl bg-[#1D4ED8] text-white text-xs font-semibold"
            >
              {addrFormOpen ? 'Cancel' : '+ Add Address'}
            </button>
          </div>

          {addrFormOpen && (
            <form
              onSubmit={handleSaveAddress}
              className="bg-white dark:bg-[#14161A] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 grid grid-cols-1 sm:grid-cols-2 gap-4"
            >
              <input
                type="text"
                value={addrName}
                onChange={(e) => setAddrName(e.target.value)}
                placeholder="Recipient Full Name"
                className="px-3.5 py-2 rounded-xl bg-[#FAF9F7] dark:bg-[#0E1014] border border-neutral-200 dark:border-neutral-800 text-sm"
              />
              <input
                type="tel"
                value={addrPhone}
                onChange={(e) => setAddrPhone(e.target.value)}
                placeholder="10-digit Mobile"
                className="px-3.5 py-2 rounded-xl bg-[#FAF9F7] dark:bg-[#0E1014] border border-neutral-200 dark:border-neutral-800 text-sm font-mono"
              />
              <input
                type="text"
                value={addrLine1}
                onChange={(e) => setAddrLine1(e.target.value)}
                placeholder="Street Address"
                className="sm:col-span-2 px-3.5 py-2 rounded-xl bg-[#FAF9F7] dark:bg-[#0E1014] border border-neutral-200 dark:border-neutral-800 text-sm"
              />
              <input
                type="text"
                value={addrCity}
                onChange={(e) => setAddrCity(e.target.value)}
                placeholder="City"
                className="px-3.5 py-2 rounded-xl bg-[#FAF9F7] dark:bg-[#0E1014] border border-neutral-200 dark:border-neutral-800 text-sm"
              />
              <input
                type="text"
                value={addrState}
                onChange={(e) => setAddrState(e.target.value)}
                placeholder="State"
                className="px-3.5 py-2 rounded-xl bg-[#FAF9F7] dark:bg-[#0E1014] border border-neutral-200 dark:border-neutral-800 text-sm"
              />
              <input
                type="text"
                value={addrPin}
                onChange={(e) => setAddrPin(e.target.value)}
                placeholder="6-Digit PIN Code"
                className="px-3.5 py-2 rounded-xl bg-[#FAF9F7] dark:bg-[#0E1014] border border-neutral-200 dark:border-neutral-800 text-sm font-mono"
              />
              <select
                value={addrLabel}
                onChange={(e) => setAddrLabel(e.target.value as 'Home' | 'Work' | 'Other')}
                className="px-3.5 py-2 rounded-xl bg-[#FAF9F7] dark:bg-[#0E1014] border border-neutral-200 dark:border-neutral-800 text-sm"
              >
                <option value="Home">Home</option>
                <option value="Work">Work</option>
                <option value="Other">Other</option>
              </select>
              {addrError && <p className="sm:col-span-2 text-xs text-red-600">{addrError}</p>}
              <button
                type="submit"
                className="sm:col-span-2 py-2.5 rounded-xl bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 text-sm font-semibold"
              >
                Save Address
              </button>
            </form>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {addresses.map((addr) => (
              <div
                key={addr.id}
                className="p-5 rounded-2xl bg-white dark:bg-[#14161A] border border-neutral-200 dark:border-neutral-800 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between text-xs font-semibold mb-1">
                    <span>{addr.label}</span>
                    {addr.isDefault && <span className="text-[#1D4ED8]">Default</span>}
                  </div>
                  <p className="text-sm font-semibold">{addr.fullName}</p>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1">
                    {addr.line1}, {addr.city}, {addr.state} — {addr.pinCode}
                  </p>
                  <p className="text-xs font-mono text-neutral-500 mt-1">+91 {addr.phone}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteAddress(addr.id)}
                  className="inline-flex items-center gap-1 text-xs text-red-600 dark:text-red-400 self-start"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Remove
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab: Settings */}
      {tab === 'settings' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <form
            onSubmit={handleUpdateProfile}
            className="bg-white dark:bg-[#14161A] border border-neutral-200 dark:border-neutral-800 rounded-3xl p-6 space-y-4"
          >
            <h2 className="font-display text-lg font-semibold flex items-center gap-2">
              <UserIcon className="w-4 h-4" /> Edit Profile
            </h2>
            <label className="block text-xs font-medium">
              Full Name
              <input
                type="text"
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                className="mt-1 w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F7] dark:bg-[#0E1014] border border-neutral-200 dark:border-neutral-800 text-sm"
              />
            </label>
            <label className="block text-xs font-medium">
              Mobile Number
              <input
                type="tel"
                value={profilePhone}
                onChange={(e) => setProfilePhone(e.target.value)}
                className="mt-1 w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F7] dark:bg-[#0E1014] border border-neutral-200 dark:border-neutral-800 text-sm font-mono"
              />
            </label>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold"
            >
              Save Changes
            </button>
          </form>

          <div className="bg-white dark:bg-[#14161A] border border-neutral-200 dark:border-neutral-800 rounded-3xl p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold">Appearance &amp; Session</h2>
            <div className="flex items-center justify-between py-2 border-b border-neutral-100 dark:border-neutral-800">
              <div>
                <p className="text-sm font-medium">Color Theme</p>
                <p className="text-xs text-neutral-500">Current: {theme === 'dark' ? 'Dark' : 'Light'}</p>
              </div>
              <button
                type="button"
                onClick={toggleTheme}
                className="px-4 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 text-xs font-medium"
              >
                Switch to {theme === 'dark' ? 'Light' : 'Dark'}
              </button>
            </div>
            <p className="text-xs text-neutral-500">
              Your account, saved addresses, bag, and orders are persisted in PostgreSQL and secured with Google Sign-In.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
