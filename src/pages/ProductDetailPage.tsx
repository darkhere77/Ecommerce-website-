import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Heart,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
  ZoomIn,
} from 'lucide-react';
import { formatDate, formatINR, getDiscountPercent } from '../lib/format';
import { catalogService } from '../services/catalogService';
import { useApp } from '../store/AppContext';
import type { Product, Review } from '../types';
import { ProductCard } from '../components/ui/ProductCard';
import { ProductImage } from '../components/ui/ProductImage';

export default function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const {
    products,
    user,
    addToCart,
    toggleWishlist,
    wishlist,
    recentlyViewed,
    recordRecentlyViewed,
    showToast,
    refreshCatalog,
  } = useApp();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedVariantId, setSelectedVariantId] = useState('');
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [quantity, setQuantity] = useState(1);

  const [reviews, setReviews] = useState<Review[]>([]);
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState('');
  const [revComment, setRevComment] = useState('');
  const [revError, setRevError] = useState('');
  const [submittingRev, setSubmittingRev] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setSelectedImageIdx(0);
    setQuantity(1);
    setZoomed(false);

    catalogService.getProductBySlug(slug || '').then(async (res) => {
      if (!active) return;
      if (res.success && res.data) {
        const prod = res.data;
        setProduct(prod);
        const firstAvailable = prod.variants.find((v) => v.stock > 0) ?? prod.variants[0];
        setSelectedVariantId(firstAvailable?.id || '');
        recordRecentlyViewed(prod.id);

        const rRes = await catalogService.getProductReviews(prod.id);
        if (active && rRes.success && rRes.data) {
          setReviews(rRes.data);
        }
      } else {
        setProduct(null);
      }
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [slug, recordRecentlyViewed]);

  const activeVariant = useMemo(
    () => product?.variants.find((v) => v.id === selectedVariantId) ?? product?.variants[0],
    [product, selectedVariantId]
  );

  const relatedProducts = useMemo(() => {
    if (!product) return [];
    return products
      .filter((p) => p.categoryId === product.categoryId && p.id !== product.id)
      .slice(0, 3);
  }, [product, products]);

  const recentlyViewedProducts = useMemo(() => {
    if (!product) return [];
    return recentlyViewed
      .filter((id) => id !== product.id)
      .map((id) => products.find((p) => p.id === id))
      .filter((p): p is Product => Boolean(p))
      .slice(0, 4);
  }, [product, products, recentlyViewed]);

  const ratingBreakdown = useMemo(() => {
    const counts = [5, 4, 3, 2, 1].map((star) => ({
      star,
      count: reviews.filter((r) => r.rating === star).length,
    }));
    const total = reviews.length || 1;
    return counts.map((c) => ({ ...c, pct: Math.round((c.count / total) * 100) }));
  }, [reviews]);

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) return;
    if (!user) {
      showToast('Please sign in to submit a review.', 'info');
      return;
    }
    setSubmittingRev(true);
    setRevError('');
    const res = await catalogService.addReview({
      productId: product.id,
      userId: user.id,
      userName: user.name,
      rating: revRating,
      title: revTitle,
      comment: revComment,
    });
    setSubmittingRev(false);

    if (!res.success || !res.data) {
      setRevError(res.error || 'Could not submit review.');
      return;
    }

    setReviews((prev) => [res.data!, ...prev]);
    setRevTitle('');
    setRevComment('');
    showToast('Thank you! Your review has been published.', 'success');
    await refreshCatalog();
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 lg:grid-cols-12 gap-10 animate-pulse">
        <div className="lg:col-span-7 aspect-[4/3] rounded-3xl bg-neutral-200 dark:bg-neutral-800" />
        <div className="lg:col-span-5 space-y-4">
          <div className="h-4 w-1/3 bg-neutral-200 dark:bg-neutral-800 rounded" />
          <div className="h-9 w-3/4 bg-neutral-200 dark:bg-neutral-800 rounded" />
          <div className="h-24 w-full bg-neutral-200 dark:bg-neutral-800 rounded" />
        </div>
      </div>
    );
  }

  if (!product || !activeVariant) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-20 text-center space-y-4">
        <h1 className="font-display text-3xl font-semibold">Product not found</h1>
        <p className="text-neutral-500">This item may have moved or been archived.</p>
        <Link
          to="/shop"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1D4ED8] text-white text-sm font-medium"
        >
          <ArrowLeft className="w-4 h-4" /> Return to Shop
        </Link>
      </div>
    );
  }

  const price = product.basePrice + activeVariant.priceDelta;
  const discount = getDiscountPercent(product.mrp, price);
  const isWishlisted = wishlist.includes(product.id);
  const stock = activeVariant.stock;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-16">
      <div>
        <Link
          to="/shop"
          className="inline-flex items-center gap-1.5 text-sm text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Catalog
        </Link>

        {/* Sticky Gallery + Contiguous Purchase Module */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left: Gallery */}
          <div className="lg:col-span-7 lg:sticky lg:top-24 space-y-4">
            <div className="relative aspect-[4/3] rounded-3xl overflow-hidden bg-[#F3F2EF] dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800">
              <ProductImage
                src={product.images[selectedImageIdx] || product.images[0]}
                alt={`${product.name} — ${activeVariant.name}`}
                loading="eager"
                className={`w-full h-full object-cover transition-transform duration-300 ${
                  zoomed ? 'scale-150 cursor-zoom-out' : 'cursor-zoom-in'
                }`}
              />
              <button
                type="button"
                onClick={() => setZoomed((z) => !z)}
                aria-label={zoomed ? 'Zoom out image' : 'Zoom in image'}
                className="absolute bottom-4 right-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/90 dark:bg-neutral-900/90 text-xs font-medium text-neutral-800 dark:text-neutral-200 shadow-sm"
              >
                <ZoomIn className="w-3.5 h-3.5" />
                {zoomed ? 'Reset Zoom' : 'Inspect Detail'}
              </button>
            </div>

            <div className="flex items-center gap-3">
              {product.images.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setSelectedImageIdx(idx);
                    setZoomed(false);
                  }}
                  aria-label={`View angle ${idx + 1}`}
                  className={`w-24 aspect-[4/3] rounded-xl overflow-hidden border-2 transition-colors ${
                    selectedImageIdx === idx
                      ? 'border-[#1D4ED8]'
                      : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <ProductImage src={img} alt={`${product.name} view ${idx + 1}`} />
                </button>
              ))}
            </div>
          </div>

          {/* Right: Contiguous Purchase Module */}
          <div className="lg:col-span-5 bg-white dark:bg-[#14161A] border border-neutral-200/80 dark:border-neutral-800 rounded-3xl p-6 sm:p-8 space-y-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                <span>{product.brand}</span>
                <span aria-hidden="true">·</span>
                <Link
                  to={`/shop?category=${encodeURIComponent(product.categoryName)}`}
                  className="hover:text-neutral-900 dark:hover:text-white"
                >
                  {product.categoryName}
                </Link>
                <span aria-hidden="true">·</span>
                <span className="font-mono">{activeVariant.sku}</span>
              </div>

              <h1 className="font-display text-2xl sm:text-3xl font-bold text-neutral-900 dark:text-neutral-100 leading-tight">
                {product.name}
              </h1>

              <div className="flex items-center gap-3 pt-1">
                <span className="inline-flex items-center gap-1 text-sm font-medium text-neutral-900 dark:text-neutral-100 tabular-nums">
                  <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                  {product.rating.toFixed(1)}
                </span>
                <a
                  href="#reviews"
                  className="text-xs text-neutral-500 hover:underline tabular-nums"
                >
                  {product.reviewCount} verified reviews
                </a>
              </div>
            </div>

            <div className="pb-5 border-b border-neutral-200 dark:border-neutral-800">
              <div className="flex items-baseline gap-3">
                <span className="text-3xl font-bold tabular-nums text-neutral-900 dark:text-neutral-100">
                  {formatINR(price)}
                </span>
                {discount > 0 && (
                  <>
                    <span className="text-base line-through tabular-nums text-neutral-400">
                      {formatINR(product.mrp)}
                    </span>
                    <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      Save {discount}%
                    </span>
                  </>
                )}
              </div>
              <p className="text-xs text-neutral-500 mt-1">
                Inclusive of 18% GST (shown separately at checkout)
              </p>
            </div>

            <p className="text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed">
              {product.description}
            </p>

            {/* Variants */}
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-neutral-700 dark:text-neutral-300">
                  Finish: <span className="font-normal">{activeVariant.name}</span>
                </span>
                {stock === 0 ? (
                  <span className="font-semibold text-red-600 dark:text-red-400">
                    Out of stock
                  </span>
                ) : stock <= 5 ? (
                  <span className="font-semibold text-amber-700 dark:text-amber-400">
                    Only {stock} left
                  </span>
                ) : (
                  <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                    In stock ({stock} ready)
                  </span>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {product.variants.map((v) => {
                  const selected = v.id === activeVariant.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => {
                        setSelectedVariantId(v.id);
                        setQuantity(1);
                      }}
                      className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-medium transition-colors ${
                        selected
                          ? 'border-[#1D4ED8] bg-blue-50/70 dark:bg-blue-950/30 text-neutral-900 dark:text-white'
                          : 'border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800'
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-black/10 shrink-0"
                        style={{ backgroundColor: v.colorHex }}
                      />
                      <span>{v.name}</span>
                      {v.priceDelta > 0 && (
                        <span className="text-neutral-500">+{formatINR(v.priceDelta)}</span>
                      )}
                      {v.stock === 0 && <span className="text-red-500">(Out)</span>}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quantity & Actions */}
            <div className="flex items-center gap-3 pt-2">
              <div className="inline-flex items-center border border-neutral-200 dark:border-neutral-700 rounded-xl bg-[#FAF9F7] dark:bg-[#0E1014]">
                <button
                  type="button"
                  disabled={stock === 0 || quantity <= 1}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="p-3 text-neutral-700 dark:text-neutral-300 disabled:opacity-40"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="px-3 text-sm font-mono tabular-nums font-medium">
                  {quantity}
                </span>
                <button
                  type="button"
                  disabled={stock === 0 || quantity >= stock}
                  onClick={() => setQuantity((q) => Math.min(stock, q + 1))}
                  aria-label="Increase quantity"
                  className="p-3 text-neutral-700 dark:text-neutral-300 disabled:opacity-40"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={stock === 0}
                onClick={() => addToCart(product.id, activeVariant.id, quantity, true)}
                className="flex-1 inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-semibold transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ShoppingBag className="w-4 h-4" />
                {stock === 0 ? 'Out of Stock' : 'Add to Bag'}
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
                className="p-3.5 rounded-xl border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
              >
                <Heart
                  className={`w-5 h-5 ${
                    isWishlisted
                      ? 'fill-[#1D4ED8] text-[#1D4ED8] dark:fill-blue-400 dark:text-blue-400'
                      : 'text-neutral-600 dark:text-neutral-300'
                  }`}
                />
              </button>
            </div>

            <div className="pt-4 border-t border-neutral-200 dark:border-neutral-800 grid grid-cols-2 gap-3 text-xs text-neutral-600 dark:text-neutral-400">
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-[#1D4ED8] dark:text-blue-400 shrink-0" />
                <span>Free delivery above ₹999</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#1D4ED8] dark:text-blue-400 shrink-0" />
                <span>14-day studio trial returns</span>
              </div>
            </div>

            {/* Technical Specs Table */}
            <div className="pt-4 border-t border-neutral-200 dark:border-neutral-800">
              <h2 className="text-xs font-semibold text-neutral-500 dark:text-neutral-400 mb-3">
                Technical Specifications
              </h2>
              <dl className="divide-y divide-neutral-100 dark:divide-neutral-800 text-sm">
                {Object.entries(product.specs).map(([k, v]) => (
                  <div key={k} className="py-2 flex items-start justify-between gap-4">
                    <dt className="text-neutral-500 dark:text-neutral-400">{k}</dt>
                    <dd className="font-medium text-neutral-900 dark:text-neutral-100 text-right">
                      {v}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      </div>

      {/* Reviews & Rating Breakdown */}
      <section
        id="reviews"
        className="pt-10 border-t border-neutral-200 dark:border-neutral-800 grid grid-cols-1 lg:grid-cols-12 gap-10"
      >
        <div className="lg:col-span-4 space-y-6">
          <div>
            <h2 className="font-display text-2xl font-semibold text-neutral-900 dark:text-neutral-100">
              Customer Reviews
            </h2>
            <div className="mt-2 flex items-baseline gap-3">
              <span className="text-4xl font-bold tabular-nums">{product.rating.toFixed(1)}</span>
              <span className="text-sm text-neutral-500">out of 5 ({product.reviewCount} reviews)</span>
            </div>
          </div>

          <div className="space-y-2">
            {ratingBreakdown.map((row) => (
              <div key={row.star} className="flex items-center gap-3 text-xs">
                <span className="w-8 font-mono tabular-nums text-neutral-600 dark:text-neutral-400">
                  {row.star} ★
                </span>
                <div className="flex-1 h-2 rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden">
                  <div
                    className="h-full bg-amber-500"
                    style={{ width: `${row.pct}%` }}
                  />
                </div>
                <span className="w-8 text-right font-mono tabular-nums text-neutral-500">
                  {row.count}
                </span>
              </div>
            ))}
          </div>

          {/* Submit review */}
          <form
            onSubmit={handleReviewSubmit}
            className="p-5 rounded-2xl bg-white dark:bg-[#14161A] border border-neutral-200 dark:border-neutral-800 space-y-3"
          >
            <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
              Write a review
            </h3>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRevRating(n)}
                  aria-label={`Rate ${n} stars`}
                  className="p-1"
                >
                  <Star
                    className={`w-5 h-5 ${
                      n <= revRating
                        ? 'fill-amber-500 text-amber-500'
                        : 'text-neutral-300 dark:text-neutral-700'
                    }`}
                  />
                </button>
              ))}
            </div>
            <input
              type="text"
              value={revTitle}
              onChange={(e) => setRevTitle(e.target.value)}
              placeholder="Headline (e.g. Crisp midrange clarity)"
              className="w-full px-3 py-2 rounded-lg bg-[#FAF9F7] dark:bg-[#0E1014] border border-neutral-200 dark:border-neutral-800 text-sm"
            />
            <textarea
              rows={3}
              value={revComment}
              onChange={(e) => setRevComment(e.target.value)}
              placeholder="Share build quality, battery, or comfort details..."
              className="w-full px-3 py-2 rounded-lg bg-[#FAF9F7] dark:bg-[#0E1014] border border-neutral-200 dark:border-neutral-800 text-sm"
            />
            {revError && <p className="text-xs text-red-600 dark:text-red-400">{revError}</p>}
            <button
              type="submit"
              disabled={submittingRev}
              className="w-full py-2.5 rounded-xl bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 text-xs font-semibold hover:bg-[#1D4ED8] dark:hover:bg-[#3B82F6] dark:hover:text-white transition-colors"
            >
              {submittingRev ? 'Submitting...' : 'Submit Review'}
            </button>
          </form>
        </div>

        <div className="lg:col-span-8 space-y-4">
          {reviews.length === 0 ? (
            <div className="p-8 rounded-2xl bg-white dark:bg-[#14161A] border border-neutral-200 dark:border-neutral-800 text-sm text-neutral-500">
              No written reviews yet for this object. Be the first to share your experience.
            </div>
          ) : (
            reviews.map((rev) => (
              <article
                key={rev.id}
                className="p-6 rounded-2xl bg-white dark:bg-[#14161A] border border-neutral-200/80 dark:border-neutral-800 space-y-2"
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                      {rev.title}
                    </span>
                    {rev.verifiedPurchase && (
                      <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 dark:text-emerald-400">
                        <Check className="w-3 h-3" /> Verified
                      </span>
                    )}
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold tabular-nums">
                    <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                    {rev.rating}.0
                  </span>
                </div>
                <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
                  {rev.comment}
                </p>
                <p className="text-xs text-neutral-500">
                  {rev.userName} · {formatDate(rev.createdAt)}
                </p>
              </article>
            ))
          )}
        </div>
      </section>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="pt-10 border-t border-neutral-200 dark:border-neutral-800 space-y-6">
          <h2 className="font-display text-2xl font-semibold text-neutral-900 dark:text-neutral-100">
            Related in {product.categoryName}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {relatedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Recently Viewed */}
      {recentlyViewedProducts.length > 0 && (
        <section className="pt-10 border-t border-neutral-200 dark:border-neutral-800 space-y-6">
          <h2 className="font-display text-xl font-semibold text-neutral-900 dark:text-neutral-100">
            Recently Viewed
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {recentlyViewedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
