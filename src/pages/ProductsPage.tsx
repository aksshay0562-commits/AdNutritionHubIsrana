import React, { useMemo, useState } from 'react';
import {
  Grid2X2,
  List,
  RotateCcw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../utils/format';

type SortOption =
  | 'featured'
  | 'price_asc'
  | 'price_desc'
  | 'rating_desc'
  | 'discount_desc';

export function ProductsPage({ categorySlug }: { categorySlug?: string }) {
  const { products, categories, searchQuery, setSearchQuery, navigate } = useStore();

  const matchedCategory = useMemo(() => {
    if (!categorySlug) return null;
    return (
      categories.find((c) => c.slug.toLowerCase() === categorySlug.toLowerCase()) ||
      null
    );
  }, [categories, categorySlug]);

  const [selectedCategory, setSelectedCategory] = useState<string>(
    matchedCategory ? matchedCategory.name : 'All',
  );
  const [maxPrice, setMaxPrice] = useState<number>(10000);
  const [minRating, setMinRating] = useState<number>(0);
  const [inStockOnly, setInStockOnly] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [viewMode, setViewMode] = useState<'responsive' | 'list' | 'grid'>('responsive');
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  // Sync category prop when navigating between categories
  React.useEffect(() => {
    setSelectedCategory(matchedCategory ? matchedCategory.name : 'All');
  }, [matchedCategory]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (
        selectedCategory !== 'All' &&
        p.category.toLowerCase() !== selectedCategory.toLowerCase()
      ) {
        return false;
      }
      if (p.price > maxPrice) return false;
      if (p.rating < minRating) return false;
      if (inStockOnly && p.stock <= 0) return false;
      if (q) {
        const hay = `${p.name} ${p.brand} ${p.category} ${p.shortTag} ${p.ingredients} ${p.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    switch (sortBy) {
      case 'price_asc':
        return [...list].sort((a, b) => a.price - b.price);
      case 'price_desc':
        return [...list].sort((a, b) => b.price - a.price);
      case 'rating_desc':
        return [...list].sort((a, b) => b.rating - a.rating);
      case 'discount_desc':
        return [...list].sort((a, b) => b.discountPercent - a.discountPercent);
      default:
        return list;
    }
  }, [products, selectedCategory, maxPrice, minRating, inStockOnly, searchQuery, sortBy]);

  const resetFilters = () => {
    setSelectedCategory('All');
    setMaxPrice(10000);
    setMinRating(0);
    setInStockOnly(false);
    setSearchQuery('');
    setSortBy('featured');
    if (categorySlug) navigate('/products');
  };

  const filterPanelContent = (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-display font-bold text-base text-[#0E0E10]">
          Filters
        </h2>
        <button
          type="button"
          onClick={resetFilters}
          className="text-xs font-semibold text-stone-600 hover:text-[#0E0E10] inline-flex items-center gap-1 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset
        </button>
      </div>

      {/* Category Filter */}
      <div>
        <p className="text-xs font-semibold text-stone-500 uppercase tracking-wider mb-2.5">
          Department
        </p>
        <div className="space-y-1 max-h-64 overflow-y-auto pr-1">
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('All');
              if (categorySlug) navigate('/products');
            }}
            className={`w-full text-left px-2.5 py-1.5 rounded-lg text-sm transition-colors cursor-pointer ${
              selectedCategory === 'All'
                ? 'bg-[#0E0E10] text-white font-semibold'
                : 'text-stone-700 hover:bg-stone-100'
            }`}
          >
            All Supplements
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.name)}
              className={`w-full text-left px-2.5 py-1.5 rounded-lg text-sm transition-colors cursor-pointer ${
                selectedCategory === cat.name
                  ? 'bg-[#0E0E10] text-white font-semibold'
                  : 'text-stone-700 hover:bg-stone-100'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* Price Ceiling */}
      <div className="border-t border-stone-200 pt-5">
        <div className="flex items-center justify-between text-xs mb-2">
          <span className="font-semibold text-stone-500 uppercase tracking-wider">
            Max Price
          </span>
          <span className="font-bold text-[#0E0E10] tabular-nums">
            Up to {formatINR(maxPrice)}
          </span>
        </div>
        <input
          type="range"
          min={500}
          max={10000}
          step={250}
          value={maxPrice}
          onChange={(e) => setMaxPrice(Number(e.target.value))}
          className="w-full accent-[#0E0E10] cursor-pointer"
        />
        <div className="flex justify-between text-[11px] text-stone-400 tabular-nums mt-1">
          <span>₹500</span>
          <span>₹5,000</span>
          <span>₹10,000</span>
        </div>
      </div>

      {/* Customer Rating */}
      <div className="border-t border-stone-200 pt-5">
        <p className="text-xs font-semibold text-stone-500 uppercase tracking-wider mb-2.5">
          Customer Rating
        </p>
        <div className="space-y-1.5">
          {[0, 4, 4.5, 4.8].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setMinRating(r)}
              className={`w-full text-left px-2.5 py-1.5 rounded-lg text-sm transition-colors cursor-pointer ${
                minRating === r
                  ? 'bg-stone-100 text-[#0E0E10] font-semibold'
                  : 'text-stone-600 hover:bg-stone-50'
              }`}
            >
              {r === 0 ? 'All ratings' : `${r}★ & above`}
            </button>
          ))}
        </div>
      </div>

      {/* Availability */}
      <div className="border-t border-stone-200 pt-5">
        <label className="flex items-center gap-2.5 text-sm text-stone-700 cursor-pointer">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => setInStockOnly(e.target.checked)}
            className="w-4 h-4 rounded accent-[#0E0E10]"
          />
          <span>In stock only</span>
        </label>
      </div>
    </div>
  );

  return (
    <main className="max-w-[1380px] mx-auto px-4 lg:px-6 pt-5 md:pt-7">
      {/* Page Header & Sort Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-stone-200">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#0E0E10] tracking-tight">
            {selectedCategory !== 'All'
              ? selectedCategory
              : searchQuery.trim()
                ? `Search: “${searchQuery.trim()}”`
                : 'All Supplements'}
          </h1>
          <p className="mt-1 text-sm text-stone-500 tabular-nums">
            Showing {filteredProducts.length} authentic{' '}
            {filteredProducts.length === 1 ? 'product' : 'products'}
            {matchedCategory ? ` · ${matchedCategory.description}` : ''}
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => setMobileFilterOpen(true)}
            className="lg:hidden h-10 px-3.5 rounded-xl border border-stone-300 bg-white text-sm font-semibold text-[#0E0E10] inline-flex items-center gap-2"
          >
            <SlidersHorizontal className="w-4 h-4" />
            Filters
          </button>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            aria-label="Sort products"
            className="h-10 px-3.5 rounded-xl border border-stone-300 bg-white text-sm font-medium text-[#0E0E10] focus:outline-none focus:ring-2 focus:ring-[#F5B700]"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="rating_desc">Avg. Customer Review</option>
            <option value="discount_desc">Highest Discount %</option>
          </select>

          <div className="hidden sm:flex items-center p-1 bg-stone-200/70 rounded-xl">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              className={`p-2 rounded-lg transition-colors cursor-pointer ${
                viewMode !== 'list' ? 'bg-white text-[#0E0E10] shadow-xs' : 'text-stone-600'
              }`}
            >
              <Grid2X2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="List view"
              className={`p-2 rounded-lg transition-colors cursor-pointer ${
                viewMode === 'list' ? 'bg-white text-[#0E0E10] shadow-xs' : 'text-stone-600'
              }`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Content Grid with Sticky Desktop Filter Sidebar */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="hidden lg:block lg:col-span-3 bg-white border border-stone-200/90 rounded-2xl p-5 sticky top-20">
          {filterPanelContent}
        </aside>

        <section className="lg:col-span-9">
          {filteredProducts.length === 0 ? (
            <div className="bg-white border border-stone-200 rounded-2xl p-10 text-center">
              <p className="font-display font-bold text-xl text-[#0E0E10]">
                No matching supplements found
              </p>
              <p className="mt-1.5 text-sm text-stone-500">
                Try clearing a filter or searching for Whey Protein, Creatine, or Shilajit.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-5 h-10 px-5 rounded-full bg-[#0E0E10] text-white text-sm font-semibold hover:bg-stone-800 cursor-pointer"
              >
                Reset All Filters
              </button>
            </div>
          ) : viewMode === 'list' ? (
            <div className="space-y-3.5">
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} variant="list" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5 sm:gap-5">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  variant={viewMode === 'grid' ? 'grid' : 'responsive'}
                />
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Mobile Filter Sheet */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex justify-end">
          <div
            onClick={() => setMobileFilterOpen(false)}
            className="fixed inset-0 bg-black/50"
          />
          <div className="relative w-[86%] max-w-sm bg-white h-full overflow-y-auto p-5 shadow-2xl">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-stone-200">
              <span className="font-display font-bold text-lg text-[#0E0E10]">
                Filter Supplements
              </span>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-stone-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {filterPanelContent}
            <button
              type="button"
              onClick={() => setMobileFilterOpen(false)}
              className="mt-6 w-full h-11 rounded-full bg-[#F5B700] text-[#0E0E10] font-semibold text-sm"
            >
              Show {filteredProducts.length} Results
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
