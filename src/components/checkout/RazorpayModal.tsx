import { useEffect, useState } from 'react';
import {
  Building2,
  CreditCard,
  Lock,
  Smartphone,
  Truck,
  Wallet,
  X,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import { formatINR } from '../../lib/format';
import type { PaymentMethod } from '../../types';

interface RazorpayModalProps {
  isOpen: boolean;
  amount: number;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  initialMethod: PaymentMethod;
  onClose: () => void;
  onResolveOutcome: (params: {
    method: PaymentMethod;
    outcome: 'success' | 'failure' | 'pending';
    failureReason?: string;
  }) => Promise<{ success: boolean; error?: string }>;
}

const METHODS: Array<{ id: PaymentMethod; label: string; desc: string; icon: typeof Smartphone }> = [
  { id: 'UPI', label: 'UPI / QR', desc: 'GPay, PhonePe, Paytm, BHIM', icon: Smartphone },
  { id: 'Card', label: 'Card', desc: 'Visa, Mastercard, RuPay', icon: CreditCard },
  { id: 'NetBanking', label: 'Net Banking', desc: 'HDFC, ICICI, SBI, Axis', icon: Building2 },
  { id: 'Wallet', label: 'Wallets', desc: 'Amazon Pay, OlaMoney', icon: Wallet },
  { id: 'COD', label: 'Cash on Delivery', desc: 'Pay at doorstep', icon: Truck },
];

export function RazorpayModal({
  isOpen,
  amount,
  orderNumber,
  customerName,
  customerEmail,
  initialMethod,
  onClose,
  onResolveOutcome,
}: RazorpayModalProps) {
  const [method, setMethod] = useState<PaymentMethod>(initialMethod);
  const [upiId, setUpiId] = useState('member@okaxis');
  const [cardNumber, setCardNumber] = useState('4111 •••• •••• 1111');
  const [bank, setBank] = useState('HDFC Bank');
  const [processing, setProcessing] = useState(false);
  const [failedError, setFailedError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setMethod(initialMethod);
      setFailedError(null);
      setProcessing(false);
    }
  }, [isOpen, initialMethod]);

  if (!isOpen) return null;

  const triggerOutcome = async (outcome: 'success' | 'failure' | 'pending') => {
    if (outcome !== 'failure' && method === 'UPI' && !upiId.includes('@')) {
      setFailedError('Enter a valid UPI ID (e.g. name@bank).');
      return;
    }
    if (outcome !== 'failure' && method === 'Card' && cardNumber.trim().length < 12) {
      setFailedError('Enter a valid test card number.');
      return;
    }
    setProcessing(true);
    setFailedError(null);
    const res = await onResolveOutcome({
      method,
      outcome,
      failureReason:
        outcome === 'failure'
          ? `${method} authorization declined in simulated test gateway. Retry or pick another method.`
          : undefined,
    });
    setProcessing(false);
    if (!res.success) {
      setFailedError(res.error || 'Payment failed.');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="rzp-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
    >
      <div className="w-full max-w-lg rounded-2xl overflow-hidden bg-white dark:bg-[#14161A] border border-neutral-200 dark:border-neutral-800 shadow-2xl">
        {/* Gateway Header */}
        <div className="bg-[#0F172A] text-white px-6 py-4 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs text-blue-300 font-mono">
              <Lock className="w-3.5 h-3.5" />
              TEST GATEWAY · RAZORPAY SANDBOX
            </div>
            <h2 id="rzp-modal-title" className="text-lg font-semibold mt-0.5">
              LUMEN Objects India
            </h2>
            <p className="text-xs text-neutral-300">
              Order {orderNumber} · {customerName} ({customerEmail})
            </p>
          </div>
          <div className="text-right">
            <p className="text-xl font-bold tabular-nums">{formatINR(amount)}</p>
            <button
              type="button"
              onClick={onClose}
              disabled={processing}
              aria-label="Cancel payment window"
              className="mt-1 inline-flex items-center text-xs text-neutral-300 hover:text-white"
            >
              <X className="w-4 h-4 mr-1" /> Cancel
            </button>
          </div>
        </div>

        <div className="p-6 space-y-5">
          {failedError && (
            <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-800 dark:text-red-300 text-sm space-y-2">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                <div>
                  <p className="font-semibold">Payment Attempt Failed</p>
                  <p className="text-xs mt-0.5">{failedError}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => triggerOutcome('success')}
                disabled={processing}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-medium hover:bg-red-700"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Retry Payment Now
              </button>
            </div>
          )}

          {/* Method Selector */}
          <div>
            <p className="text-xs font-semibold text-neutral-500 dark:text-neutral-400 mb-2">
              Select Payment Method
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {METHODS.map((m) => {
                const Icon = m.icon;
                const active = method === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMethod(m.id)}
                    className={`p-3 rounded-xl border text-left transition-colors ${
                      active
                        ? 'border-[#1D4ED8] bg-blue-50/70 dark:bg-blue-950/30 text-neutral-900 dark:text-white'
                        : 'border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800/60 text-neutral-700 dark:text-neutral-300'
                    }`}
                  >
                    <Icon className="w-4 h-4 mb-1.5 text-[#1D4ED8] dark:text-blue-400" />
                    <p className="text-xs font-semibold">{m.label}</p>
                    <p className="text-[11px] text-neutral-500 truncate">{m.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Method Details */}
          <div className="p-4 rounded-xl bg-[#FAF9F7] dark:bg-[#0E1014] border border-neutral-200 dark:border-neutral-800">
            {method === 'UPI' && (
              <div className="space-y-2">
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300">
                  UPI ID / VPA
                  <input
                    type="text"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    className="mt-1 w-full px-3 py-2 rounded-lg bg-white dark:bg-[#14161A] border border-neutral-200 dark:border-neutral-700 text-sm"
                  />
                </label>
              </div>
            )}
            {method === 'Card' && (
              <div className="grid grid-cols-2 gap-3">
                <label className="col-span-2 block text-xs font-medium text-neutral-700 dark:text-neutral-300">
                  Test Card Number
                  <input
                    type="text"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    className="mt-1 w-full px-3 py-2 rounded-lg bg-white dark:bg-[#14161A] border border-neutral-200 dark:border-neutral-700 text-sm font-mono"
                  />
                </label>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300">
                  Expiry
                  <input
                    type="text"
                    defaultValue="12/29"
                    className="mt-1 w-full px-3 py-2 rounded-lg bg-white dark:bg-[#14161A] border border-neutral-200 dark:border-neutral-700 text-sm font-mono"
                  />
                </label>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300">
                  CVV
                  <input
                    type="password"
                    defaultValue="424"
                    className="mt-1 w-full px-3 py-2 rounded-lg bg-white dark:bg-[#14161A] border border-neutral-200 dark:border-neutral-700 text-sm font-mono"
                  />
                </label>
              </div>
            )}
            {method === 'NetBanking' && (
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300">
                Choose Bank
                <select
                  value={bank}
                  onChange={(e) => setBank(e.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-lg bg-white dark:bg-[#14161A] border border-neutral-200 dark:border-neutral-700 text-sm"
                >
                  <option>HDFC Bank</option>
                  <option>ICICI Bank</option>
                  <option>State Bank of India</option>
                  <option>Axis Bank</option>
                </select>
              </label>
            )}
            {method === 'Wallet' && (
              <p className="text-xs text-neutral-600 dark:text-neutral-400">
                Redirecting to linked Amazon Pay / Paytm Wallet test sandbox for {formatINR(amount)}.
              </p>
            )}
            {method === 'COD' && (
              <p className="text-xs text-neutral-600 dark:text-neutral-400">
                Pay {formatINR(amount)} in cash or UPI QR when your courier arrives. Confirm below to place order.
              </p>
            )}
          </div>

          {/* Outcome Controls */}
          <div className="space-y-2.5 pt-2">
            <button
              type="button"
              disabled={processing}
              onClick={() => triggerOutcome(method === 'COD' ? 'pending' : 'success')}
              className="w-full py-3 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-semibold transition-colors disabled:opacity-50"
            >
              {processing
                ? 'Verifying with Gateway...'
                : method === 'COD'
                  ? `Confirm Cash on Delivery (${formatINR(amount)})`
                  : `Simulate Payment Success (${formatINR(amount)})`}
            </button>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={processing}
                onClick={() => triggerOutcome('failure')}
                className="py-2 rounded-lg border border-red-300 dark:border-red-900 text-red-700 dark:text-red-400 text-xs font-medium hover:bg-red-50 dark:hover:bg-red-950/40 disabled:opacity-50"
              >
                Simulate Failure
              </button>
              <button
                type="button"
                disabled={processing}
                onClick={() => triggerOutcome('pending')}
                className="py-2 rounded-lg border border-amber-300 dark:border-amber-900 text-amber-700 dark:text-amber-400 text-xs font-medium hover:bg-amber-50 dark:hover:bg-amber-950/40 disabled:opacity-50"
              >
                Simulate Pending Auth
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
