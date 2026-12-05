import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { useApp } from '../store/AppContext';
import type { UserRole } from '../types';

export function ProtectedRoute({
  children,
  requiredRole,
}: {
  children: React.ReactNode;
  requiredRole?: UserRole;
}) {
  const { user, authLoading } = useApp();
  const location = useLocation();

  if (authLoading) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-20 text-center text-sm text-neutral-500">
        Verifying session...
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }
  if (requiredRole && user.role !== requiredRole) {
    return <Navigate to="/account" replace />;
  }
  return <>{children}</>;
}

export function LoginPage() {
  const { signInWithGoogle, user, authLoading } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from;

  const [error, setError] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  if (user) {
    const dest =
      user.role === 'admin' && (!from || from === '/account')
        ? '/admin'
        : from || (user.role === 'admin' ? '/admin' : '/account');
    return <Navigate to={dest} replace />;
  }

  const handleGoogleSignIn = async () => {
    setError('');
    setSigningIn(true);
    const res = await signInWithGoogle();
    setSigningIn(false);
    if (!res.success || !res.user) {
      setError(res.error || 'Google sign-in failed.');
      return;
    }
    const dest =
      res.user.role === 'admin' && (!from || from === '/account')
        ? '/admin'
        : from || (res.user.role === 'admin' ? '/admin' : '/account');
    navigate(dest, { replace: true });
  };

  return (
    <div className="max-w-md mx-auto px-4 sm:px-6 py-16">
      <div className="bg-white dark:bg-[#14161A] border border-neutral-200 dark:border-neutral-800 rounded-3xl p-8 space-y-6">
        <div className="space-y-2">
          <p className="text-xs font-mono text-[#1D4ED8] dark:text-blue-400">
            LUMEN ACCOUNT
          </p>
          <h1 className="font-display text-2xl font-bold text-neutral-900 dark:text-neutral-100">
            Sign in to LUMEN
          </h1>
          <p className="text-sm text-neutral-500">
            Use your Google account to sync your shopping bag, saved addresses, wishlist, and GST invoices across devices.
          </p>
        </div>

        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={signingIn}
          className="w-full py-3.5 px-5 rounded-xl bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 hover:bg-[#1D4ED8] dark:hover:bg-[#3B82F6] dark:hover:text-white text-sm font-semibold inline-flex items-center justify-center gap-3 transition-colors disabled:opacity-50"
        >
          <svg aria-hidden="true" className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
            <path
              fill="currentColor"
              d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81Z"
            />
          </svg>
          {signingIn ? 'Connecting with Google...' : 'Continue with Google'}
        </button>

        {error && (
          <p className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 p-3 rounded-xl">
            {error}
          </p>
        )}

        <div className="p-4 rounded-2xl bg-[#FAF9F7] dark:bg-[#0E1014] border border-neutral-200 dark:border-neutral-800 space-y-2 text-xs text-neutral-600 dark:text-neutral-400">
          <div className="flex items-center gap-2 font-semibold text-neutral-800 dark:text-neutral-200">
            <ShieldCheck className="w-4 h-4 text-[#1D4ED8] dark:text-blue-400 shrink-0" />
            Protected by Firebase Authentication
          </div>
          <p>
            Your guest shopping bag and wishlist merge automatically when you sign in. Role permissions are verified server-side.
          </p>
        </div>

        <p className="text-center text-xs text-neutral-500">
          Just browsing?{' '}
          <Link to="/shop" className="font-semibold text-[#1D4ED8] dark:text-blue-400 hover:underline">
            Explore the catalog
          </Link>
        </p>
      </div>
    </div>
  );
}

export function RegisterPage() {
  return <Navigate to="/login" replace />;
}

export function ForgotPasswordPage() {
  return <Navigate to="/login" replace />;
}
