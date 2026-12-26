import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flame,
  MapPin,
  ShieldCheck,
  Sparkles,
  Tag,
  TrendingUp,
  Truck,
} from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { SafeImage } from '../components/SafeImage';
import { useStore } from '../context/StoreContext';
import { BRAND_INFO, STUDIO_IMAGES } from '../data/catalog';
import { formatINR } from '../utils/format';

interface PromoSlide {
  id: string;
  eyebrow: string;
  headline: string;
  copy: string;
  primaryCta: string;
  primaryPath: string;
  secondaryCta: string;
  secondaryPath: string;
  image: string;
  badgeText: string;
}

const PROMO_SLIDES: PromoSlide[] = [
  {
    id: 'signature',
    eyebrow: 'AD NUTRITION HUB · Israna, Haryana',
    headline: 'Authentic Sports Nutrition Delivered Across India',
    copy: 'Lab-verified Whey Protein Isolate, 200-Mesh Creatine, Pure Himalayan Shilajit, and daily athletic essentials — factory sealed and dispatched directly from Haryana.',
    primaryCta: 'Shop All Supplements',
    primaryPath: '/products',
    secondaryCta: 'Explore Whey Protein',
    secondaryPath: '/category/whey-protein',
    image: STUDIO_IMAGES.hero,
    badgeText: 'Signature Series · Up to 43% off M.R.P.',
  },
  {
    id: 'shilajit',
    eyebrow: 'Pure Himalayan Ayurveda · Lab Certified',
    headline: 'Gold-Grade Shilajit & Daily Vitality Stacks',
    copy: 'High-altitude Himalayan Shilajit Resin standardized to >75% fulvic acid, KSM-66 Ashwagandha, and triple-strength Omega-3 softgels for stamina and recovery.',
    primaryCta: 'Shop Shilajit',
    primaryPath: '/category/shilajit',
    secondaryCta: 'Herbal Supplements',
    secondaryPath: '/category/herbal-supplements',
    image: STUDIO_IMAGES.shilajit,
    badgeText: 'NABL Heavy-Metal Tested · Amber Glass Jar',
  },
  {
    id: 'combos',
    eyebrow: 'Limited-Time Store Offer · Use Code FIRST200',
    headline: 'Flat ₹200 Off Orders Above ₹1,999 + Mega Combos',
    copy: 'Stack Whey Protein Isolate + Micronized Creatine + 750ml Steel Shaker at maximum savings. Apply AD10, ISRANA100, or FIRST200 inside your shopping cart.',
    primaryCta: 'Shop Featured Deals',
    primaryPath: '/products',
    secondaryCta: 'Browse Mass Gainers',
    secondaryPath: '/category/mass-gainer',
    image: STUDIO_IMAGES.whey,
    badgeText: 'Extra Savings · UPI, Cards, Net Banking & COD',
  },
];

export function HomePage() {
  const { products, categories, navigate, storeSettings, showToast } = useStore();
  const [slideIdx, setSlideIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % PROMO_SLIDES.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [paused]);

  const currentSlide = PROMO_SLIDES[slideIdx];

  const trendingProducts = useMemo(() => {
    const list = products.filter((p) => p.sectionTags.includes('trending'));
    return (list.length > 0 ? list : products).slice(0, 4);
  }, [products]);

  const bestSellers = useMemo(() => {
    const list = products.filter((p) => p.sectionTags.includes('bestseller'));
    return (list.length > 0 ? list : products).slice(0, 4);
  }, [products]);

  const featuredDeals = useMemo(() => {
    return [...products]
      .sort((a, b) => b.discountPercent - a.discountPercent)
      .slice(0, 4);
  }, [products]);

  const newArrivals = useMemo(() => {
    const list = products.filter((p) => p.sectionTags.includes('new'));
    return (list.length > 0 ? list : products).slice(0, 4);
  }, [products]);

  const recommended = useMemo(() => {
    const list = products.filter((p) => p.sectionTags.includes('recommended'));
    return (list.length > 0 ? list : products).slice(0, 4);
  }, [products]);

  const copyCoupon = (code: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(code).catch(() => {});
    }
    showToast(`Coupon "${code}" copied — paste at Cart or Checkout!`);
  };

  return (
    <main className="max-w-[1380px] mx-auto px-4 lg:px-6 pt-4 md:pt-7 space-y-10 md:space-y-14">
      {/* 1. Mobile Quick-Category Icon Strip (Amazon App-style) */}
      <section className="md:hidden -mx-4 px-4 flex items-start gap-3 overflow-x-auto no-scrollbar">
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => navigate(`/category/${cat.slug}`)}
            className="flex flex-col items-center gap-1.5 w-[68px] shrink-0 text-center"
          >
            <div className="w-14 h-14 rounded-2xl bg-white border border-stone-200 p-1.5 flex items-center justify-center shadow-2xs overflow-hidden">
              <SafeImage
                src={cat.image}
                alt={cat.name}
                className="w-full h-full object-contain mix-blend-multiply"
              />
            </div>
            <span className="text-[11px] font-medium text-[#0E0E10] leading-tight line-clamp-2">
              {cat.name}
            </span>
          </button>
        ))}
      </section>

      {/* 2. Promotional Hero Banner Carousel + Store Assurance Strip */}
      <section className="space-y-4">
        <div
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          className="relative bg-[#0E0E10] text-white rounded-3xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch border border-stone-800"
        >
          {/* Left Copy Column */}
          <div className="lg:col-span-6 p-6 sm:p-10 sm:pl-14 lg:p-12 lg:pl-14 flex flex-col justify-between min-h-[260px] lg:min-h-[370px]">
            <div>
              <p className="text-xs font-semibold tracking-wider text-[#F5B700] uppercase">
                {currentSlide.eyebrow}
              </p>
              <h1
                className="mt-3 font-display font-bold text-3xl sm:text-4xl lg:text-[44px] leading-[1.08] tracking-tight text-white max-w-xl"
                style={{ textWrap: 'balance' }}
              >
                {currentSlide.headline}
              </h1>
              <p className="mt-4 text-sm sm:text-base text-stone-300 leading-relaxed max-w-lg">
                {currentSlide.copy}
              </p>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => navigate(currentSlide.primaryPath)}
                className="h-11 sm:h-12 px-6 rounded-full bg-[#F5B700] hover:bg-[#E0A700] text-[#0E0E10] font-semibold text-sm inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>{currentSlide.primaryCta}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate(currentSlide.secondaryPath)}
                className="h-11 sm:h-12 px-6 rounded-full bg-white/10 hover:bg-white/15 text-white font-semibold text-sm transition-colors whitespace-nowrap cursor-pointer"
              >
                {currentSlide.secondaryCta}
              </button>
            </div>
          </div>

          {/* Right Studio Imagery Column */}
          <div className="lg:col-span-6 relative min-h-[220px] sm:min-h-[300px] lg:min-h-full bg-[#151518]">
            <SafeImage
              src={currentSlide.image}
              alt={currentSlide.headline}
              className="w-full h-full object-cover lg:absolute lg:inset-0 transition-opacity duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0E0E10]/80 via-[#0E0E10]/10 to-transparent lg:bg-gradient-to-r lg:from-[#0E0E10]/65 lg:via-transparent lg:to-transparent pointer-events-none" />
            <div className="absolute bottom-4 left-4 right-4 sm:bottom-6 sm:left-6 flex items-center justify-between gap-2 text-xs text-stone-200">
              <span className="font-medium truncate">{currentSlide.badgeText}</span>
              <span className="tabular-nums font-semibold text-[#F5B700] shrink-0">
                Free ship {formatINR(storeSettings.freeDeliveryThreshold)}+
              </span>
            </div>
          </div>

          {/* Carousel Controls */}
          <button
            type="button"
            aria-label="Previous banner"
            onClick={() =>
              setSlideIdx((prev) => (prev - 1 + PROMO_SLIDES.length) % PROMO_SLIDES.length)
            }
            className="hidden sm:flex absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/55 hover:bg-black/80 text-white items-center justify-center border border-white/15 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="Next banner"
            onClick={() => setSlideIdx((prev) => (prev + 1) % PROMO_SLIDES.length)}
            className="hidden sm:flex absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/55 hover:bg-black/80 text-white items-center justify-center border border-white/15 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 z-10">
            {PROMO_SLIDES.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                aria-label={`View banner ${idx + 1}`}
                onClick={() => setSlideIdx(idx)}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  idx === slideIdx ? 'w-6 bg-[#F5B700]' : 'w-1.5 bg-white/45'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Store Assurance Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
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
                className="bg-white border border-stone-200/90 rounded-2xl px-3 py-3 sm:px-4 sm:py-3.5 flex items-center gap-2.5 sm:gap-3"
              >
                <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-stone-100 text-[#0E0E10] flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4" strokeWidth={2} />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] sm:text-sm font-semibold text-[#0E0E10] leading-tight">
                    {item.title}
                  </p>
                  <p className="text-[10px] sm:text-xs text-stone-500 leading-tight mt-0.5">
                    {item.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. Active Store Coupon Strip */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {[
          { code: 'AD10', title: 'Save 10% Extra', sub: 'Up to ₹500 off on ₹999+' },
          { code: 'ISRANA100', title: 'Flat ₹100 Off', sub: 'On all orders above ₹999' },
          { code: 'FIRST200', title: 'Flat ₹200 Off', sub: 'On protein stacks ₹1,999+' },
        ].map((coupon) => (
          <button
            key={coupon.code}
            type="button"
            onClick={() => copyCoupon(coupon.code)}
            className="bg-white border border-dashed border-stone-300 hover:border-[#D4A017] rounded-2xl px-4 py-3 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[#F5B700]/15 text-[#9A6F00] flex items-center justify-center shrink-0">
                <Tag className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#0E0E10] leading-tight">{coupon.title}</p>
                <p className="text-xs text-stone-500 leading-tight mt-0.5">{coupon.sub}</p>
              </div>
            </div>
            <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-[#0E0E10] text-[#F5B700] shrink-0">
              {coupon.code}
            </span>
          </button>
        ))}
      </section>

      {/* 4. Trending Products */}
      <section className="space-y-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#9A6F00] inline-flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5" />
              Hot Right Now
            </p>
            <h2 className="mt-1 font-display font-bold text-2xl sm:text-3xl text-[#0E0E10] tracking-tight">
              Trending Products
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('/products')}
            className="text-sm font-semibold text-[#0E0E10] hover:text-[#9A6F00] inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>See all</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
          {trendingProducts.map((product) => (
            <ProductCard key={`trend-${product.id}`} product={product} variant="responsive" />
          ))}
        </div>
      </section>

      {/* 5. Dual Promotional Spotlight Banners */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() => navigate('/category/whey-protein')}
          className="group relative bg-[#0E0E10] text-white rounded-3xl overflow-hidden p-6 sm:p-8 flex items-center justify-between gap-4 text-left cursor-pointer border border-stone-800"
        >
          <div className="space-y-2 z-10 max-w-xs">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#F5B700]">
              Muscle Building Essentials
            </p>
            <h3 className="font-display font-bold text-2xl leading-tight">
              Whey Protein & Creatine Stacks
            </h3>
            <p className="text-xs text-stone-300">
              Starting at ₹699 · Fast 2–4 day delivery across India
            </p>
            <span className="inline-flex items-center gap-1 text-xs font-bold text-[#F5B700] pt-1 group-hover:translate-x-0.5 transition-transform">
              Shop Proteins <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </div>
          <SafeImage
            src={STUDIO_IMAGES.whey}
            alt="Whey Protein Isolate"
            className="w-28 h-28 sm:w-36 sm:h-36 object-contain rounded-2xl shrink-0 group-hover:scale-105 transition-transform duration-300"
          />
        </button>

        <button
          type="button"
          onClick={() => navigate('/category/shilajit')}
          className="group relative bg-gradient-to-br from-[#1C1917] to-[#0E0E10] text-white rounded-3xl overflow-hidden p-6 sm:p-8 flex items-center justify-between gap-4 text-left cursor-pointer border border-stone-800"
        >
          <div className="space-y-2 z-10 max-w-xs">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#F5B700]">
              Strength & Daily Vitality
            </p>
            <h3 className="font-display font-bold text-2xl leading-tight">
              Pure Himalayan Shilajit & Herbs
            </h3>
            <p className="text-xs text-stone-300">
              &gt;75% Fulvic Acid Resin · KSM-66 Ashwagandha · Lab Tested
            </p>
            <span className="inline-flex items-center gap-1 text-xs font-bold text-[#F5B700] pt-1 group-hover:translate-x-0.5 transition-transform">
              Explore Wellness <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </div>
          <SafeImage
            src={STUDIO_IMAGES.shilajit}
            alt="Pure Himalayan Shilajit"
            className="w-28 h-28 sm:w-36 sm:h-36 object-contain rounded-2xl shrink-0 group-hover:scale-105 transition-transform duration-300"
          />
        </button>
      </section>

      {/* 6. Best Sellers */}
      <section className="space-y-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700 inline-flex items-center gap-1">
              <Award className="w-3.5 h-3.5" />
              Customer Favourites
            </p>
            <h2 className="mt-1 font-display font-bold text-2xl sm:text-3xl text-[#0E0E10] tracking-tight">
              Best Sellers
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('/products')}
            className="text-sm font-semibold text-[#0E0E10] hover:text-[#9A6F00] inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Browse all</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
          {bestSellers.map((product) => (
            <ProductCard key={`best-${product.id}`} product={product} variant="responsive" />
          ))}
        </div>
      </section>

      {/* 7. Shop by Category (All 12 Departments) */}
      <section className="space-y-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#0E0E10] tracking-tight">
              Shop by Category
            </h2>
            <p className="mt-1 text-sm text-stone-600">
              All 12 departments covering performance, Ayurveda, and daily wellness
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

      {/* 8. Featured Deals */}
      <section className="space-y-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-rose-700 inline-flex items-center gap-1">
              <Flame className="w-3.5 h-3.5" />
              Highest MRP Discounts
            </p>
            <h2 className="mt-1 font-display font-bold text-2xl sm:text-3xl text-[#0E0E10] tracking-tight">
              Featured Deals
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('/products')}
            className="text-sm font-semibold text-[#0E0E10] hover:text-[#9A6F00] inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>All Deals</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
          {featuredDeals.map((product) => (
            <ProductCard key={`deal-${product.id}`} product={product} variant="responsive" />
          ))}
        </div>
      </section>

      {/* 9. New Arrivals */}
      <section className="space-y-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#9A6F00] inline-flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" />
              Freshly Stocked in Israna
            </p>
            <h2 className="mt-1 font-display font-bold text-2xl sm:text-3xl text-[#0E0E10] tracking-tight">
              New Arrivals
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('/products')}
            className="text-sm font-semibold text-[#0E0E10] hover:text-[#9A6F00] inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Explore new</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
          {newArrivals.map((product) => (
            <ProductCard key={`new-${product.id}`} product={product} variant="responsive" />
          ))}
        </div>
      </section>

      {/* 10. Recommended Products */}
      <section className="space-y-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#0E0E10] tracking-tight">
              Recommended For You
            </h2>
            <p className="mt-1 text-sm text-stone-600">
              Balanced daily stacks curated by our Israna nutrition specialists
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/products')}
            className="text-sm font-semibold text-[#0E0E10] hover:text-[#9A6F00] inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Full Catalog ({products.length})</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
          {recommended.map((product) => (
            <ProductCard key={`rec-${product.id}`} product={product} variant="responsive" />
          ))}
        </div>
      </section>

      {/* 11. Israna, Haryana Direct Authenticity Promise */}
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
