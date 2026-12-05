import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="max-w-xl mx-auto px-4 sm:px-6 py-24 text-center space-y-4">
      <p className="font-mono text-xs text-neutral-500">ERROR 404</p>
      <h1 className="font-display text-4xl font-bold text-neutral-900 dark:text-neutral-100">
        Page not found
      </h1>
      <p className="text-sm text-neutral-600 dark:text-neutral-400">
        The product or route you requested does not exist or has moved.
      </p>
      <div className="pt-2">
        <Link
          to="/"
          className="inline-block px-5 py-2.5 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF]"
        >
          Back to LUMEN Home
        </Link>
      </div>
    </div>
  );
}
