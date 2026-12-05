import { Link } from 'react-router-dom';
import { ShieldCheck, Layers, Server, Cpu } from 'lucide-react';

export default function AboutPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-12">
      <div className="space-y-4 pb-8 border-b border-neutral-200 dark:border-neutral-800">
        <p className="text-xs font-medium text-[#1D4ED8] dark:text-blue-400">
          About LUMEN &amp; Architecture Documentation
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-neutral-900 dark:text-neutral-100">
          Designed for tactile durability, engineered for transparent commerce.
        </h1>
        <p className="text-base text-neutral-600 dark:text-neutral-400 leading-relaxed">
          LUMEN pairs minimalist industrial hardware across personal audio, wearables, lighting, and everyday carry with a modular full-stack architecture built inside AI Studio.
        </p>
      </div>

      <section className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <div className="p-6 rounded-2xl bg-white dark:bg-[#14161A] border border-neutral-200 dark:border-neutral-800 space-y-2">
          <Layers className="w-5 h-5 text-[#1D4ED8]" />
          <h2 className="font-display text-lg font-semibold">PostgreSQL &amp; Drizzle ORM</h2>
          <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
            Catalog, carts, wishlists, addresses, orders, coupons, and audit logs persist in Cloud SQL PostgreSQL via Drizzle ORM behind Zod-validated Express <code>/api/*</code> endpoints.
          </p>
        </div>

        <div className="p-6 rounded-2xl bg-white dark:bg-[#14161A] border border-neutral-200 dark:border-neutral-800 space-y-2">
          <Cpu className="w-5 h-5 text-[#1D4ED8]" />
          <h2 className="font-display text-lg font-semibold">Server-Side Gemini AI</h2>
          <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
            The Lumen Assistant chat widget streams responses over SSE via Express routes calling <code>@google/genai</code> (<code>gemini-4-hydrogen</code>) using <code>GEMINI_API_KEY</code> on the server, grounded directly against live database inventory.
          </p>
        </div>
      </section>

      <section className="p-8 rounded-3xl bg-white dark:bg-[#14161A] border border-neutral-200 dark:border-neutral-800 space-y-4">
        <div className="flex items-center gap-2 text-[#1D4ED8] dark:text-blue-400">
          <Server className="w-5 h-5" />
          <h2 className="font-display text-xl font-semibold text-neutral-900 dark:text-neutral-100">
            Security &amp; Transactional Architecture
          </h2>
        </div>
        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          Every state-changing operation enforces schema validation, server-side authorization, and database integrity:
        </p>
        <ul className="list-disc pl-5 space-y-2 text-sm text-neutral-600 dark:text-neutral-400">
          <li>
            <strong>Authentication &amp; RBAC:</strong> Verified Google Sign-In tokens via Firebase Admin SDK authenticate every user, enforce account block checks, and isolate <code>admin</code> console endpoints.
          </li>
          <li>
            <strong>Price, GST &amp; Stock Integrity:</strong> Line totals, 18% GST extraction, shipping thresholds, coupon evaluation, and inventory updates run inside atomic PostgreSQL transactions.
          </li>
          <li>
            <strong>Isolated Payment Boundary:</strong> Order creation and payment verification remain separated behind <code>paymentService</code> so live Razorpay HMAC-SHA256 webhooks can plug in seamlessly.
          </li>
        </ul>
      </section>

      <section className="p-8 rounded-3xl bg-[#FAF9F7] dark:bg-[#0E1014] border border-neutral-200 dark:border-neutral-800 space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-[#1D4ED8]" />
          <h2 className="font-display text-xl font-semibold">Shipping, GST &amp; Returns FAQ</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
          <div>
            <h3 className="font-semibold">Shipping across India</h3>
            <p className="text-neutral-600 dark:text-neutral-400 mt-1">
              Standard insured delivery is free above ₹999 (₹79 below ₹999). Air Express is ₹199 for 1–2 business day metro delivery.
            </p>
          </div>
          <div>
            <h3 className="font-semibold">14-Day Returns &amp; Coupons</h3>
            <p className="text-neutral-600 dark:text-neutral-400 mt-1">
              Initiate returns or cancellations anytime from your Account Orders tab. Try promo codes <code className="font-mono">WELCOME10</code> or <code className="font-mono">FLAT200</code> at checkout.
            </p>
          </div>
        </div>
        <div className="pt-2">
          <Link
            to="/shop"
            className="inline-block px-5 py-2.5 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold"
          >
            Explore Catalog
          </Link>
        </div>
      </section>
    </div>
  );
}
