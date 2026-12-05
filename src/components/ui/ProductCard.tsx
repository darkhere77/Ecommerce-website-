import { Heart, ShoppingBag, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatINR, getDiscountPercent } from '../../lib/format';
import { useApp } from '../../store/AppContext';
import type { Product } from '../../types';
import { ProductImage } from './ProductImage';

interface ProductCardProps {
  product: Product;
  layout?: 'grid' | 'list';
}

export function ProductCard({ product, layout = 'grid' }: ProductCardProps) {
  const { addToCart, toggleWishlist, wishlist } = useApp();
  const isWishlisted = wishlist.includes(product.id);
  const defaultVariant =
    product.variants.find((v) => v.stock > 0) ?? product.variants[0];
  const totalStock = product.variants.reduce((sum, v) => sum + v.stock, 0);
  const price = product.basePrice + (defaultVariant?.priceDelta ?? 0);
  const discount = getDiscountPercent(product.mrp, price);

  if (layout === 'list') {
    return (
      <article className="group flex flex-col sm:flex-row gap-6 bg-white dark:bg-[#14161A] border border-neutral-200/80 dark:border-neutral-800 rounded-2xl p-4 transition-all duration-200 hover:shadow-md">
        <Link
          to={`/product/${product.slug}`}
          className="relative w-full sm:w-56 aspect-[4/3] shrink-0 overflow-hidden rounded-xl bg-[#F3F2EF] dark:bg-neutral-900"
        >
          <ProductImage
            src={product.images[0]}
            alt={product.name}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        </Link>
        <div className="flex flex-1 flex-col justify-between gap-4 py-1">
          <div>
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                <span>{product.brand}</span>
                <span aria-hidden="true">·</span>
                <span>{product.categoryName}</span>
                {totalStock === 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-red-600 dark:text-red-400 font-medium">Out of stock</span>
                  </>
                )}
              </div>
              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                aria-label={isWishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
                className="p-2 rounded-lg text-neutral-500 hover:text-[#1D4ED8] dark:hover:text-blue-400 transition-colors"
              >
                <Heart
                  className={`w-4 h-4 ${isWishlisted ? 'fill-[#1D4ED8] text-[#1D4ED8] dark:fill-blue-400 dark:text-blue-400' : ''}`}
                />
              </button>
            </div>
            <Link to={`/product/${product.slug}`} className="block mt-1">
              <h3 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100 group-hover:text-[#1D4ED8] dark:group-hover:text-blue-400 transition-colors">
                {product.name}
              </h3>
            </Link>
            <p className="mt-1.5 text-sm text-neutral-600 dark:text-neutral-400 line-clamp-2 max-w-2xl">
              {product.tagline}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-neutral-100 dark:border-neutral-800/80">
            <div className="flex items-baseline gap-2.5">
              <span className="text-lg font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
                {formatINR(price)}
              </span>
              {discount > 0 && (
                <>
                  <span className="text-sm line-through tabular-nums text-neutral-400">
                    {formatINR(product.mrp)}
                  </span>
                  <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    {discount}% off
                  </span>
                </>
              )}
              <span className="inline-flex items-center gap-1 text-xs text-neutral-600 dark:text-neutral-400 ml-2 tabular-nums">
                <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                {product.rating.toFixed(1)} ({product.reviewCount})
              </span>
            </div>

            <button
              type="button"
              disabled={!defaultVariant || totalStock === 0}
              onClick={() => defaultVariant && addToCart(product.id, defaultVariant.id, 1, true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 hover:bg-[#1D4ED8] dark:hover:bg-[#3B82F6] dark:hover:text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="w-4 h-4" />
              {totalStock === 0 ? 'Sold out' : 'Add to bag'}
            </button>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="group flex flex-col bg-white dark:bg-[#14161A] border border-neutral-200/80 dark:border-neutral-800 rounded-2xl overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative aspect-[4/3] overflow-hidden bg-[#F3F2EF] dark:bg-neutral-900">
        <Link to={`/product/${product.slug}`} className="block w-full h-full">
          <ProductImage
            src={product.images[0]}
            alt={product.name}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        </Link>
        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-label={isWishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/90 dark:bg-neutral-900/90 backdrop-blur-sm flex items-center justify-center text-neutral-700 dark:text-neutral-200 hover:text-[#1D4ED8] transition-colors shadow-sm"
        >
          <Heart
            className={`w-4 h-4 ${isWishlisted ? 'fill-[#1D4ED8] text-[#1D4ED8] dark:fill-blue-400 dark:text-blue-400' : ''}`}
          />
        </button>
      </div>

      <div className="flex flex-1 flex-col justify-between p-4 gap-3">
        <div>
          <div className="flex items-center justify-between gap-2 text-xs text-neutral-500 dark:text-neutral-400">
            <span className="truncate">
              {product.brand} · {product.categoryName}
            </span>
            <span className="inline-flex items-center gap-1 shrink-0 tabular-nums">
              <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
              {product.rating.toFixed(1)}
            </span>
          </div>
          <Link to={`/product/${product.slug}`} className="block mt-1">
            <h3 className="text-base font-semibold text-neutral-900 dark:text-neutral-100 leading-snug line-clamp-2 min-h-[2.75rem] group-hover:text-[#1D4ED8] dark:group-hover:text-blue-400 transition-colors">
              {product.name}
            </h3>
          </Link>
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400 line-clamp-1">
            {totalStock === 0
              ? 'Currently out of stock'
              : totalStock <= 5
                ? `Only ${totalStock} left`
                : product.tagline}
          </p>
        </div>

        <div className="flex items-center justify-between gap-3 pt-2 border-t border-neutral-100 dark:border-neutral-800/80">
          <div className="flex items-baseline gap-2">
            <span className="text-base font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
              {formatINR(price)}
            </span>
            {discount > 0 && (
              <span className="text-xs line-through tabular-nums text-neutral-400">
                {formatINR(product.mrp)}
              </span>
            )}
          </div>
          <button
            type="button"
            disabled={!defaultVariant || totalStock === 0}
            onClick={() => defaultVariant && addToCart(product.id, defaultVariant.id, 1, true)}
            aria-label={`Add ${product.name} to bag`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 hover:bg-[#1D4ED8] dark:hover:bg-[#3B82F6] dark:hover:text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            {totalStock === 0 ? 'Sold out' : 'Add'}
          </button>
        </div>
      </div>
    </article>
  );
}
