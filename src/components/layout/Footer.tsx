import { useState } from 'react';
import { Link } from 'react-router-dom';
import { z } from 'zod';
import { useApp } from '../../store/AppContext';

const emailSchema = z.string().email('Enter a valid email address.');

export function Footer() {
  const { showToast } = useApp();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    const res = emailSchema.safeParse(email.trim());
    if (!res.success) {
      setError(res.error.issues[0]?.message || 'Invalid email');
      return;
    }
    setError('');
    setSubscribed(true);
    setEmail('');
    showToast('Subscribed to LUMEN dispatches.', 'success');
  };

  return (
    <footer className="border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0E1014] no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 grid grid-cols-1 md:grid-cols-12 gap-10">
        <div className="md:col-span-4 space-y-4">
          <Link
            to="/"
            className="font-display text-xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100"
          >
            LUMEN
          </Link>
          <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed max-w-sm">
            Precision-engineered personal audio, wearables, architectural lighting, and everyday carry designed in Bengaluru for modern living.
          </p>
          <p className="text-xs text-neutral-500">
            Free delivery across India above ₹999 · 18% GST invoice included
          </p>
        </div>

        <div className="md:col-span-2 space-y-3">
          <h3 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
            Shop
          </h3>
          <ul className="space-y-2 text-sm text-neutral-600 dark:text-neutral-400">
            <li><Link to="/shop?category=Audio" className="hover:text-neutral-900 dark:hover:text-white">Audio</Link></li>
            <li><Link to="/shop?category=Wearables" className="hover:text-neutral-900 dark:hover:text-white">Wearables</Link></li>
            <li><Link to="/shop?category=Home" className="hover:text-neutral-900 dark:hover:text-white">Home</Link></li>
            <li><Link to="/shop?category=Fashion" className="hover:text-neutral-900 dark:hover:text-white">Fashion</Link></li>
            <li><Link to="/shop?category=Fitness" className="hover:text-neutral-900 dark:hover:text-white">Fitness</Link></li>
            <li><Link to="/shop?category=Accessories" className="hover:text-neutral-900 dark:hover:text-white">Accessories</Link></li>
          </ul>
        </div>

        <div className="md:col-span-2 space-y-3">
          <h3 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
            Support
          </h3>
          <ul className="space-y-2 text-sm text-neutral-600 dark:text-neutral-400">
            <li><Link to="/account" className="hover:text-neutral-900 dark:hover:text-white">Order Tracking</Link></li>
            <li><Link to="/cart" className="hover:text-neutral-900 dark:hover:text-white">Shopping Bag</Link></li>
            <li><Link to="/about" className="hover:text-neutral-900 dark:hover:text-white">About & Architecture</Link></li>
            <li><Link to="/login" className="hover:text-neutral-900 dark:hover:text-white">Customer Sign In</Link></li>
          </ul>
        </div>

        <div className="md:col-span-4 space-y-3">
          <h3 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
            Release Notes &amp; Drops
          </h3>
          <p className="text-sm text-neutral-600 dark:text-neutral-400">
            Receive quiet announcements for limited hardware editions and firmware updates.
          </p>
          <form onSubmit={handleSubscribe} className="space-y-2" noValidate>
            <div className="flex gap-2">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@domain.com"
                aria-label="Newsletter email address"
                className="flex-1 min-w-0 px-3.5 py-2 rounded-lg bg-[#FAF9F7] dark:bg-[#14161A] border border-neutral-200 dark:border-neutral-800 text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 text-sm font-medium hover:bg-[#1D4ED8] dark:hover:bg-[#3B82F6] dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                Join
              </button>
            </div>
            {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
            {subscribed && !error && (
              <p className="text-xs text-emerald-700 dark:text-emerald-400">
                You are subscribed. Welcome to LUMEN.
              </p>
            )}
          </form>
        </div>
      </div>

      <div className="border-t border-neutral-200/80 dark:border-neutral-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-neutral-500">
          <p>© {new Date().getFullYear()} LUMEN Objects Pvt. Ltd. All rights reserved.</p>
          <p>Prices in INR (₹) · GSTIN 29AABCL9012M1Z5</p>
        </div>
      </div>
    </footer>
  );
}
