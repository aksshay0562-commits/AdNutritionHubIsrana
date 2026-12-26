import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronRight,
  Heart,
  MessageCircle,
  Minus,
  Plus,
  Share2,
  ShieldCheck,
  Star,
  Truck,
} from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { SafeImage } from '../components/SafeImage';
import { StarRating } from '../components/StarRating';
import { useStore } from '../context/StoreContext';
import { STARTER_REVIEWS } from '../data/catalog';
import {
  fetchReviewsForProduct,
  submitProductReview,
} from '../services/firestoreService';
import { ProductReview } from '../types';
import {
  buildWhatsAppUrl,
  formatINR,
  formatOrderDate,
} from '../utils/format';
import { updateDocumentSeo } from '../utils/seo';

export function ProductDetailPage({ slug }: { slug?: string }) {
  const {
    products,
    navigate,
    addToCart,
    wishlist,
    toggleWishlist,
    user,
    signIn,
    isLiveFirestoreCatalog,
    showToast,
  } = useStore();

  const product = useMemo(
    () =>
      slug ? products.find((p) => p.slug === slug || p.id === slug) || null : null,
    [products, slug],
  );

  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [activeInfoTab, setActiveInfoTab] = useState<
    'overview' | 'ingredients' | 'nutrition' | 'usage'
  >('overview');

  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    setSelectedImageIdx(0);
    setQuantity(1);
    if (product) {
      updateDocumentSeo(product.name, product.description.slice(0, 155));
    }
  }, [product?.id]);

  useEffect(() => {
    if (!product) return;
    let active = true;
    fetchReviewsForProduct(product.id).then((live) => {
      if (!active) return;
      const seeded = STARTER_REVIEWS.filter((r) => r.productId === product.id);
      const merged = [...live];
      for (const s of seeded) {
        if (!merged.some((m) => m.id === s.id)) merged.push(s);
      }
      setReviews(merged);
    });
    return () => {
      active = false;
    };
  }, [product?.id]);

  if (!product) {
    return (
      <main className="max-w-[1380px] mx-auto px-4 lg:px-6 py-16 text-center space-y-4">
        <p className="font-display font-bold text-2xl text-[#0E0E10]">Product not found</p>
        <p className="text-sm text-stone-600">
          This supplement link may have changed or the item is no longer listed.
        </p>
        <button
          type="button"
          onClick={() => navigate('/products')}
          className="mt-2 h-11 px-6 rounded-full bg-[#0E0E10] text-white text-sm font-semibold cursor-pointer"
        >
          Back to All Products
        </button>
      </main>
    );
  }

  const isWishlisted = wishlist.includes(product.id);
  const savings = Math.max(0, product.mrp - product.price);
  const extraLiveReviews = reviews.filter((r) => !r.id.startsWith('rev_seed_')).length;
  const related = products
    .filter((p) => p.id !== product.id && p.category === product.category)
    .concat(products.filter((p) => p.id !== product.id && p.category !== product.category))
    .slice(0, 4);

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href).catch(() => {});
    }
    showToast('Product link copied!');
  };

  const handleBuyNow = () => {
    addToCart(product, quantity);
    navigate('/checkout');
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewTitle.trim() || !reviewComment.trim()) {
      showToast('Please enter a review headline and comment.');
      return;
    }

    let currentUser = user;
    if (!currentUser) {
      currentUser = await signIn();
      if (!currentUser) return;
    }

    setSubmittingReview(true);
    try {
      if (isLiveFirestoreCatalog) {
        const created = await submitProductReview({
          productId: product.id,
          userId: currentUser.uid,
          authorName: currentUser.displayName || 'Verified Shopper',
          rating: reviewRating,
          title: reviewTitle,
          comment: reviewComment,
        });
        setReviews((prev) => [created, ...prev]);
      } else {
        // Local optimistic review until admin syncs starter catalog to Firestore
        setReviews((prev) => [
          {
            id: `rev_local_${Date.now()}`,
            productId: product.id,
            userId: currentUser!.uid,
            authorName: currentUser!.displayName || 'Verified Shopper',
            rating: reviewRating,
            title: reviewTitle.trim(),
            comment: reviewComment.trim(),
            verifiedPurchase: true,
            createdAt: new Date().toISOString(),
          },
          ...prev,
        ]);
      }
      setReviewTitle('');
      setReviewComment('');
      setReviewRating(5);
      showToast('Thank you! Your review has been posted.');
    } catch (err) {
      console.error('Review submit error:', err);
      showToast('Could not submit review right now. Please try again.');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <main className="max-w-[1380px] mx-auto px-4 lg:px-6 pt-5 pb-20 md:pb-8 space-y-12">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-stone-500 overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="hover:text-[#0E0E10] whitespace-nowrap cursor-pointer"
        >
          Home
        </button>
        <ChevronRight className="w-3.5 h-3.5 shrink-0" />
        <button
          type="button"
          onClick={() => navigate('/products')}
          className="hover:text-[#0E0E10] whitespace-nowrap cursor-pointer"
        >
          {product.category}
        </button>
        <ChevronRight className="w-3.5 h-3.5 shrink-0" />
        <span className="text-[#0E0E10] font-medium truncate">{product.name}</span>
      </nav>

      {/* Main Contiguous Purchase Module (Sticky Gallery Left + Purchase Panel Right) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Multi-Image Studio Gallery */}
        <div className="lg:col-span-6 lg:sticky lg:top-20 space-y-3">
          <div className="bg-[#F3F3F1] border border-stone-200/80 rounded-3xl aspect-square flex items-center justify-center p-8 relative overflow-hidden">
            <SafeImage
              src={product.images[selectedImageIdx] || product.images[0]}
              alt={product.name}
              fallbackLabel={product.name}
              className="w-full h-full object-contain mix-blend-multiply"
            />
            <button
              type="button"
              onClick={handleShare}
              aria-label="Share product link"
              className="absolute top-4 left-4 w-11 h-11 rounded-full bg-white border border-stone-200 flex items-center justify-center hover:bg-stone-50 transition-colors cursor-pointer"
            >
              <Share2 className="w-4 h-4 text-stone-700" />
            </button>
            <button
              type="button"
              onClick={() => toggleWishlist(product.id)}
              aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
              className="absolute top-4 right-4 w-11 h-11 rounded-full bg-white border border-stone-200 flex items-center justify-center hover:bg-stone-50 transition-colors cursor-pointer"
            >
              <Heart
                className={`w-5 h-5 ${
                  isWishlisted ? 'fill-rose-600 text-rose-600' : 'text-stone-700'
                }`}
              />
            </button>
          </div>

          {product.images.length > 1 && (
            <div className="flex items-center gap-3 overflow-x-auto no-scrollbar">
              {product.images.map((img, idx) => (
                <button
                  key={`${img}-${idx}`}
                  type="button"
                  onClick={() => setSelectedImageIdx(idx)}
                  className={`w-20 h-20 rounded-xl bg-[#F3F3F1] p-2 border-2 transition-colors shrink-0 cursor-pointer ${
                    selectedImageIdx === idx
                      ? 'border-[#0E0E10]'
                      : 'border-transparent hover:border-stone-300'
                  }`}
                >
                  <SafeImage
                    src={img}
                    alt={`${product.name} thumbnail ${idx + 1}`}
                    className="w-full h-full object-contain mix-blend-multiply"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Contiguous Purchase Module */}
        <div className="lg:col-span-6 bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 space-y-6">
          <div>
            <div className="flex items-center justify-between gap-2 text-xs text-stone-500">
              <span className="font-semibold uppercase tracking-wider text-[#9A6F00]">
                {product.brand}
              </span>
              <span>{product.category} · {product.shortTag}</span>
            </div>

            <h1
              className="mt-2 font-display font-bold text-2xl sm:text-3xl text-[#0E0E10] leading-tight tracking-tight"
              style={{ textWrap: 'balance' }}
            >
              {product.name}
            </h1>

            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
              <StarRating
                rating={product.rating}
                reviewCount={product.reviewCount + extraLiveReviews}
                size="md"
              />
              <span className="text-xs text-stone-500">· {product.boughtLabel}</span>
            </div>
          </div>

          {/* Pricing Block */}
          <div className="border-y border-stone-200 py-5 space-y-1.5">
            <div className="flex items-baseline gap-3 flex-wrap">
              <span className="font-display font-bold text-3xl sm:text-4xl text-[#0E0E10] tabular-nums">
                {formatINR(product.price)}
              </span>
              {product.mrp > product.price && (
                <>
                  <span className="text-base text-stone-400 line-through tabular-nums">
                    M.R.P.: {formatINR(product.mrp)}
                  </span>
                  <span className="text-sm font-bold text-emerald-700 tabular-nums">
                    Save {product.discountPercent}% ({formatINR(savings)})
                  </span>
                </>
              )}
            </div>
            <p className="text-xs text-stone-500">
              Inclusive of all taxes · {product.unitPriceLabel}
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-4 text-xs font-medium">
              <span
                className={
                  product.stock > 0 ? 'text-emerald-700' : 'text-rose-600'
                }
              >
                {product.stock > 0
                  ? `In Stock (${product.stock} tubs ready)`
                  : 'Currently Out of Stock'}
              </span>
              <span className="text-stone-600 inline-flex items-center gap-1">
                <Truck className="w-3.5 h-3.5 text-[#0E0E10]" />
                {product.deliveryLabel}
              </span>
            </div>
          </div>

          {/* Quantity + Primary Purchase Actions */}
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <span className="text-sm font-semibold text-[#0E0E10]">Quantity</span>
              <div className="inline-flex items-center border border-stone-300 rounded-full p-1">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-stone-100 cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-10 text-center text-sm font-bold tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setQuantity((q) => Math.min(Math.min(10, product.stock || 1), q + 1))
                  }
                  aria-label="Increase quantity"
                  className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-stone-100 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                disabled={product.stock <= 0}
                onClick={() => addToCart(product, quantity)}
                className="h-12 rounded-full bg-[#F5B700] hover:bg-[#E0A700] disabled:bg-stone-200 disabled:text-stone-400 text-[#0E0E10] font-bold text-sm transition-colors cursor-pointer"
              >
                Add to Cart
              </button>
              <button
                type="button"
                disabled={product.stock <= 0}
                onClick={handleBuyNow}
                className="h-12 rounded-full bg-[#0E0E10] hover:bg-stone-800 disabled:bg-stone-200 disabled:text-stone-400 text-white font-bold text-sm transition-colors cursor-pointer"
              >
                Buy Now · {formatINR(product.price * quantity)}
              </button>
            </div>

            <a
              href={buildWhatsAppUrl(
                `Hello AD NUTRITION HUB! I want to enquire about "${product.name}" (${formatINR(product.price)}).`,
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full h-11 rounded-full border border-stone-300 hover:bg-stone-50 text-[#0E0E10] font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
            >
              <MessageCircle className="w-4 h-4 text-[#25D366]" />
              Enquire on WhatsApp (Israna Store Desk)
            </a>
          </div>

          {/* Trust Micro-Details */}
          <div className="pt-2 border-t border-stone-100 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-stone-600">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>100% Authentic Sealed Product</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>UPI, Cards, Net Banking & COD</span>
            </div>
          </div>
        </div>
      </section>

      {/* Detailed Product Specs (Description, Benefits, Ingredients, Nutrition Table, Usage) */}
      <section className="bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 space-y-6">
        <div
          role="tablist"
          className="flex items-center gap-1 p-1 bg-stone-100 rounded-xl overflow-x-auto no-scrollbar w-full sm:w-fit"
        >
          {[
            { id: 'overview', label: 'Description & Benefits' },
            { id: 'ingredients', label: 'Ingredients' },
            { id: 'nutrition', label: 'Nutritional Info' },
            { id: 'usage', label: 'Usage Instructions' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeInfoTab === tab.id}
              onClick={() =>
                setActiveInfoTab(tab.id as typeof activeInfoTab)
              }
              className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeInfoTab === tab.id
                  ? 'bg-white text-[#0E0E10] shadow-xs'
                  : 'text-stone-600 hover:text-[#0E0E10]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeInfoTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-6 space-y-3">
              <h2 className="font-display font-bold text-xl text-[#0E0E10]">
                Product Overview
              </h2>
              <p className="text-sm sm:text-base text-stone-600 leading-relaxed">
                {product.description}
              </p>
            </div>
            <div className="lg:col-span-6 space-y-3">
              <h3 className="font-display font-bold text-xl text-[#0E0E10]">
                Key Benefits
              </h3>
              <ul className="space-y-2.5 text-sm text-stone-700">
                {product.benefits.map((b, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {activeInfoTab === 'ingredients' && (
          <div className="max-w-3xl space-y-3">
            <h2 className="font-display font-bold text-xl text-[#0E0E10]">
              Full Ingredient Breakdown
            </h2>
            <p className="text-sm sm:text-base text-stone-700 leading-relaxed">
              {product.ingredients}
            </p>
          </div>
        )}

        {activeInfoTab === 'nutrition' && (
          <div className="max-w-2xl">
            <h2 className="font-display font-bold text-xl text-[#0E0E10] mb-4">
              Nutritional Information
            </h2>
            <div className="border border-stone-200 rounded-2xl overflow-hidden">
              <table className="w-full text-sm text-left tabular-nums">
                <thead className="bg-stone-50 text-xs uppercase text-stone-500 border-b border-stone-200">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Nutrient</th>
                    <th className="px-4 py-3 font-semibold">Per Serving</th>
                    <th className="px-4 py-3 font-semibold text-right">% RDA / DV</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {product.nutritionFacts.map((row, idx) => {
                    const [nutrient, amount, dv] = row.split('|');
                    return (
                      <tr key={idx} className="hover:bg-stone-50/70">
                        <td className="px-4 py-3 font-medium text-[#0E0E10]">
                          {nutrient}
                        </td>
                        <td className="px-4 py-3 text-stone-700">{amount || '—'}</td>
                        <td className="px-4 py-3 text-right text-stone-500">
                          {dv || '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeInfoTab === 'usage' && (
          <div className="max-w-3xl space-y-3">
            <h2 className="font-display font-bold text-xl text-[#0E0E10]">
              Recommended Usage & Storage
            </h2>
            <p className="text-sm sm:text-base text-stone-700 leading-relaxed">
              {product.usageInstructions}
            </p>
            <p className="text-xs text-stone-500 pt-2">
              Store in a cool, dry place away from direct sunlight. Keep container tightly closed after each use. Not intended to diagnose, treat, cure, or prevent any disease.
            </p>
          </div>
        )}
      </section>

      {/* Customer Reviews & Write Review */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 bg-white border border-stone-200 rounded-3xl p-6 space-y-5">
          <div>
            <h2 className="font-display font-bold text-xl text-[#0E0E10]">
              Write a Customer Review
            </h2>
            <p className="text-xs text-stone-500 mt-1">
              Share your experience with taste, mixability, and results
            </p>
          </div>

          <form onSubmit={handleSubmitReview} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                Overall Rating
              </label>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setReviewRating(star)}
                    aria-label={`Rate ${star} stars`}
                    className="p-1 cursor-pointer"
                  >
                    <Star
                      className={`w-6 h-6 ${
                        star <= reviewRating
                          ? 'fill-[#E08E00] text-[#E08E00]'
                          : 'text-stone-300'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">
                Review Headline
              </label>
              <input
                type="text"
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
                maxLength={120}
                placeholder="e.g., Authentic tub and smooth mixability"
                className="w-full h-10 px-3.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#F5B700]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">
                Your Review
              </label>
              <textarea
                rows={3}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                maxLength={1000}
                placeholder="How was the quality, delivery speed, and flavour?"
                className="w-full p-3.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#F5B700]"
              />
            </div>

            <button
              type="submit"
              disabled={submittingReview}
              className="w-full h-11 rounded-full bg-[#0E0E10] hover:bg-stone-800 text-white font-semibold text-sm transition-colors cursor-pointer"
            >
              {submittingReview
                ? 'Posting Review...'
                : user
                  ? 'Submit Verified Review'
                  : 'Sign In with Google & Post Review'}
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-xl text-[#0E0E10]">
              Customer Reviews ({reviews.length})
            </h2>
            <StarRating rating={product.rating} size="md" />
          </div>

          {reviews.length === 0 ? (
            <div className="bg-white border border-stone-200 rounded-2xl p-6 text-sm text-stone-500">
              Be the first customer to review this product.
            </div>
          ) : (
            <div className="space-y-3.5">
              {reviews.map((rev) => (
                <article
                  key={rev.id}
                  className="bg-white border border-stone-200/90 rounded-2xl p-5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#0E0E10]">
                      {rev.authorName}
                    </span>
                    <span className="text-xs text-stone-400">
                      {formatOrderDate(rev.createdAt)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <StarRating rating={rev.rating} />
                    {rev.verifiedPurchase && (
                      <span className="text-xs font-medium text-emerald-700">
                        · Verified Purchase
                      </span>
                    )}
                  </div>
                  <h3 className="text-sm font-bold text-[#0E0E10]">{rev.title}</h3>
                  <p className="text-sm text-stone-600 leading-relaxed">
                    {rev.comment}
                  </p>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Recommended Related Products */}
      <section className="space-y-5">
        <h2 className="font-display font-bold text-2xl text-[#0E0E10]">
          Customers Also Bought
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
          {related.map((item) => (
            <ProductCard key={item.id} product={item} variant="responsive" />
          ))}
        </div>
      </section>
    </main>
  );
}
