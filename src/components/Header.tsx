import React, { useMemo, useRef, useState } from 'react';
import {
  ChevronRight,
  Menu,
  Search,
  ShieldCheck,
  ShoppingCart,
  User,
  X,
} from 'lucide-react';
import { BRAND_INFO } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../utils/format';
import { SafeImage } from './SafeImage';

export function Header() {
  const {
    route,
    navigate,
    products,
    categories,
    searchQuery,
    setSearchQuery,
    cartCount,
    user,
    isAdmin,
    storeSettings,
  } = useStore();

  const [menuOpen, setMenuOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [bannerVisible, setBannerVisible] = useState(true);
  const blurTimer = useRef<number | null>(null);

  const suggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.ingredients.toLowerCase().includes(q),
      )
      .slice(0, 5);
  }, [products, searchQuery]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchFocused(false);
    const q = searchQuery.trim();
    navigate(q ? `/products?q=${encodeURIComponent(q)}` : '/products');
  };

  return (
    <>
      {/* Slim Dismissible Announcement Bar (<= 36px, Desktop only to preserve mobile sticky budget) */}
      {bannerVisible && storeSettings.promoHeadline && (
        <div className="hidden md:flex items-center justify-between bg-[#1A1A1F] text-stone-200 text-xs px-6 h-9 border-b border-white/10">
          <span className="truncate">{storeSettings.promoHeadline}</span>
          <div className="flex items-center gap-4 shrink-0">
            <span className="text-stone-400">{BRAND_INFO.cityState}</span>
            <button
              type="button"
              onClick={() => setBannerVisible(false)}
              aria-label="Dismiss announcement"
              className="text-stone-400 hover:text-white transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Primary Obsidian Header */}
      <header className="sticky top-0 z-40 bg-[#0E0E10] text-white border-b border-white/10">
        <div className="max-w-[1380px] mx-auto px-3 sm:px-4 lg:px-6 h-14 md:h-16 flex items-center justify-between gap-2 sm:gap-4 lg:gap-8">
          {/* Zone 1: Brand Wordmark */}
          <div className="flex items-center gap-1.5 sm:gap-3 min-w-0 shrink-0">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open store menu"
              className="lg:hidden w-9 h-9 -ml-1 rounded-lg flex items-center justify-center text-stone-200 hover:bg-white/10 transition-colors shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer group"
            >
              <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-[#F5B700] text-[#0E0E10] font-display font-extrabold text-xs sm:text-sm flex items-center justify-center tracking-tight shrink-0">
                AD
              </span>
              <span className="font-display font-bold text-[13px] sm:text-base md:text-lg tracking-tight text-white group-hover:text-[#F5B700] transition-colors">
                AD NUTRITION HUB
              </span>
            </button>
          </div>

          {/* Center Desktop Search Bar (Amazon-inspired instant product search) */}
          <div className="hidden md:block flex-1 max-w-xl relative">
            <form onSubmit={handleSearchSubmit} className="relative flex items-center">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => {
                  if (blurTimer.current) window.clearTimeout(blurTimer.current);
                  setSearchFocused(true);
                }}
                onBlur={() => {
                  blurTimer.current = window.setTimeout(() => setSearchFocused(false), 180);
                }}
                placeholder="Search Whey Protein, Shilajit, Creatine, Mass Gainer..."
                aria-label="Search supplements"
                className="w-full h-10 pl-4 pr-12 rounded-xl bg-white text-[#0E0E10] placeholder:text-stone-400 text-sm focus:outline-none focus:ring-2 focus:ring-[#F5B700]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-11 p-1 text-stone-400 hover:text-stone-700"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <button
                type="submit"
                aria-label="Search"
                className="absolute right-1 w-8 h-8 rounded-lg bg-[#F5B700] hover:bg-[#E0A700] text-[#0E0E10] flex items-center justify-center transition-colors cursor-pointer"
              >
                <Search className="w-4 h-4" strokeWidth={2.2} />
              </button>
            </form>

            {/* Instant Search Dropdown */}
            {searchFocused && suggestions.length > 0 && (
              <div className="absolute left-0 right-0 top-12 bg-white text-[#0E0E10] rounded-2xl border border-stone-200 shadow-xl overflow-hidden z-50">
                {suggestions.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onMouseDown={() => {
                      setSearchFocused(false);
                      navigate(`/product/${item.slug}`);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-stone-50 text-left border-b border-stone-100 last:border-b-0 transition-colors"
                  >
                    <SafeImage
                      src={item.images[0]}
                      alt={item.name}
                      className="w-10 h-10 rounded-lg object-contain bg-[#F3F3F1] p-1 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-[#0E0E10] truncate">
                        {item.name}
                      </p>
                      <p className="text-xs text-stone-500">
                        {item.category} ·{' '}
                        <span className="font-semibold text-[#0E0E10] tabular-nums">
                          {formatINR(item.price)}
                        </span>
                      </p>
                    </div>
                  </button>
                ))}
                <button
                  type="button"
                  onMouseDown={() => {
                    setSearchFocused(false);
                    navigate(`/products?q=${encodeURIComponent(searchQuery.trim())}`);
                  }}
                  className="w-full px-4 py-2.5 bg-stone-50 text-xs font-semibold text-[#0E0E10] hover:bg-stone-100 text-center"
                >
                  View all results for “{searchQuery.trim()}”
                </button>
              </div>
            )}
          </div>

          {/* Zone 2 & 3: Single-line Nav Links + Cart & Account */}
          <div className="flex items-center gap-5 shrink-0">
            <nav className="hidden lg:flex items-center gap-5 text-sm font-medium text-stone-300">
              <button
                type="button"
                onClick={() => navigate('/products')}
                className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  route === 'products' ? 'text-[#F5B700]' : ''
                }`}
              >
                Shop All
              </button>
              <button
                type="button"
                onClick={() => navigate('/categories')}
                className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  route === 'categories' || route === 'category' ? 'text-[#F5B700]' : ''
                }`}
              >
                Categories
              </button>
              <button
                type="button"
                onClick={() => navigate('/orders')}
                className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  route === 'orders' ? 'text-[#F5B700]' : ''
                }`}
              >
                Orders
              </button>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => navigate('/admin')}
                  className={`inline-flex items-center gap-1.5 hover:text-[#F5B700] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    route === 'admin' ? 'text-[#F5B700]' : 'text-[#F5B700]/90'
                  }`}
                >
                  <ShieldCheck className="w-4 h-4" />
                  Admin
                </button>
              )}
            </nav>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={() => navigate('/account')}
                aria-label="My Account"
                className="h-9 sm:h-10 px-2 sm:px-3 rounded-xl hover:bg-white/10 flex items-center gap-1.5 sm:gap-2 text-sm font-medium text-stone-200 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <User className="w-4 h-4" />
                <span className="hidden sm:inline max-w-[90px] truncate">
                  {user ? user.displayName?.split(' ')[0] || 'Account' : 'Sign In'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => navigate('/cart')}
                aria-label="Shopping Cart"
                className="relative h-9 sm:h-10 px-2.5 sm:px-3.5 rounded-xl bg-[#F5B700] hover:bg-[#E0A700] text-[#0E0E10] flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
              >
                <ShoppingCart className="w-4 h-4" strokeWidth={2.2} />
                <span>{cartCount}</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Non-Sticky Amazon-Style Search Bar (keeps mobile sticky <= 15% of viewport!) */}
      <div className="md:hidden bg-[#0E0E10] px-4 pb-3 pt-1 relative z-30">
        <form onSubmit={handleSearchSubmit} className="relative flex items-center">
          <Search className="w-4 h-4 text-stone-500 absolute left-3.5 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={() => {
              if (blurTimer.current) window.clearTimeout(blurTimer.current);
              setSearchFocused(true);
            }}
            onBlur={() => {
              blurTimer.current = window.setTimeout(() => setSearchFocused(false), 180);
            }}
            placeholder="Search AD Nutrition Hub..."
            aria-label="Search supplements"
            className="w-full h-11 pl-10 pr-20 rounded-full bg-white text-[#0E0E10] placeholder:text-stone-400 text-sm focus:outline-none focus:ring-2 focus:ring-[#F5B700]"
          />
          <button
            type="submit"
            className="absolute right-1.5 h-8 px-3.5 rounded-full bg-[#F5B700] text-[#0E0E10] text-xs font-bold"
          >
            Search
          </button>
        </form>
        {searchFocused && suggestions.length > 0 && (
          <div className="absolute left-4 right-4 top-13 bg-white text-[#0E0E10] rounded-2xl border border-stone-200 shadow-xl overflow-hidden z-50">
            {suggestions.map((item) => (
              <button
                key={`mob-${item.id}`}
                type="button"
                onMouseDown={() => {
                  setSearchFocused(false);
                  navigate(`/product/${item.slug}`);
                }}
                className="w-full flex items-center gap-3 px-3.5 py-2.5 hover:bg-stone-50 text-left border-b border-stone-100 last:border-b-0"
              >
                <SafeImage
                  src={item.images[0]}
                  alt={item.name}
                  className="w-9 h-9 rounded-lg object-contain bg-[#F3F3F1] p-1 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-[#0E0E10] truncate">
                    {item.name}
                  </p>
                  <p className="text-[11px] text-stone-500 tabular-nums">
                    {item.category} · <strong className="text-[#0E0E10]">{formatINR(item.price)}</strong>
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Category Quick-Scroll Bar (Non-sticky, Amazon-style instant department browsing) */}
      <div className="bg-white border-b border-stone-200">
        <div className="max-w-[1380px] mx-auto px-4 lg:px-6 flex items-center gap-1 overflow-x-auto no-scrollbar h-11">
          <button
            type="button"
            onClick={() => navigate('/products')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              route === 'products'
                ? 'bg-[#0E0E10] text-white'
                : 'text-stone-700 hover:bg-stone-100'
            }`}
          >
            All Supplements
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => navigate(`/category/${cat.slug}`)}
              className="px-3 py-1.5 text-xs font-medium text-stone-700 hover:text-[#0E0E10] hover:bg-stone-100 rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* Slide-out Mobile Navigation Drawer */}
      {menuOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            onClick={() => setMenuOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-[1px]"
          />
          <aside className="relative w-[84%] max-w-xs bg-white h-full overflow-y-auto shadow-2xl flex flex-col">
            <div className="bg-[#0E0E10] text-white px-5 py-5 flex items-center justify-between">
              <div>
                <p className="font-display font-bold text-base tracking-tight">
                  AD NUTRITION HUB
                </p>
                <p className="text-xs text-stone-400 mt-0.5">
                  {user ? `Hello, ${user.displayName || 'Customer'}` : 'Sign in for order tracking'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Close menu"
                className="w-9 h-9 rounded-lg flex items-center justify-center text-stone-300 hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 space-y-6 flex-1">
              <div>
                <p className="text-xs font-semibold text-stone-400 uppercase tracking-wider px-2 mb-2">
                  Shop by Category
                </p>
                <div className="space-y-0.5">
                  {categories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        navigate(`/category/${cat.slug}`);
                      }}
                      className="w-full flex items-center justify-between px-2.5 py-2.5 rounded-lg text-sm font-medium text-[#0E0E10] hover:bg-stone-100"
                    >
                      <span>{cat.name}</span>
                      <ChevronRight className="w-4 h-4 text-stone-400" />
                    </button>
                  ))}
                </div>
              </div>

              <div className="border-t border-stone-200 pt-4">
                <p className="text-xs font-semibold text-stone-400 uppercase tracking-wider px-2 mb-2">
                  Account & Store
                </p>
                {[
                  { label: 'My Account & Wishlist', path: '/account' },
                  { label: 'My Orders & Tracking', path: '/orders' },
                  ...(isAdmin ? [{ label: 'Admin Dashboard', path: '/admin' }] : []),
                  { label: 'About AD Nutrition Hub', path: '/about' },
                  { label: 'Contact & WhatsApp Support', path: '/contact' },
                  { label: 'Return & Refund Policy', path: '/returns' },
                  { label: 'Privacy Policy', path: '/privacy-policy' },
                  { label: 'Terms & Conditions', path: '/terms' },
                ].map((link) => (
                  <button
                    key={link.path}
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      navigate(link.path);
                    }}
                    className="w-full text-left px-2.5 py-2.5 rounded-lg text-sm font-medium text-stone-700 hover:bg-stone-100"
                  >
                    {link.label}
                  </button>
                ))}
              </div>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
