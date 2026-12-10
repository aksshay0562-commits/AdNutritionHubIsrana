import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  MapPin,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { SafeImage } from '../components/SafeImage';
import { useStore } from '../context/StoreContext';
import { BRAND_INFO, STUDIO_IMAGES } from '../data/catalog';
import { SectionTag } from '../types';
import { formatINR } from '../utils/format';

const COLLECTION_TABS: { id: SectionTag; label: string; subtitle: string }[] = [
  {
    id: 'trending',
    label: 'Trending',
    subtitle: 'Most searched sports nutrition formulas this week across India',
  },
  {
    id: 'bestseller',
    label: 'Best Sellers',
    subtitle: 'Top-rated daily staples trusted by athletes and gym lifters',
  },
  {
    id: 'deal',
    label: 'Featured Deals',
    subtitle: 'High-savings combo packs and value tubs up to 43% off MRP',
  },
  {
    id: 'new',
    label: 'New Arrivals',
    subtitle: 'Fresh lab-verified wellness, herbal, and recovery launches',
  },
  {
    id: 'recommended',
    label: 'Recommended',
    subtitle: 'Balanced daily stacks curated by our Israna nutrition desk',
  },
];

export function HomePage() {
  const { products, categories, navigate, storeSettings } = useStore();
  const [activeTab, setActiveTab] = useState<SectionTag>('trending');

  const activeCollection = useMemo(() => {
    const filtered = products.filter((p) => p.sectionTags.includes(activeTab));
    return filtered.length > 0 ? filtered.slice(0, 8) : products.slice(0, 8);
  }, [products, activeTab]);

  const featuredDeals = useMemo(() => {
    return [...products]
      .sort((a, b) => b.discountPercent - a.discountPercent)
      .slice(0, 4);
  }, [products]);

  const currentTabMeta =
    COLLECTION_TABS.find((t) => t.id === activeTab) || COLLECTION_TABS[0];

  return (
    <main className="max-w-[1380px] mx-auto px-4 lg:px-6 pt-5 md:pt-7 space-y-12 md:space-y-16">
      {/* 1. Storefront Editorial Hero */}
      <section className="space-y-4">
        <div className="bg-[#0E0E10] text-white rounded-3xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch border border-stone-800">
          {/* Left Copy Column */}
          <div className="lg:col-span-6 p-6 sm:p-10 lg:p-12 flex flex-col justify-between">
            <div>
              <p className="text-xs font-semibold tracking-wider text-[#F5B700] uppercase">
                AD NUTRITION HUB · Israna, Haryana
              </p>
              <h1
                className="mt-3 font-display font-bold text-3xl sm:text-4xl lg:text-[46px] leading-[1.08] tracking-tight text-white max-w-xl"
                style={{ textWrap: 'balance' }}
              >
                Authentic Sports Nutrition Delivered Across India
              </h1>
              <p className="mt-4 text-sm sm:text-base text-stone-300 leading-relaxed max-w-lg">
                Lab-verified Whey Protein Isolate, 200-Mesh Creatine, Pure Himalayan Shilajit, and daily athletic essentials — factory sealed and dispatched directly from Haryana.
              </p>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => navigate('/products')}
                className="h-12 px-6 rounded-full bg-[#F5B700] hover:bg-[#E0A700] text-[#0E0E10] font-semibold text-sm inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>Shop All Supplements</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/category/whey-protein')}
                className="h-12 px-6 rounded-full bg-white/10 hover:bg-white/15 text-white font-semibold text-sm transition-colors whitespace-nowrap cursor-pointer"
              >
                Explore Whey Protein
              </button>
            </div>
          </div>

          {/* Right Studio Imagery Column */}
          <div className="lg:col-span-6 relative min-h-[240px] sm:min-h-[320px] lg:min-h-full bg-[#151518]">
            <SafeImage
              src={STUDIO_IMAGES.hero}
              alt="AD Nutrition Hub signature black and gold supplement collection"
              className="w-full h-full object-cover lg:absolute lg:inset-0"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0E0E10]/70 via-transparent to-transparent lg:bg-gradient-to-r lg:from-[#0E0E10]/55 lg:via-transparent lg:to-transparent pointer-events-none" />
            <div className="absolute bottom-4 left-4 right-4 sm:bottom-6 sm:left-6 flex items-center justify-between text-xs text-stone-200">
              <span className="font-medium">
                Signature Series · Up to 43% off M.R.P.
              </span>
              <span className="tabular-nums font-semibold text-[#F5B700]">
                Free shipping {formatINR(storeSettings.freeDeliveryThreshold)}+
              </span>
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column Store Assurance Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            {
              icon: ShieldCheck,
              title: '100% Authentic Sealed',
              desc: 'Direct batch-verified tubs',
            },
            {
              icon: Truck,
              title: 'Pan-India Fast Dispatch',
              desc: `Free delivery above ${formatINR(storeSettings.freeDeliveryThreshold)}`,
            },
            {
              icon: Award,
              title: 'UPI, Cards & COD',
              desc: 'Safe Indian checkout options',
            },
            {
              icon: MapPin,
              title: 'Israna, Haryana Store',
              desc: 'Direct WhatsApp order desk',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="bg-white border border-stone-200/90 rounded-2xl px-4 py-3.5 flex items-center gap-3"
              >
                <div className="w-9 h-9 rounded-xl bg-stone-100 text-[#0E0E10] flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4" strokeWidth={2} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-semibold text-[#0E0E10] truncate">
                    {item.title}
                  </p>
                  <p className="text-[11px] sm:text-xs text-stone-500 truncate">
                    {item.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 2. Curated Collections Showcase (Trending, Best Sellers, Deals, New Arrivals, Recommended) */}
      <section className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#0E0E10] tracking-tight">
              Shop Curated Nutrition
            </h2>
            <p className="mt-1 text-sm text-stone-600">
              {currentTabMeta.subtitle}
            </p>
          </div>

          {/* Functional Collection Filter Tabs */}
          <div
            role="tablist"
            aria-label="Product collections"
            className="flex items-center gap-1 p-1 bg-stone-200/70 rounded-xl overflow-x-auto no-scrollbar"
          >
            {COLLECTION_TABS.map((tab) => (
              <button
                key={tab.id}
                role="tab"
                aria-selected={activeTab === tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-white text-[#0E0E10] shadow-xs'
                    : 'text-stone-600 hover:text-[#0E0E10]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Amazon-style horizontal stack on mobile, 4-col clean grid on desktop */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
          {activeCollection.map((product) => (
            <ProductCard key={product.id} product={product} variant="responsive" />
          ))}
        </div>

        <div className="flex justify-center pt-1">
          <button
            type="button"
            onClick={() => navigate('/products')}
            className="h-11 px-6 rounded-full border border-stone-300 bg-white hover:bg-stone-50 text-sm font-semibold text-[#0E0E10] inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <span>Browse Full Catalog ({products.length} Products)</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* 3. Shop by Category (All 12 Supplement Departments) */}
      <section className="space-y-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#0E0E10] tracking-tight">
              Shop by Category
            </h2>
            <p className="mt-1 text-sm text-stone-600">
              12 specialized departments covering performance, Ayurveda, and daily wellness
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/categories')}
            className="text-sm font-semibold text-[#0E0E10] hover:text-[#9A6F00] inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>All Categories</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
          {categories.map((cat) => {
            const count = products.filter(
              (p) => p.category.toLowerCase() === cat.name.toLowerCase(),
            ).length;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => navigate(`/category/${cat.slug}`)}
                className="group bg-white border border-stone-200/90 rounded-2xl p-3.5 text-left hover:border-stone-400 transition-all cursor-pointer flex flex-col justify-between"
              >
                <div className="w-full aspect-square rounded-xl bg-[#F3F3F1] p-3 flex items-center justify-center overflow-hidden">
                  <SafeImage
                    src={cat.image}
                    alt={cat.name}
                    className="w-full h-full object-contain mix-blend-multiply group-hover:scale-105 transition-transform duration-200"
                  />
                </div>
                <div className="mt-3">
                  <p className="text-sm font-semibold text-[#0E0E10] group-hover:text-[#9A6F00] transition-colors truncate">
                    {cat.name}
                  </p>
                  <p className="text-xs text-stone-500 mt-0.5 tabular-nums">
                    {count} {count === 1 ? 'item' : 'items'}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 4. Top Savings & Brand Authenticity Spotlight */}
      <section className="space-y-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#0E0E10] tracking-tight">
              Maximum Value Deals
            </h2>
            <p className="mt-1 text-sm text-stone-600">
              Highest MRP discounts available today on sealed AD NUTRITION HUB tubs
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
          {featuredDeals.map((product) => (
            <ProductCard key={product.id} product={product} variant="responsive" />
          ))}
        </div>
      </section>

      {/* 5. Israna, Haryana Direct Authenticity Promise */}
      <section className="bg-white border border-stone-200 rounded-3xl p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7 space-y-4">
          <p className="text-xs font-semibold tracking-wider text-[#9A6F00] uppercase">
            Direct from Israna, Haryana
          </p>
          <h2
            className="font-display font-bold text-2xl sm:text-3xl text-[#0E0E10] tracking-tight"
            style={{ textWrap: 'balance' }}
          >
            Zero Middlemen. Zero Counterfeits. Guaranteed Purity.
          </h2>
          <p className="text-sm sm:text-base text-stone-600 leading-relaxed">
            Every supplement sold at AD NUTRITION HUB is sourced directly through verified brand channels, climate-stored at our Israna facility, and shipped with tamper-evident seals and GST invoicing.
          </p>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 text-sm text-stone-700">
            {[
              'Fresh long-expiry manufacturing batches',
              'Dedicated nutrition guidance on WhatsApp',
              'Fast 2–4 day delivery across Haryana, NCR & India',
              'Transparent pricing in Indian Rupees (₹)',
            ].map((point) => (
              <li key={point} className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="lg:col-span-5 bg-[#0E0E10] text-white rounded-2xl p-6 space-y-4">
          <h3 className="font-display font-bold text-xl">
            Need a Personal Stack Plan?
          </h3>
          <p className="text-sm text-stone-300 leading-relaxed">
            Tell our Israna store specialists your fitness goal (lean muscle, healthy weight gain, fat loss, or daily stamina) and budget — we will recommend the exact stack.
          </p>
          <div className="pt-1 flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={() => navigate('/contact')}
              className="h-11 px-5 rounded-full bg-[#F5B700] hover:bg-[#E0A700] text-[#0E0E10] font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              Contact Store Desk
            </button>
            <button
              type="button"
              onClick={() => navigate('/about')}
              className="h-11 px-5 rounded-full bg-white/10 hover:bg-white/15 text-white font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              Our Story · {BRAND_INFO.cityState.split(',')[0]}
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}
