import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Star } from 'lucide-react';
import { IMG, SEED_REVIEWS } from '../data/seed';
import { formatINR } from '../lib/format';
import { useApp } from '../store/AppContext';
import { ProductCard } from '../components/ui/ProductCard';
import { ProductImage } from '../components/ui/ProductImage';
import { ProductCardSkeleton } from '../components/ui/Skeleton';

type CollectionTab = 'featured' | 'trending' | 'new';

export default function HomePage() {
  const { products, categories, catalogLoading } = useApp();
  const [activeTab, setActiveTab] = useState<CollectionTab>('featured');

  const curatedProducts = useMemo(() => {
    if (activeTab === 'trending') {
      return products.filter((p) => p.isTrending).slice(0, 6);
    }
    if (activeTab === 'new') {
      return products.filter((p) => p.isNewArrival).slice(0, 6);
    }
    return products.filter((p) => p.isFeatured).slice(0, 6);
  }, [activeTab, products]);

  return (
    <div className="space-y-20 pb-20">
      {/* 1. Storefront Hero */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 sm:pt-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch bg-white dark:bg-[#14161A] border border-neutral-200/80 dark:border-neutral-800 rounded-3xl overflow-hidden">
          <div className="lg:col-span-5 p-8 sm:p-12 flex flex-col justify-between gap-8">
            <div className="space-y-4">
              <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                Collection 04 · Precision Objects for Modern Living
              </p>
              <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100 leading-[1.08] text-balance">
                Engineered calm for sound, time, and space.
              </h1>
              <p className="text-base text-neutral-600 dark:text-neutral-400 leading-relaxed max-w-md">
                Milled titanium acoustics, sapphire wearables, and architectural lighting built to endure daily use across India.
              </p>
            </div>

            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  to="/shop"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  Explore Catalog
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/shop?category=Audio"
                  className="inline-flex items-center px-5 py-3 rounded-xl border border-neutral-300 dark:border-neutral-700 text-sm font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors whitespace-nowrap shrink-0"
                >
                  Shop Audio
                </Link>
              </div>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Free shipping above ₹999 · Code WELCOME10 for 10% off
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 relative min-h-[280px] sm:min-h-[380px] lg:min-h-[480px] bg-[#EAE7E1] dark:bg-neutral-900">
            <ProductImage
              src={IMG.hero}
              alt="LUMEN Reference Headphones, Chrono Watch, and Solis Lamp on travertine stone"
              loading="eager"
              className="w-full h-full lg:absolute lg:inset-0 object-cover"
            />
          </div>
        </div>
      </section>

      {/* 2. Category Tiles */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-neutral-900 dark:text-neutral-100">
              Departments
            </h2>
            <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">
              Six focused hardware and carry disciplines.
            </p>
          </div>
          <Link
            to="/shop"
            className="text-sm font-medium text-[#1D4ED8] dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
          >
            View all {products.length} objects
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/shop?category=${encodeURIComponent(cat.name)}`}
              className="group bg-white dark:bg-[#14161A] border border-neutral-200/80 dark:border-neutral-800 rounded-2xl overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="aspect-[4/3] overflow-hidden bg-[#F3F2EF] dark:bg-neutral-900">
                <ProductImage
                  src={cat.image}
                  alt={cat.name}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <div className="p-3.5">
                <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 group-hover:text-[#1D4ED8] dark:group-hover:text-blue-400 transition-colors">
                  {cat.name}
                </h3>
                <p className="text-xs text-neutral-500 mt-0.5 tabular-nums">
                  {cat.productCount ?? 7} items
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 3. Curated Collections (Featured / Trending / New Arrivals) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-neutral-900 dark:text-neutral-100">
              Curated Releases
            </h2>
            <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">
              Selected studio essentials and newest hardware runs.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Collection filter"
            className="inline-flex items-center gap-1 p-1 bg-neutral-200/70 dark:bg-neutral-800 rounded-xl self-start sm:self-auto"
          >
            {(
              [
                { id: 'featured', label: 'Featured' },
                { id: 'trending', label: 'Trending' },
                { id: 'new', label: 'New Arrivals' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === tab.id
                    ? 'bg-white dark:bg-[#14161A] text-neutral-900 dark:text-white shadow-xs'
                    : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {catalogLoading
            ? Array.from({ length: 6 }).map((_, i) => <ProductCardSkeleton key={i} />)
            : curatedProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
        </div>
      </section>

      {/* 4. Craftsmanship Promo + Verified Customer Reviews */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 bg-[#111315] dark:bg-[#14161A] text-white border border-neutral-800 rounded-3xl p-8 sm:p-10 flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <p className="text-xs font-mono text-blue-400">
              FIRST ORDER OFFER · CODE WELCOME10
            </p>
            <h2 className="font-display text-3xl font-semibold leading-tight text-balance">
              10% off your first hardware order above {formatINR(1500)}.
            </h2>
            <p className="text-sm text-neutral-300 leading-relaxed">
              Every LUMEN product ships with a GST tax invoice, 14-day studio trial returns, and pan-India insured courier tracking.
            </p>
          </div>
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 self-start px-5 py-2.5 rounded-xl bg-white text-neutral-900 text-sm font-semibold hover:bg-neutral-200 transition-colors"
          >
            Shop With WELCOME10
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="lg:col-span-7 bg-white dark:bg-[#14161A] border border-neutral-200/80 dark:border-neutral-800 rounded-3xl p-8 sm:p-10 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold text-neutral-900 dark:text-neutral-100">
              Verified Customer Reviews
            </h2>
            <span className="text-xs text-neutral-500 tabular-nums">4.8 / 5.0 average</span>
          </div>
          <div className="divide-y divide-neutral-200/80 dark:divide-neutral-800">
            {SEED_REVIEWS.slice(0, 3).map((rev) => (
              <div key={rev.id} className="py-4 first:pt-0 last:pb-0 space-y-1.5">
                <div className="flex items-center justify-between gap-4">
                  <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                    {rev.title}
                  </p>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-neutral-700 dark:text-neutral-300 tabular-nums">
                    <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                    {rev.rating}.0
                  </span>
                </div>
                <p className="text-sm text-neutral-600 dark:text-neutral-400">
                  {rev.comment}
                </p>
                <p className="text-xs text-neutral-500">
                  {rev.userName} · Verified Buyer
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
