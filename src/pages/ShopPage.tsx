import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { LayoutGrid, List, Search, SlidersHorizontal, X } from 'lucide-react';
import { formatINR } from '../lib/format';
import { catalogService, type ProductQuery } from '../services/catalogService';
import { useApp } from '../store/AppContext';
import type { Product } from '../types';
import { ProductCard } from '../components/ui/ProductCard';
import { ProductCardSkeleton } from '../components/ui/Skeleton';

export default function ShopPage() {
  const { categories } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();

  const [layout, setLayout] = useState<'grid' | 'list'>('grid');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // URL-synced state (sanitized against malformed/NaN query params)
  const urlQuery = searchParams.get('q') || '';
  const urlCategory = searchParams.get('category') || 'all';
  const urlBrand = searchParams.get('brand') || 'all';
  const rawMaxPrice = Number(searchParams.get('maxPrice'));
  const urlMaxPrice =
    searchParams.get('maxPrice') !== null && Number.isFinite(rawMaxPrice)
      ? Math.min(40000, Math.max(1500, rawMaxPrice))
      : 40000;
  const rawMinRating = Number(searchParams.get('rating'));
  const urlMinRating =
    searchParams.get('rating') !== null && Number.isFinite(rawMinRating)
      ? Math.min(5, Math.max(0, rawMinRating))
      : 0;
  const urlInStock = searchParams.get('inStock') === '1';
  const rawSort = searchParams.get('sort');
  const urlSort: ProductQuery['sort'] =
    rawSort === 'price-asc' ||
    rawSort === 'price-desc' ||
    rawSort === 'rating' ||
    rawSort === 'newest'
      ? rawSort
      : 'relevance';
  const rawPage = Number(searchParams.get('page'));
  const urlPage =
    searchParams.get('page') !== null && Number.isFinite(rawPage) && rawPage >= 1
      ? Math.floor(rawPage)
      : 1;
  const searchParamsString = searchParams.toString();

  const [searchInput, setSearchInput] = useState(urlQuery);
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<Product[]>([]);
  const [brands, setBrands] = useState<string[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  // Sync external URL query changes into input
  useEffect(() => {
    setSearchInput(urlQuery);
  }, [urlQuery]);

  // Debounce search input -> URL
  useEffect(() => {
    const t = setTimeout(() => {
      if (searchInput !== urlQuery) {
        const next = new URLSearchParams(searchParamsString);
        if (searchInput.trim()) next.set('q', searchInput.trim());
        else next.delete('q');
        next.set('page', '1');
        setSearchParams(next, { replace: true });
      }
    }, 250);
    return () => clearTimeout(t);
  }, [searchInput, searchParamsString, setSearchParams, urlQuery]);

  const updateParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'all' || value === '0') {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    if (key !== 'page') next.set('page', '1');
    setSearchParams(next, { replace: true });
  };

  const clearAllFilters = () => {
    setSearchInput('');
    setSearchParams({}, { replace: true });
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    catalogService
      .queryProducts({
        search: urlQuery,
        category: urlCategory,
        brand: urlBrand,
        maxPrice: urlMaxPrice,
        minRating: urlMinRating,
        inStockOnly: urlInStock,
        sort: urlSort,
        page: urlPage,
        pageSize: 12,
      })
      .then((res) => {
        if (!active) return;
        if (res.success && res.data) {
          setItems(res.data.items);
          setTotal(res.data.total);
          setTotalPages(res.data.totalPages);
          setBrands(res.data.brands);
        }
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [urlQuery, urlCategory, urlBrand, urlMaxPrice, urlMinRating, urlInStock, urlSort, urlPage]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (urlCategory !== 'all') count++;
    if (urlBrand !== 'all') count++;
    if (urlMaxPrice < 40000) count++;
    if (urlMinRating > 0) count++;
    if (urlInStock) count++;
    if (urlQuery) count++;
    return count;
  }, [urlBrand, urlCategory, urlInStock, urlMaxPrice, urlMinRating, urlQuery]);

  const filterPanel = (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-base font-semibold text-neutral-900 dark:text-neutral-100">
          Filters
        </h2>
        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={clearAllFilters}
            className="text-xs font-medium text-[#1D4ED8] dark:text-blue-400 hover:underline"
          >
            Reset ({activeFilterCount})
          </button>
        )}
      </div>

      {/* Category */}
      <div className="space-y-2">
        <p className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">
          Category
        </p>
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => updateParam('category', 'all')}
            className={`w-full text-left px-3 py-1.5 rounded-lg text-sm transition-colors ${
              urlCategory === 'all'
                ? 'bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 font-medium'
                : 'text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800'
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => updateParam('category', cat.name)}
              className={`w-full flex items-center justify-between px-3 py-1.5 rounded-lg text-sm transition-colors ${
                urlCategory.toLowerCase() === cat.name.toLowerCase()
                  ? 'bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 font-medium'
                  : 'text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800'
              }`}
            >
              <span>{cat.name}</span>
              <span className="text-xs opacity-60 tabular-nums">{cat.productCount ?? 7}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Brand */}
      <div className="space-y-2">
        <label className="block text-xs font-semibold text-neutral-500 dark:text-neutral-400">
          Brand
          <select
            value={urlBrand}
            onChange={(e) => updateParam('brand', e.target.value)}
            className="mt-1.5 w-full px-3 py-2 rounded-lg bg-white dark:bg-[#14161A] border border-neutral-200 dark:border-neutral-800 text-sm text-neutral-900 dark:text-neutral-100"
          >
            <option value="all">All Brands</option>
            {brands.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Max Price Slider */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-neutral-500 dark:text-neutral-400">Max Price</span>
          <span className="font-mono tabular-nums font-medium text-neutral-900 dark:text-neutral-100">
            {formatINR(urlMaxPrice)}
          </span>
        </div>
        <input
          type="range"
          min={1500}
          max={40000}
          step={500}
          value={urlMaxPrice}
          aria-label="Maximum price filter"
          onChange={(e) =>
            updateParam('maxPrice', Number(e.target.value) === 40000 ? null : e.target.value)
          }
          className="w-full accent-[#1D4ED8]"
        />
        <div className="flex justify-between text-[11px] text-neutral-400 tabular-nums">
          <span>₹1,500</span>
          <span>₹40,000</span>
        </div>
      </div>

      {/* Min Rating */}
      <div className="space-y-2">
        <p className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">
          Minimum Rating
        </p>
        <div className="grid grid-cols-3 gap-1.5">
          {[0, 4.5, 4.8].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => updateParam('rating', r === 0 ? null : String(r))}
              className={`py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                urlMinRating === r
                  ? 'border-[#1D4ED8] bg-blue-50 dark:bg-blue-950/30 text-[#1D4ED8] dark:text-blue-400'
                  : 'border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400'
              }`}
            >
              {r === 0 ? 'Any' : `${r}+ ★`}
            </button>
          ))}
        </div>
      </div>

      {/* In stock */}
      <label className="flex items-center gap-2.5 text-sm text-neutral-800 dark:text-neutral-200 cursor-pointer">
        <input
          type="checkbox"
          checked={urlInStock}
          onChange={(e) => updateParam('inStock', e.target.checked ? '1' : null)}
          className="w-4 h-4 rounded accent-[#1D4ED8]"
        />
        In-stock items only
      </label>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      {/* Top header & controls */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-neutral-200 dark:border-neutral-800">
        <div>
          <h1 className="font-display text-3xl font-semibold text-neutral-900 dark:text-neutral-100">
            {urlCategory === 'all' ? 'All Products' : urlCategory}
          </h1>
          <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1 tabular-nums">
            Showing {items.length} of {total} engineered objects
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Filter catalog..."
              aria-label="Filter catalog by keyword"
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-white dark:bg-[#14161A] border border-neutral-200 dark:border-neutral-800 text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
            />
          </div>

          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="lg:hidden inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#14161A] text-sm font-medium"
          >
            <SlidersHorizontal className="w-4 h-4" />
            Filters {activeFilterCount > 0 ? `(${activeFilterCount})` : ''}
          </button>

          <select
            value={urlSort}
            aria-label="Sort products"
            onChange={(e) => updateParam('sort', e.target.value)}
            className="px-3.5 py-2 rounded-xl bg-white dark:bg-[#14161A] border border-neutral-200 dark:border-neutral-800 text-sm text-neutral-900 dark:text-neutral-100"
          >
            <option value="relevance">Sort: Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="rating">Highest Rated</option>
            <option value="newest">Newest Arrivals</option>
          </select>

          <div className="inline-flex items-center p-1 bg-neutral-200/70 dark:bg-neutral-800 rounded-xl">
            <button
              type="button"
              onClick={() => setLayout('grid')}
              aria-label="Grid view"
              aria-pressed={layout === 'grid'}
              className={`p-1.5 rounded-lg transition-colors ${
                layout === 'grid'
                  ? 'bg-white dark:bg-[#14161A] text-neutral-900 dark:text-white shadow-xs'
                  : 'text-neutral-500'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setLayout('list')}
              aria-label="List view"
              aria-pressed={layout === 'list'}
              className={`p-1.5 rounded-lg transition-colors ${
                layout === 'list'
                  ? 'bg-white dark:bg-[#14161A] text-neutral-900 dark:text-white shadow-xs'
                  : 'text-neutral-500'
              }`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Desktop Filter Sidebar */}
        <aside className="hidden lg:block lg:col-span-3">
          <div className="sticky top-24 bg-white dark:bg-[#14161A] border border-neutral-200/80 dark:border-neutral-800 rounded-2xl p-6">
            {filterPanel}
          </div>
        </aside>

        {/* Results */}
        <div className="lg:col-span-9 space-y-8">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, idx) => (
                <ProductCardSkeleton key={idx} />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="bg-white dark:bg-[#14161A] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-12 text-center space-y-4">
              <p className="font-display text-xl font-semibold text-neutral-900 dark:text-neutral-100">
                No matching products found
              </p>
              <p className="text-sm text-neutral-500 max-w-md mx-auto">
                Try adjusting your price ceiling, clearing category filters, or searching a broader term.
              </p>
              <button
                type="button"
                onClick={clearAllFilters}
                className="px-5 py-2.5 rounded-lg bg-[#1D4ED8] text-white text-sm font-medium hover:bg-[#1E40AF]"
              >
                Reset All Filters
              </button>
            </div>
          ) : layout === 'grid' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {items.map((prod) => (
                <ProductCard key={prod.id} product={prod} layout="grid" />
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              {items.map((prod) => (
                <ProductCard key={prod.id} product={prod} layout="list" />
              ))}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <nav
              aria-label="Pagination"
              className="flex items-center justify-center gap-2 pt-4"
            >
              <button
                type="button"
                disabled={urlPage <= 1}
                onClick={() => updateParam('page', String(urlPage - 1))}
                className="px-3.5 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 text-sm disabled:opacity-40"
              >
                Previous
              </button>
              {Array.from({ length: totalPages }).map((_, i) => {
                const p = i + 1;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => updateParam('page', String(p))}
                    className={`w-9 h-9 rounded-lg text-sm font-mono tabular-nums ${
                      p === urlPage
                        ? 'bg-[#1D4ED8] text-white font-semibold'
                        : 'border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                    }`}
                  >
                    {p}
                  </button>
                );
              })}
              <button
                type="button"
                disabled={urlPage >= totalPages}
                onClick={() => updateParam('page', String(urlPage + 1))}
                className="px-3.5 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 text-sm disabled:opacity-40"
              >
                Next
              </button>
            </nav>
          )}
        </div>
      </div>

      {/* Mobile Filters Modal */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            onClick={() => setMobileFiltersOpen(false)}
            className="fixed inset-0 bg-black/50"
          />
          <div className="relative z-10 w-80 max-w-[85vw] bg-white dark:bg-[#14161A] h-full p-6 overflow-y-auto">
            <div className="flex justify-end mb-2">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
                className="p-2 text-neutral-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {filterPanel}
          </div>
        </div>
      )}
    </div>
  );
}
