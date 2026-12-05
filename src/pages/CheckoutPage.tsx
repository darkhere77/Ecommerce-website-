import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CheckCircle2, MapPin, ShieldCheck, Tag, Truck } from 'lucide-react';
import { calculateCartTotals, formatINR } from '../lib/format';
import { authService } from '../services/authService';
import { orderService } from '../services/orderService';
import { useApp } from '../store/AppContext';
import type { Address, Order, PaymentMethod, ShippingMethod } from '../types';
import { RazorpayModal } from '../components/checkout/RazorpayModal';

const addressSchema = z.object({
  label: z.enum(['Home', 'Work', 'Other']),
  fullName: z.string().min(2, 'Full name is required.'),
  phone: z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number.'),
  line1: z.string().min(5, 'Street address is required.'),
  line2: z.string().optional(),
  city: z.string().min(2, 'City is required.'),
  state: z.string().min(2, 'State is required.'),
  pinCode: z.string().regex(/^\d{6}$/, 'Enter a valid 6-digit Indian PIN code.'),
});

type AddressForm = z.infer<typeof addressSchema>;

const STEPS = ['Address', 'Shipping', 'Payment', 'Review', 'Confirmation'] as const;

export default function CheckoutPage() {
  const {
    user,
    cart,
    products,
    appliedCoupon,
    applyCouponCode,
    removeCoupon,
    clearActiveCart,
    refreshCatalog,
    signInWithGoogle,
    showToast,
  } = useApp();

  const navigate = useNavigate();
  const [step, setStep] = useState<number>(0);
  const [savedAddresses, setSavedAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('new');
  const [saveNewAddress, setSaveNewAddress] = useState<boolean>(true);
  const [shippingAddress, setShippingAddress] = useState<AddressForm | null>(null);
  const [shippingMethod, setShippingMethod] = useState<ShippingMethod>('standard');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [couponInput, setCouponInput] = useState('');
  const [couponError, setCouponError] = useState('');

  const [pendingOrder, setPendingOrder] = useState<{ order: Order; paymentId: string } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);
  const [creatingOrder, setCreatingOrder] = useState(false);
  const [signingIn, setSigningIn] = useState(false);

  const activeItems = useMemo(() => cart.filter((i) => !i.savedForLater), [cart]);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AddressForm>({
    resolver: zodResolver(addressSchema),
    defaultValues: {
      label: 'Home',
      fullName: user?.name || '',
      phone: user?.phone || '',
      line1: '',
      line2: '',
      city: '',
      state: '',
      pinCode: '',
    },
  });

  useEffect(() => {
    if (!user) return;
    authService.getAddresses(user.id).then((res) => {
      if (res.success && res.data && res.data.length > 0) {
        setSavedAddresses(res.data);
        const def = res.data.find((a) => a.isDefault) ?? res.data[0];
        setSelectedAddressId(def.id);
        setShippingAddress({
          label: def.label,
          fullName: def.fullName,
          phone: def.phone,
          line1: def.line1,
          line2: def.line2 || '',
          city: def.city,
          state: def.state,
          pinCode: def.pinCode,
        });
      } else {
        setSelectedAddressId('new');
        reset({
          label: 'Home',
          fullName: user.name,
          phone: user.phone,
          line1: '',
          line2: '',
          city: '',
          state: '',
          pinCode: '',
        });
      }
    });
  }, [reset, user]);

  const lineItems = useMemo(() => {
    return activeItems.map((item) => {
      const prod = products.find((p) => p.id === item.productId);
      const variant = prod?.variants.find((v) => v.id === item.variantId);
      return {
        product: prod,
        variant,
        unitPrice: prod ? prod.basePrice + (variant?.priceDelta ?? 0) : 0,
        quantity: item.quantity,
      };
    });
  }, [activeItems, products]);

  const totals = useMemo(
    () =>
      calculateCartTotals({
        items: lineItems.map((l) => ({ unitPrice: l.unitPrice, quantity: l.quantity })),
        coupon: appliedCoupon,
        shippingMethod,
      }),
    [appliedCoupon, lineItems, shippingMethod]
  );

  if (activeItems.length === 0 && !confirmedOrder) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-20 text-center space-y-4">
        <h1 className="font-display text-2xl font-semibold">Your bag is empty</h1>
        <p className="text-sm text-neutral-500">Add items before proceeding to checkout.</p>
        <Link
          to="/shop"
          className="inline-block px-5 py-2.5 rounded-xl bg-[#1D4ED8] text-white text-sm font-medium"
        >
          Browse Catalog
        </Link>
      </div>
    );
  }

  const handleSelectSavedAddress = (addr: Address) => {
    setSelectedAddressId(addr.id);
    setShippingAddress({
      label: addr.label,
      fullName: addr.fullName,
      phone: addr.phone,
      line1: addr.line1,
      line2: addr.line2 || '',
      city: addr.city,
      state: addr.state,
      pinCode: addr.pinCode,
    });
  };

  const handleAddressFormSubmit = async (data: AddressForm) => {
    setShippingAddress(data);
    if (user && saveNewAddress) {
      const saveRes = await authService.saveAddress(user.id, {
        ...data,
        isDefault: savedAddresses.length === 0,
      });
      if (saveRes.success && saveRes.data) {
        const refreshed = await authService.getAddresses(user.id);
        if (refreshed.success && refreshed.data) {
          setSavedAddresses(refreshed.data);
        } else {
          setSavedAddresses((prev) => [...prev, saveRes.data!]);
        }
        setSelectedAddressId(saveRes.data.id);
      } else if (saveRes.error) {
        showToast(saveRes.error, 'error');
      }
    }
    setStep(1);
  };

  const handleCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setCouponError('');
    const res = await applyCouponCode(couponInput);
    if (!res.success) setCouponError(res.error || 'Invalid coupon.');
    else setCouponInput('');
  };

  const handleCheckoutSignIn = async () => {
    setSigningIn(true);
    const res = await signInWithGoogle();
    setSigningIn(false);
    if (!res.success) {
      showToast(res.error || 'Could not sign in with Google.', 'error');
    }
  };

  const handleOpenGateway = async () => {
    if (!user) {
      showToast('Please sign in with Google before placing your order.', 'info');
      return;
    }
    if (!shippingAddress) {
      setStep(0);
      return;
    }
    setCreatingOrder(true);
    const res = await orderService.createPendingOrderAndPayment({
      customerName: shippingAddress.fullName,
      cartItems: activeItems,
      shippingAddress,
      shippingMethod,
      couponCode: appliedCoupon?.code,
      paymentMethod,
    });
    setCreatingOrder(false);

    if (!res.success || !res.data) {
      showToast(res.error || 'Unable to start payment.', 'error');
      return;
    }

    setPendingOrder(res.data);
    setModalOpen(true);
  };

  const handleResolveGatewayOutcome = async (params: {
    method: PaymentMethod;
    outcome: 'success' | 'failure' | 'pending';
    failureReason?: string;
  }) => {
    if (!pendingOrder) return { success: false, error: 'Missing order reference.' };
    const res = await orderService.finalizeOrderPayment({
      orderId: pendingOrder.order.id,
      paymentId: pendingOrder.paymentId,
      method: params.method,
      outcome: params.outcome,
      failureReason: params.failureReason,
    });

    if (!res.success || !res.data) {
      return { success: false, error: res.error || 'Payment verification failed.' };
    }

    setModalOpen(false);
    setConfirmedOrder(res.data);
    clearActiveCart();
    await refreshCatalog();
    setStep(4);
    showToast(`Order ${res.data.orderNumber} confirmed!`, 'success');
    return { success: true };
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      {/* Progress Stepper */}
      <nav aria-label="Checkout steps" className="flex flex-wrap items-center gap-2 sm:gap-4 pb-6 border-b border-neutral-200 dark:border-neutral-800">
        {STEPS.map((label, idx) => {
          const active = idx === step;
          const done = idx < step;
          return (
            <div key={label} className="flex items-center gap-2">
              <span
                className={`w-6 h-6 rounded-full text-xs font-mono flex items-center justify-center ${
                  active
                    ? 'bg-[#1D4ED8] text-white font-semibold'
                    : done
                      ? 'bg-emerald-600 text-white'
                      : 'bg-neutral-200 dark:bg-neutral-800 text-neutral-500'
                }`}
              >
                {idx + 1}
              </span>
              <span
                className={`text-sm ${
                  active
                    ? 'font-semibold text-neutral-900 dark:text-neutral-100'
                    : 'text-neutral-500'
                }`}
              >
                {label}
              </span>
              {idx < STEPS.length - 1 && (
                <span className="text-neutral-300 dark:text-neutral-700 hidden sm:inline">/</span>
              )}
            </div>
          );
        })}
      </nav>

      {/* Step 4: Confirmation */}
      {step === 4 && confirmedOrder ? (
        <div className="max-w-2xl mx-auto bg-white dark:bg-[#14161A] border border-neutral-200 dark:border-neutral-800 rounded-3xl p-8 sm:p-10 space-y-6 text-center">
          <CheckCircle2 className="w-14 h-14 mx-auto text-emerald-600" strokeWidth={1.5} />
          <div className="space-y-2">
            <p className="text-xs font-mono text-neutral-500">ORDER CONFIRMED</p>
            <h1 className="font-display text-3xl font-bold">
              Thank you, {confirmedOrder.customerName}
            </h1>
            <p className="text-sm text-neutral-600 dark:text-neutral-400">
              Order <strong className="font-mono text-neutral-900 dark:text-white">{confirmedOrder.orderNumber}</strong> · Payment Status:{' '}
              <strong>{confirmedOrder.paymentStatus}</strong> ({confirmedOrder.paymentMethod})
            </p>
          </div>

          <div className="text-left p-5 rounded-2xl bg-[#FAF9F7] dark:bg-[#0E1014] border border-neutral-200 dark:border-neutral-800 space-y-2 text-sm">
            <p className="font-semibold">Shipping to {confirmedOrder.shippingAddress.fullName}</p>
            <p className="text-neutral-600 dark:text-neutral-400">
              {confirmedOrder.shippingAddress.line1}, {confirmedOrder.shippingAddress.city},{' '}
              {confirmedOrder.shippingAddress.state} — {confirmedOrder.shippingAddress.pinCode}
            </p>
            <p className="font-semibold pt-2 tabular-nums">
              Total: {formatINR(confirmedOrder.grandTotal)} (incl. GST {formatINR(confirmedOrder.gstAmount)})
            </p>
          </div>

          <div className="flex flex-wrap justify-center gap-3">
            {user ? (
              <button
                type="button"
                onClick={() => navigate('/account')}
                className="px-6 py-3 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF]"
              >
                Track Order &amp; Invoice
              </button>
            ) : (
              <Link
                to="/login"
                className="px-6 py-3 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF]"
              >
                Sign In to Track Order
              </Link>
            )}
            <Link
              to="/shop"
              className="px-6 py-3 rounded-xl border border-neutral-300 dark:border-neutral-700 text-sm font-medium"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 bg-white dark:bg-[#14161A] border border-neutral-200/80 dark:border-neutral-800 rounded-3xl p-6 sm:p-8 space-y-6">
            {/* Step 0: Address */}
            {step === 0 && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h1 className="font-display text-2xl font-semibold">Delivery Address</h1>
                  {!user && (
                    <button
                      type="button"
                      disabled={signingIn}
                      onClick={handleCheckoutSignIn}
                      className="text-xs font-semibold text-[#1D4ED8] hover:underline disabled:opacity-50"
                    >
                      {signingIn ? 'Connecting Google...' : 'Continue with Google to load saved addresses'}
                    </button>
                  )}
                </div>

                {savedAddresses.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {savedAddresses.map((addr) => {
                      const active = selectedAddressId === addr.id;
                      return (
                        <button
                          key={addr.id}
                          type="button"
                          onClick={() => handleSelectSavedAddress(addr)}
                          className={`p-4 rounded-2xl border text-left transition-colors ${
                            active
                              ? 'border-[#1D4ED8] bg-blue-50/60 dark:bg-blue-950/30'
                              : 'border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800/50'
                          }`}
                        >
                          <div className="flex items-center justify-between text-xs font-semibold mb-1">
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="w-3.5 h-3.5 text-[#1D4ED8]" /> {addr.label}
                            </span>
                            {addr.isDefault && <span className="text-neutral-500">Default</span>}
                          </div>
                          <p className="text-sm font-semibold">{addr.fullName}</p>
                          <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-0.5">
                            {addr.line1}, {addr.city}, {addr.state} — {addr.pinCode}
                          </p>
                          <p className="text-xs font-mono text-neutral-500 mt-1">+91 {addr.phone}</p>
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => setSelectedAddressId('new')}
                      className={`p-4 rounded-2xl border border-dashed text-left flex items-center justify-center text-sm font-medium ${
                        selectedAddressId === 'new'
                          ? 'border-[#1D4ED8] text-[#1D4ED8]'
                          : 'border-neutral-300 dark:border-neutral-700 text-neutral-600 dark:text-neutral-400'
                      }`}
                    >
                      + Use a different address
                    </button>
                  </div>
                )}

                {selectedAddressId !== 'new' && shippingAddress ? (
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="px-6 py-3 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-semibold"
                    >
                      Continue to Shipping Method
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit(handleAddressFormSubmit)} className="grid grid-cols-1 sm:grid-cols-2 gap-4" noValidate>
                    <label className="block text-xs font-medium">
                      Full Name
                      <input
                        type="text"
                        {...register('fullName')}
                        className="mt-1 w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F7] dark:bg-[#0E1014] border border-neutral-200 dark:border-neutral-800 text-sm"
                      />
                      {errors.fullName && <span className="text-xs text-red-600">{errors.fullName.message}</span>}
                    </label>
                    <label className="block text-xs font-medium">
                      10-Digit Mobile (India)
                      <input
                        type="tel"
                        {...register('phone')}
                        placeholder="9876543210"
                        className="mt-1 w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F7] dark:bg-[#0E1014] border border-neutral-200 dark:border-neutral-800 text-sm font-mono"
                      />
                      {errors.phone && <span className="text-xs text-red-600">{errors.phone.message}</span>}
                    </label>
                    <label className="sm:col-span-2 block text-xs font-medium">
                      Address Line 1
                      <input
                        type="text"
                        {...register('line1')}
                        placeholder="Flat / House No., Building, Street"
                        className="mt-1 w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F7] dark:bg-[#0E1014] border border-neutral-200 dark:border-neutral-800 text-sm"
                      />
                      {errors.line1 && <span className="text-xs text-red-600">{errors.line1.message}</span>}
                    </label>
                    <label className="block text-xs font-medium">
                      City
                      <input
                        type="text"
                        {...register('city')}
                        placeholder="Bengaluru"
                        className="mt-1 w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F7] dark:bg-[#0E1014] border border-neutral-200 dark:border-neutral-800 text-sm"
                      />
                      {errors.city && <span className="text-xs text-red-600">{errors.city.message}</span>}
                    </label>
                    <label className="block text-xs font-medium">
                      State
                      <input
                        type="text"
                        {...register('state')}
                        placeholder="Karnataka"
                        className="mt-1 w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F7] dark:bg-[#0E1014] border border-neutral-200 dark:border-neutral-800 text-sm"
                      />
                      {errors.state && <span className="text-xs text-red-600">{errors.state.message}</span>}
                    </label>
                    <label className="block text-xs font-medium">
                      6-Digit PIN Code
                      <input
                        type="text"
                        {...register('pinCode')}
                        placeholder="560038"
                        className="mt-1 w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F7] dark:bg-[#0E1014] border border-neutral-200 dark:border-neutral-800 text-sm font-mono"
                      />
                      {errors.pinCode && <span className="text-xs text-red-600">{errors.pinCode.message}</span>}
                    </label>
                    <label className="block text-xs font-medium">
                      Address Label
                      <select
                        {...register('label')}
                        className="mt-1 w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F7] dark:bg-[#0E1014] border border-neutral-200 dark:border-neutral-800 text-sm"
                      >
                        <option value="Home">Home</option>
                        <option value="Work">Work</option>
                        <option value="Other">Other</option>
                      </select>
                    </label>

                    {user && (
                      <label className="sm:col-span-2 flex items-center gap-2 text-xs text-neutral-600 dark:text-neutral-400">
                        <input
                          type="checkbox"
                          checked={saveNewAddress}
                          onChange={(e) => setSaveNewAddress(e.target.checked)}
                          className="w-4 h-4 rounded accent-[#1D4ED8]"
                        />
                        Save this address to my account
                      </label>
                    )}

                    <div className="sm:col-span-2 pt-2">
                      <button
                        type="submit"
                        className="px-6 py-3 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-semibold"
                      >
                        Save &amp; Continue
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}

            {/* Step 1: Shipping Method */}
            {step === 1 && (
              <div className="space-y-6">
                <h1 className="font-display text-2xl font-semibold">Shipping Method</h1>
                <div className="space-y-3">
                  <button
                    type="button"
                    onClick={() => setShippingMethod('standard')}
                    className={`w-full p-4 rounded-2xl border flex items-center justify-between text-left ${
                      shippingMethod === 'standard'
                        ? 'border-[#1D4ED8] bg-blue-50/60 dark:bg-blue-950/30'
                        : 'border-neutral-200 dark:border-neutral-800'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-semibold flex items-center gap-2">
                        <Truck className="w-4 h-4 text-[#1D4ED8]" /> Standard Insured Courier (3–5 Days)
                      </p>
                      <p className="text-xs text-neutral-500 mt-0.5">
                        Free on orders above ₹999, otherwise ₹79.
                      </p>
                    </div>
                    <span className="font-semibold tabular-nums text-sm">
                      {totals.freeShippingRemaining === 0 ? 'Free' : formatINR(79)}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShippingMethod('express')}
                    className={`w-full p-4 rounded-2xl border flex items-center justify-between text-left ${
                      shippingMethod === 'express'
                        ? 'border-[#1D4ED8] bg-blue-50/60 dark:bg-blue-950/30'
                        : 'border-neutral-200 dark:border-neutral-800'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-semibold">Air Express Priority (1–2 Days)</p>
                      <p className="text-xs text-neutral-500 mt-0.5">
                        Dedicated priority dispatch across major metros.
                      </p>
                    </div>
                    <span className="font-semibold tabular-nums text-sm">{formatINR(199)}</span>
                  </button>
                </div>

                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setStep(0)}
                    className="px-5 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 text-sm font-medium"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="px-6 py-2.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-semibold"
                  >
                    Continue to Payment
                  </button>
                </div>
              </div>
            )}

            {/* Step 2: Payment Method */}
            {step === 2 && (
              <div className="space-y-6">
                <h1 className="font-display text-2xl font-semibold">Payment Method</h1>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(
                    [
                      { id: 'UPI', label: 'UPI (GPay / PhonePe / BHIM)', desc: 'Instant VPA verification' },
                      { id: 'Card', label: 'Credit / Debit Card', desc: 'Visa, Mastercard, RuPay' },
                      { id: 'NetBanking', label: 'Net Banking', desc: 'All major Indian banks' },
                      { id: 'Wallet', label: 'Digital Wallets', desc: 'Amazon Pay, Paytm' },
                      { id: 'COD', label: 'Cash on Delivery', desc: 'Pay via cash or UPI at door' },
                    ] as const
                  ).map((pm) => (
                    <button
                      key={pm.id}
                      type="button"
                      onClick={() => setPaymentMethod(pm.id)}
                      className={`p-4 rounded-2xl border text-left ${
                        paymentMethod === pm.id
                          ? 'border-[#1D4ED8] bg-blue-50/60 dark:bg-blue-950/30'
                          : 'border-neutral-200 dark:border-neutral-800'
                      }`}
                    >
                      <p className="text-sm font-semibold">{pm.label}</p>
                      <p className="text-xs text-neutral-500 mt-0.5">{pm.desc}</p>
                    </button>
                  ))}
                </div>

                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="px-5 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 text-sm font-medium"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="px-6 py-2.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-semibold"
                  >
                    Review Order
                  </button>
                </div>
              </div>
            )}

            {/* Step 3: Review & Pay */}
            {step === 3 && shippingAddress && (
              <div className="space-y-6">
                <h1 className="font-display text-2xl font-semibold">Review &amp; Confirm</h1>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  <div className="p-4 rounded-2xl bg-[#FAF9F7] dark:bg-[#0E1014] border border-neutral-200 dark:border-neutral-800 space-y-1">
                    <p className="text-xs font-semibold text-neutral-500">Delivering To</p>
                    <p className="font-semibold">{shippingAddress.fullName}</p>
                    <p className="text-neutral-600 dark:text-neutral-400 text-xs">
                      {shippingAddress.line1}, {shippingAddress.city}, {shippingAddress.state} — {shippingAddress.pinCode}
                    </p>
                    <p className="text-xs font-mono text-neutral-500">+91 {shippingAddress.phone}</p>
                  </div>
                  <div className="p-4 rounded-2xl bg-[#FAF9F7] dark:bg-[#0E1014] border border-neutral-200 dark:border-neutral-800 space-y-1">
                    <p className="text-xs font-semibold text-neutral-500">Shipping &amp; Payment</p>
                    <p className="font-semibold capitalize">{shippingMethod} Courier</p>
                    <p className="text-xs text-neutral-600 dark:text-neutral-400">
                      Method: {paymentMethod} (Razorpay Test Checkout)
                    </p>
                  </div>
                </div>

                <div className="divide-y divide-neutral-200 dark:divide-neutral-800 border border-neutral-200 dark:border-neutral-800 rounded-2xl">
                  {lineItems.map((l, idx) => (
                    <div key={idx} className="p-4 flex items-center justify-between gap-4 text-sm">
                      <div>
                        <p className="font-medium">{l.product?.name}</p>
                        <p className="text-xs text-neutral-500">
                          {l.variant?.name} · Qty {l.quantity}
                        </p>
                      </div>
                      <span className="font-semibold tabular-nums">
                        {formatINR(l.unitPrice * l.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                {!user && (
                  <div className="p-4 rounded-2xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm">
                    <div>
                      <p className="font-semibold text-neutral-900 dark:text-neutral-100">
                        Sign in required to place your order
                      </p>
                      <p className="text-xs text-neutral-600 dark:text-neutral-400">
                        Your bag stays synced automatically when you authenticate with Google.
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={signingIn}
                      onClick={handleCheckoutSignIn}
                      className="px-4 py-2 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold shrink-0 disabled:opacity-50"
                    >
                      {signingIn ? 'Signing in...' : 'Continue with Google'}
                    </button>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="px-5 py-3 rounded-xl border border-neutral-300 dark:border-neutral-700 text-sm font-medium"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    disabled={creatingOrder || !user}
                    onClick={handleOpenGateway}
                    className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-6 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-semibold disabled:opacity-50"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    {creatingOrder
                      ? 'Initializing Gateway...'
                      : !user
                        ? 'Sign in with Google to Pay'
                        : `Proceed to Pay ${formatINR(totals.grandTotal)}`}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right Summary */}
          <aside className="lg:col-span-4 bg-white dark:bg-[#14161A] border border-neutral-200/80 dark:border-neutral-800 rounded-3xl p-6 space-y-5">
            <h2 className="font-display text-lg font-semibold">Price Summary</h2>

            {appliedCoupon ? (
              <div className="flex items-center justify-between text-xs bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 rounded-xl px-3.5 py-2.5 text-emerald-800 dark:text-emerald-300">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <Tag className="w-3.5 h-3.5" /> {appliedCoupon.code} (-{formatINR(totals.discount)})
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
                    placeholder="Coupon (WELCOME10)"
                    className="flex-1 px-3 py-2 rounded-xl bg-[#FAF9F7] dark:bg-[#0E1014] border border-neutral-200 dark:border-neutral-800 text-xs"
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 text-xs font-medium"
                  >
                    Apply
                  </button>
                </div>
                {couponError && <p className="text-xs text-red-600">{couponError}</p>}
              </form>
            )}

            <dl className="space-y-2 text-sm pt-2 border-t border-neutral-200 dark:border-neutral-800">
              <div className="flex justify-between text-neutral-600 dark:text-neutral-400">
                <dt>Items Subtotal</dt>
                <dd className="tabular-nums">{formatINR(totals.subtotal)}</dd>
              </div>
              {totals.discount > 0 && (
                <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                  <dt>Coupon Discount</dt>
                  <dd className="tabular-nums">-{formatINR(totals.discount)}</dd>
                </div>
              )}
              <div className="flex justify-between text-xs text-neutral-500">
                <dt>Taxable Value</dt>
                <dd className="tabular-nums">{formatINR(totals.taxableValue)}</dd>
              </div>
              <div className="flex justify-between text-xs text-neutral-500">
                <dt>Included 18% GST</dt>
                <dd className="tabular-nums">{formatINR(totals.gstAmount)}</dd>
              </div>
              <div className="flex justify-between text-neutral-600 dark:text-neutral-400">
                <dt>Shipping ({shippingMethod})</dt>
                <dd className="tabular-nums">
                  {totals.shippingFee === 0 ? 'Free' : formatINR(totals.shippingFee)}
                </dd>
              </div>
              <div className="flex justify-between text-base font-bold pt-3 border-t border-neutral-200 dark:border-neutral-800">
                <dt>Payable Total</dt>
                <dd className="tabular-nums">{formatINR(totals.grandTotal)}</dd>
              </div>
            </dl>
          </aside>
        </div>
      )}

      {pendingOrder && (
        <RazorpayModal
          isOpen={modalOpen}
          amount={pendingOrder.order.grandTotal}
          orderNumber={pendingOrder.order.orderNumber}
          customerName={pendingOrder.order.customerName}
          customerEmail={pendingOrder.order.customerEmail}
          initialMethod={paymentMethod}
          onClose={() => setModalOpen(false)}
          onResolveOutcome={handleResolveGatewayOutcome}
        />
      )}
    </div>
  );
}
