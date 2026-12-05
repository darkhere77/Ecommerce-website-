import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Menu,
  Moon,
  Search,
  ShoppingBag,
  Sun,
  User as UserIcon,
  X,
  ChevronRight,
  Shield,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { formatINR } from '../../lib/format';
import { useApp } from '../../store/AppContext';
import { ProductImage } from '../ui/ProductImage';

export function Header() {
  const {
    user,
    categories,
    products,
    activeCartCount,
    setCartDrawerOpen,
    theme,
    toggleTheme,
  } = useApp();

  const navigate = useNavigate();
  const [megaOpen, setMegaOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(searchQuery.trim()), 180);
    return () => clearTimeout(t);
  }, [searchQuery]);

  useEffect(() => {
    if (searchOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 50);
    }
  }, [searchOpen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMegaOpen(false);
        setSearchOpen(false);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const suggestions = useMemo(() => {
    if (!debouncedQuery) return [];
    const q = debouncedQuery.toLowerCase();
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.categoryName.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q)
      )
      .slice(0, 5);
  }, [debouncedQuery, products]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchOpen(false);
    navigate(`/shop${searchQuery.trim() ? `?q=${encodeURIComponent(searchQuery.trim())}` : ''}`);
  };

  return (
    <header
      className="sticky top-0 z-40 w-full bg-[#FAF9F7]/90 dark:bg-[#0B0C0E]/90 backdrop-blur-md border-b border-neutral-200/80 dark:border-neutral-800 no-print"
      onMouseLeave={() => setMegaOpen(false)}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Brand wordmark + mobile menu button */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open navigation menu"
            className="md:hidden p-2 -ml-2 rounded-lg text-neutral-700 dark:text-neutral-200 hover:bg-neutral-200/60 dark:hover:bg-neutral-800"
          >
            <Menu className="w-5 h-5" />
          </button>
          <Link
            to="/"
            className="font-display text-xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100 whitespace-nowrap shrink-0"
          >
            LUMEN
          </Link>
        </div>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-neutral-600 dark:text-neutral-300"
        >
          <div
            className="relative py-5"
            onMouseEnter={() => setMegaOpen(true)}
          >
            <Link
              to="/shop"
              className="hover:text-neutral-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Shop
            </Link>
          </div>
          <Link
            to="/shop?category=Audio"
            className="hover:text-neutral-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Audio
          </Link>
          <Link
            to="/shop?category=Wearables"
            className="hover:text-neutral-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Wearables
          </Link>
          <Link
            to="/shop?category=Home"
            className="hover:text-neutral-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Home
          </Link>
          <Link
            to="/about"
            className="hover:text-neutral-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            About
          </Link>
        </nav>

        {/* Zone 3: Utility & Primary Bag CTA */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            aria-label="Toggle product search"
            aria-expanded={searchOpen}
            className="p-2 rounded-lg text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200/60 dark:hover:bg-neutral-800 transition-colors"
          >
            <Search className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="p-2 rounded-lg text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200/60 dark:hover:bg-neutral-800 transition-colors"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {user?.role === 'admin' && (
            <Link
              to="/admin"
              aria-label="Admin dashboard"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-200/60 dark:hover:bg-neutral-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Shield className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-blue-400" />
              Admin
            </Link>
          )}

          <Link
            to={user ? '/account' : '/login'}
            aria-label={user ? 'My account' : 'Sign in'}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-sm font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-200/60 dark:hover:bg-neutral-800 transition-colors whitespace-nowrap shrink-0"
          >
            <UserIcon className="w-4 h-4" />
            <span className="hidden sm:inline max-w-[96px] truncate">
              {user ? user.name.split(' ')[0] : 'Sign in'}
            </span>
          </Link>

          <button
            type="button"
            onClick={() => setCartDrawerOpen(true)}
            aria-label={`Shopping bag with ${activeCartCount} items`}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Bag</span>
            <motion.span
              key={activeCartCount}
              initial={{ scale: 0.75 }}
              animate={{ scale: 1 }}
              transition={{ duration: 0.16 }}
              className="tabular-nums font-mono"
            >
              ({activeCartCount})
            </motion.span>
          </button>
        </div>
      </div>

      {/* Desktop Mega-Menu */}
      <AnimatePresence>
        {megaOpen && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.15 }}
            className="hidden md:block absolute left-0 right-0 top-full bg-white dark:bg-[#14161A] border-b border-neutral-200 dark:border-neutral-800 shadow-lg"
          >
            <div className="max-w-7xl mx-auto px-6 py-8 grid grid-cols-12 gap-8">
              <div className="col-span-4 space-y-3">
                <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                  Departments
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {categories.map((cat) => (
                    <Link
                      key={cat.id}
                      to={`/shop?category=${encodeURIComponent(cat.name)}`}
                      onClick={() => setMegaOpen(false)}
                      className="flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                    >
                      <span>{cat.name}</span>
                      <span className="text-xs text-neutral-400 tabular-nums">
                        {cat.productCount ?? 7}
                      </span>
                    </Link>
                  ))}
                </div>
                <Link
                  to="/shop"
                  onClick={() => setMegaOpen(false)}
                  className="inline-flex items-center gap-1 text-sm font-medium text-[#1D4ED8] dark:text-blue-400 hover:underline pt-2"
                >
                  Browse full catalog <ChevronRight className="w-4 h-4" />
                </Link>
              </div>
              <div className="col-span-8 grid grid-cols-3 gap-4">
                {products.filter((p) => p.isFeatured).slice(0, 3).map((prod) => (
                  <Link
                    key={prod.id}
                    to={`/product/${prod.slug}`}
                    onClick={() => setMegaOpen(false)}
                    className="group flex items-center gap-3 p-2.5 rounded-xl hover:bg-neutral-100/80 dark:hover:bg-neutral-800/60 transition-colors"
                  >
                    <div className="w-16 h-16 rounded-lg overflow-hidden bg-neutral-100 dark:bg-neutral-900 shrink-0">
                      <ProductImage src={prod.images[0]} alt={prod.name} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                        {prod.categoryName}
                      </p>
                      <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 truncate group-hover:text-[#1D4ED8]">
                        {prod.name}
                      </p>
                      <p className="text-xs font-medium tabular-nums text-neutral-700 dark:text-neutral-300 mt-0.5">
                        {formatINR(prod.basePrice)}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Expandable Search Bar with Debounced Suggestions */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.15 }}
            className="border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#14161A]"
          >
            <div className="max-w-3xl mx-auto px-4 sm:px-6 py-4">
              <form onSubmit={handleSearchSubmit} className="relative flex items-center gap-2">
                <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 pointer-events-none" />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search headphones, watches, lamps, carry..."
                  aria-label="Search products"
                  className="w-full pl-10 pr-24 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                />
                <button
                  type="submit"
                  className="absolute right-10 px-3 py-1 rounded-lg bg-[#1D4ED8] text-white text-xs font-medium hover:bg-[#1E40AF]"
                >
                  Search
                </button>
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  aria-label="Close search"
                  className="p-2 text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </form>

              {suggestions.length > 0 && (
                <div className="mt-3 divide-y divide-neutral-100 dark:divide-neutral-800 border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden">
                  {suggestions.map((item) => (
                    <Link
                      key={item.id}
                      to={`/product/${item.slug}`}
                      onClick={() => setSearchOpen(false)}
                      className="flex items-center justify-between gap-4 px-4 py-2.5 bg-white dark:bg-[#14161A] hover:bg-neutral-50 dark:hover:bg-neutral-800/70 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-lg overflow-hidden bg-neutral-100 shrink-0">
                          <ProductImage src={item.images[0]} alt={item.name} />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-neutral-900 dark:text-neutral-100 truncate">
                            {item.name}
                          </p>
                          <p className="text-xs text-neutral-500 truncate">
                            {item.brand} · {item.categoryName}
                          </p>
                        </div>
                      </div>
                      <span className="text-sm font-semibold tabular-nums text-neutral-900 dark:text-neutral-100 shrink-0">
                        {formatINR(item.basePrice)}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile Slide-In Navigation Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 md:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              aria-label="Mobile navigation"
              className="fixed top-0 bottom-0 left-0 w-72 max-w-[85vw] bg-white dark:bg-[#14161A] border-r border-neutral-200 dark:border-neutral-800 p-6 flex flex-col justify-between overflow-y-auto"
            >
              <div>
                <div className="flex items-center justify-between pb-4 border-b border-neutral-200 dark:border-neutral-800">
                  <span className="font-display text-lg font-bold text-neutral-900 dark:text-neutral-100">
                    LUMEN
                  </span>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-label="Close navigation menu"
                    className="p-2 rounded-lg text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="mt-5 space-y-1">
                  <Link
                    to="/shop"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3 py-2.5 rounded-lg text-sm font-semibold text-neutral-900 dark:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                  >
                    All Products
                  </Link>
                  {categories.map((cat) => (
                    <Link
                      key={cat.id}
                      to={`/shop?category=${encodeURIComponent(cat.name)}`}
                      onClick={() => setMobileMenuOpen(false)}
                      className="block px-3 py-2.5 rounded-lg text-sm font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                    >
                      {cat.name}
                    </Link>
                  ))}
                </div>

                <div className="mt-6 pt-5 border-t border-neutral-200 dark:border-neutral-800 space-y-1">
                  <Link
                    to="/cart"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3 py-2.5 rounded-lg text-sm font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                  >
                    Shopping Bag ({activeCartCount})
                  </Link>
                  <Link
                    to={user ? '/account' : '/login'}
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3 py-2.5 rounded-lg text-sm font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                  >
                    {user ? `Account (${user.name.split(' ')[0]})` : 'Sign In / Register'}
                  </Link>
                  {user?.role === 'admin' && (
                    <Link
                      to="/admin"
                      onClick={() => setMobileMenuOpen(false)}
                      className="block px-3 py-2.5 rounded-lg text-sm font-medium text-[#1D4ED8] dark:text-blue-400 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                    >
                      Admin Console
                    </Link>
                  )}
                  <Link
                    to="/about"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3 py-2.5 rounded-lg text-sm font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                  >
                    About & Help
                  </Link>
                </div>
              </div>

              <div className="pt-4 border-t border-neutral-200 dark:border-neutral-800 text-xs text-neutral-500">
                Free India shipping above ₹999
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </header>
  );
}
