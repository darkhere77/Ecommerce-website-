import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bookmark, Minus, Plus, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { FREE_SHIPPING_THRESHOLD, formatINR } from '../../lib/format';
import { useApp } from '../../store/AppContext';
import { ProductImage } from '../ui/ProductImage';

export function CartDrawer() {
  const {
    isCartDrawerOpen,
    setCartDrawerOpen,
    cart,
    products,
    cartTotals,
    appliedCoupon,
    updateCartQuantity,
    removeCartItem,
    toggleSaveForLater,
    applyCouponCode,
    removeCoupon,
  } = useApp();

  const navigate = useNavigate();
  const [couponInput, setCouponInput] = useState('');
  const [couponError, setCouponError] = useState('');
  const [applying, setApplying] = useState(false);

  const activeItems = cart.filter((i) => !i.savedForLater);
  const savedItems = cart.filter((i) => i.savedForLater);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setApplying(true);
    setCouponError('');
    const res = await applyCouponCode(couponInput);
    setApplying(false);
    if (!res.success) {
      setCouponError(res.error || 'Invalid coupon.');
    } else {
      setCouponInput('');
    }
  };

  const progressPct = Math.min(
    100,
    Math.round(((FREE_SHIPPING_THRESHOLD - cartTotals.freeShippingRemaining) / FREE_SHIPPING_THRESHOLD) * 100)
  );

  return (
    <AnimatePresence>
      {isCartDrawerOpen && (
        <div className="fixed inset-0 z-50 no-print">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCartDrawerOpen(false)}
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            aria-label="Shopping bag drawer"
            className="fixed top-0 right-0 bottom-0 w-full max-w-md bg-white dark:bg-[#14161A] border-l border-neutral-200 dark:border-neutral-800 shadow-2xl flex flex-col"
          >
            <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-neutral-900 dark:text-neutral-100" />
                <h2 className="font-display text-lg font-semibold text-neutral-900 dark:text-neutral-100">
                  Your Bag
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setCartDrawerOpen(false)}
                aria-label="Close bag drawer"
                className="p-2 rounded-lg text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Free shipping progress */}
            {activeItems.length > 0 && (
              <div className="px-6 py-3 bg-[#FAF9F7] dark:bg-[#0E1014] border-b border-neutral-200/80 dark:border-neutral-800">
                <p className="text-xs text-neutral-700 dark:text-neutral-300 mb-1.5">
                  {cartTotals.freeShippingRemaining === 0
                    ? 'You unlocked free standard India shipping.'
                    : `Add ${formatINR(cartTotals.freeShippingRemaining)} more for free shipping.`}
                </p>
                <div className="h-1.5 w-full rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden">
                  <div
                    className="h-full bg-[#1D4ED8] dark:bg-blue-500 transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            )}

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
              {activeItems.length === 0 ? (
                <div className="py-16 text-center space-y-4">
                  <ShoppingBag className="w-10 h-10 mx-auto text-neutral-400" strokeWidth={1.5} />
                  <div>
                    <p className="text-base font-medium text-neutral-900 dark:text-neutral-100">
                      Your bag is empty
                    </p>
                    <p className="text-sm text-neutral-500 mt-1">
                      Explore precision audio, wearables, and home objects.
                    </p>
                  </div>
                  <Link
                    to="/shop"
                    onClick={() => setCartDrawerOpen(false)}
                    className="inline-block px-5 py-2.5 rounded-lg bg-[#1D4ED8] text-white text-sm font-medium hover:bg-[#1E40AF]"
                  >
                    Browse Catalog
                  </Link>
                </div>
              ) : (
                <ul className="divide-y divide-neutral-200/80 dark:divide-neutral-800">
                  {activeItems.map((item) => {
                    const product = products.find((p) => p.id === item.productId);
                    const variant = product?.variants.find((v) => v.id === item.variantId);
                    if (!product || !variant) return null;
                    const unitPrice = product.basePrice + variant.priceDelta;

                    return (
                      <li key={item.id} className="py-4 first:pt-0 flex gap-4">
                        <Link
                          to={`/product/${product.slug}`}
                          onClick={() => setCartDrawerOpen(false)}
                          className="w-20 h-20 rounded-xl overflow-hidden bg-neutral-100 dark:bg-neutral-900 shrink-0"
                        >
                          <ProductImage src={product.images[0]} alt={product.name} />
                        </Link>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <Link
                              to={`/product/${product.slug}`}
                              onClick={() => setCartDrawerOpen(false)}
                              className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 hover:text-[#1D4ED8] truncate"
                            >
                              {product.name}
                            </Link>
                            <span className="text-sm font-semibold tabular-nums text-neutral-900 dark:text-neutral-100 shrink-0">
                              {formatINR(unitPrice * item.quantity)}
                            </span>
                          </div>
                          <p className="text-xs text-neutral-500 mt-0.5">
                            {variant.name} · {formatINR(unitPrice)} each
                          </p>

                          <div className="mt-3 flex items-center justify-between gap-2">
                            <div className="inline-flex items-center border border-neutral-200 dark:border-neutral-700 rounded-lg">
                              <button
                                type="button"
                                onClick={() => updateCartQuantity(item.id, item.quantity - 1)}
                                aria-label={`Decrease quantity for ${product.name}`}
                                className="p-1.5 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="px-2.5 text-xs font-mono tabular-nums text-neutral-900 dark:text-neutral-100">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => updateCartQuantity(item.id, item.quantity + 1)}
                                aria-label={`Increase quantity for ${product.name}`}
                                className="p-1.5 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => toggleSaveForLater(item.id)}
                                className="inline-flex items-center gap-1 px-2 py-1 text-xs text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100"
                              >
                                <Bookmark className="w-3.5 h-3.5" />
                                Save
                              </button>
                              <button
                                type="button"
                                onClick={() => removeCartItem(item.id)}
                                aria-label={`Remove ${product.name}`}
                                className="p-1.5 text-neutral-400 hover:text-red-600"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}

              {savedItems.length > 0 && (
                <div className="pt-4 border-t border-neutral-200 dark:border-neutral-800">
                  <p className="text-xs font-semibold text-neutral-500 mb-3">
                    Saved for later ({savedItems.length})
                  </p>
                  <div className="space-y-3">
                    {savedItems.map((item) => {
                      const product = products.find((p) => p.id === item.productId);
                      const variant = product?.variants.find((v) => v.id === item.variantId);
                      if (!product || !variant) return null;
                      return (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-3 text-sm"
                        >
                          <div className="min-w-0">
                            <p className="font-medium text-neutral-800 dark:text-neutral-200 truncate">
                              {product.name}
                            </p>
                            <p className="text-xs text-neutral-500">
                              {variant.name} · {formatINR(product.basePrice + variant.priceDelta)}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => toggleSaveForLater(item.id)}
                            className="text-xs font-medium text-[#1D4ED8] dark:text-blue-400 hover:underline shrink-0"
                          >
                            Move to bag
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {activeItems.length > 0 && (
              <div className="p-6 border-t border-neutral-200 dark:border-neutral-800 bg-[#FAF9F7] dark:bg-[#0E1014] space-y-4">
                {/* Coupon form */}
                {appliedCoupon ? (
                  <div className="flex items-center justify-between text-xs bg-white dark:bg-[#14161A] border border-neutral-200 dark:border-neutral-800 rounded-lg px-3 py-2">
                    <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700 dark:text-emerald-400">
                      <Tag className="w-3.5 h-3.5" />
                      {appliedCoupon.code} applied (-{formatINR(cartTotals.discount)})
                    </span>
                    <button
                      type="button"
                      onClick={removeCoupon}
                      className="text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleApplyCoupon} className="space-y-1">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value)}
                        placeholder="Promo code (e.g. WELCOME10)"
                        aria-label="Coupon code"
                        className="flex-1 px-3 py-2 rounded-lg bg-white dark:bg-[#14161A] border border-neutral-200 dark:border-neutral-800 text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                      />
                      <button
                        type="submit"
                        disabled={applying}
                        className="px-3.5 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 text-xs font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                      >
                        Apply
                      </button>
                    </div>
                    {couponError && (
                      <p className="text-xs text-red-600 dark:text-red-400">{couponError}</p>
                    )}
                  </form>
                )}

                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between text-neutral-600 dark:text-neutral-400">
                    <span>Subtotal (incl. 18% GST: {formatINR(cartTotals.gstAmount)})</span>
                    <span className="tabular-nums">{formatINR(cartTotals.subtotal)}</span>
                  </div>
                  {cartTotals.discount > 0 && (
                    <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                      <span>Coupon Discount</span>
                      <span className="tabular-nums">-{formatINR(cartTotals.discount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-neutral-600 dark:text-neutral-400">
                    <span>Standard Shipping</span>
                    <span className="tabular-nums">
                      {cartTotals.shippingFee === 0 ? 'Free' : formatINR(cartTotals.shippingFee)}
                    </span>
                  </div>
                  <div className="flex justify-between font-semibold text-base text-neutral-900 dark:text-neutral-100 pt-2 border-t border-neutral-200 dark:border-neutral-800">
                    <span>Total</span>
                    <span className="tabular-nums">{formatINR(cartTotals.grandTotal)}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <Link
                    to="/cart"
                    onClick={() => setCartDrawerOpen(false)}
                    className="text-center py-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 text-sm font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                  >
                    Full Bag
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setCartDrawerOpen(false);
                      navigate('/checkout');
                    }}
                    className="py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-medium transition-colors"
                  >
                    Checkout
                  </button>
                </div>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
