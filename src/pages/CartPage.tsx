import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Bookmark, Minus, Plus, ShoppingBag, Tag, Trash2 } from 'lucide-react';
import { formatINR } from '../lib/format';
import { useApp } from '../store/AppContext';
import { ProductImage } from '../components/ui/ProductImage';

export default function CartPage() {
  const {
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

  const activeItems = cart.filter((i) => !i.savedForLater);
  const savedItems = cart.filter((i) => i.savedForLater);

  const handleCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setCouponError('');
    const res = await applyCouponCode(couponInput);
    if (!res.success) setCouponError(res.error || 'Invalid coupon');
    else setCouponInput('');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-10">
      <div className="flex items-end justify-between border-b border-neutral-200 dark:border-neutral-800 pb-5">
        <div>
          <h1 className="font-display text-3xl font-semibold text-neutral-900 dark:text-neutral-100">
            Shopping Bag
          </h1>
          <p className="text-sm text-neutral-500 mt-1">
            Free standard shipping across India on orders ₹999+
          </p>
        </div>
        <Link to="/shop" className="text-sm font-medium text-[#1D4ED8] dark:text-blue-400 hover:underline">
          Continue Shopping
        </Link>
      </div>

      {activeItems.length === 0 ? (
        <div className="bg-white dark:bg-[#14161A] border border-neutral-200 dark:border-neutral-800 rounded-3xl p-14 text-center space-y-4">
          <ShoppingBag className="w-12 h-12 mx-auto text-neutral-400" strokeWidth={1.5} />
          <h2 className="font-display text-xl font-semibold">Your bag is currently empty</h2>
          <p className="text-sm text-neutral-500 max-w-md mx-auto">
            Add headphones, wearables, lamps, or carry essentials to see GST breakdown and checkout options.
          </p>
          <Link
            to="/shop"
            className="inline-block px-6 py-3 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF]"
          >
            Browse Products
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 bg-white dark:bg-[#14161A] border border-neutral-200/80 dark:border-neutral-800 rounded-3xl divide-y divide-neutral-200 dark:divide-neutral-800">
            {activeItems.map((item) => {
              const product = products.find((p) => p.id === item.productId);
              const variant = product?.variants.find((v) => v.id === item.variantId);
              if (!product || !variant) return null;
              const unitPrice = product.basePrice + variant.priceDelta;

              return (
                <div key={item.id} className="p-6 flex flex-col sm:flex-row gap-5">
                  <Link
                    to={`/product/${product.slug}`}
                    className="w-28 h-24 rounded-xl overflow-hidden bg-neutral-100 dark:bg-neutral-900 shrink-0"
                  >
                    <ProductImage src={product.images[0]} alt={product.name} />
                  </Link>
                  <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-xs text-neutral-500">
                          {product.brand} · {variant.name}
                        </p>
                        <Link
                          to={`/product/${product.slug}`}
                          className="text-base font-semibold text-neutral-900 dark:text-neutral-100 hover:text-[#1D4ED8]"
                        >
                          {product.name}
                        </Link>
                      </div>
                      <span className="text-base font-semibold tabular-nums">
                        {formatINR(unitPrice * item.quantity)}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="inline-flex items-center border border-neutral-200 dark:border-neutral-700 rounded-lg">
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(item.id, item.quantity - 1)}
                          aria-label={`Decrease ${product.name} quantity`}
                          className="p-2"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-3 text-sm font-mono tabular-nums">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(item.id, item.quantity + 1)}
                          aria-label={`Increase ${product.name} quantity`}
                          className="p-2"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center gap-4 text-xs">
                        <button
                          type="button"
                          onClick={() => toggleSaveForLater(item.id)}
                          className="inline-flex items-center gap-1 text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white"
                        >
                          <Bookmark className="w-3.5 h-3.5" /> Save for later
                        </button>
                        <button
                          type="button"
                          onClick={() => removeCartItem(item.id)}
                          className="inline-flex items-center gap-1 text-red-600 dark:text-red-400 hover:underline"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Remove
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <aside className="lg:col-span-4 bg-white dark:bg-[#14161A] border border-neutral-200/80 dark:border-neutral-800 rounded-3xl p-6 space-y-5">
            <h2 className="font-display text-lg font-semibold">Order Summary</h2>

            {appliedCoupon ? (
              <div className="flex items-center justify-between text-xs bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 rounded-xl px-3.5 py-2.5 text-emerald-800 dark:text-emerald-300">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <Tag className="w-3.5 h-3.5" /> {appliedCoupon.code} (-{formatINR(cartTotals.discount)})
                </span>
                <button type="button" onClick={removeCoupon} className="underline">
                  Remove
                </button>
              </div>
            ) : (
              <form onSubmit={handleCoupon} className="space-y-1.5">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="Coupon (WELCOME10, FLAT200)"
                    className="flex-1 px-3 py-2 rounded-xl bg-[#FAF9F7] dark:bg-[#0E1014] border border-neutral-200 dark:border-neutral-800 text-sm"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 text-sm font-medium hover:bg-neutral-100 dark:hover:bg-neutral-800"
                  >
                    Apply
                  </button>
                </div>
                {couponError && <p className="text-xs text-red-600 dark:text-red-400">{couponError}</p>}
              </form>
            )}

            <dl className="space-y-2.5 text-sm pt-2 border-t border-neutral-200 dark:border-neutral-800">
              <div className="flex justify-between text-neutral-600 dark:text-neutral-400">
                <dt>Subtotal</dt>
                <dd className="tabular-nums">{formatINR(cartTotals.subtotal)}</dd>
              </div>
              {cartTotals.discount > 0 && (
                <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                  <dt>Discount</dt>
                  <dd className="tabular-nums">-{formatINR(cartTotals.discount)}</dd>
                </div>
              )}
              <div className="flex justify-between text-neutral-500 text-xs">
                <dt>Taxable Value</dt>
                <dd className="tabular-nums">{formatINR(cartTotals.taxableValue)}</dd>
              </div>
              <div className="flex justify-between text-neutral-500 text-xs">
                <dt>Included 18% GST</dt>
                <dd className="tabular-nums">{formatINR(cartTotals.gstAmount)}</dd>
              </div>
              <div className="flex justify-between text-neutral-600 dark:text-neutral-400">
                <dt>Shipping</dt>
                <dd className="tabular-nums">
                  {cartTotals.shippingFee === 0 ? 'Free' : formatINR(cartTotals.shippingFee)}
                </dd>
              </div>
              <div className="flex justify-between text-base font-bold text-neutral-900 dark:text-neutral-100 pt-3 border-t border-neutral-200 dark:border-neutral-800">
                <dt>Grand Total</dt>
                <dd className="tabular-nums">{formatINR(cartTotals.grandTotal)}</dd>
              </div>
            </dl>

            <button
              type="button"
              onClick={() => navigate('/checkout')}
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-semibold transition-colors"
            >
              Proceed to Checkout <ArrowRight className="w-4 h-4" />
            </button>
          </aside>
        </div>
      )}

      {savedItems.length > 0 && (
        <section className="space-y-4 pt-4">
          <h2 className="font-display text-xl font-semibold">Saved for Later ({savedItems.length})</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {savedItems.map((item) => {
              const product = products.find((p) => p.id === item.productId);
              const variant = product?.variants.find((v) => v.id === item.variantId);
              if (!product || !variant) return null;
              return (
                <div
                  key={item.id}
                  className="p-4 rounded-2xl bg-white dark:bg-[#14161A] border border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">{product.name}</p>
                    <p className="text-xs text-neutral-500">
                      {variant.name} · {formatINR(product.basePrice + variant.priceDelta)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleSaveForLater(item.id)}
                    className="px-3 py-1.5 rounded-lg bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 text-xs font-medium shrink-0"
                  >
                    Move to bag
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
