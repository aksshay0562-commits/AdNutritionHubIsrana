import React from 'react';
import { Check, Heart, Minus, Plus } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { Product } from '../types';
import { formatINR } from '../utils/format';
import { SafeImage } from './SafeImage';
import { StarRating } from './StarRating';

interface ProductCardProps {
  product: Product;
  variant?: 'responsive' | 'list' | 'grid';
}

export function ProductCard({ product, variant = 'responsive' }: ProductCardProps) {
  const {
    navigate,
    addToCart,
    updateCartQty,
    cart,
    wishlist,
    toggleWishlist,
  } = useStore();

  const cartItem = cart.find((i) => i.productId === product.id);
  const isWishlisted = wishlist.includes(product.id);
  const outOfStock = product.stock <= 0;

  const openDetail = () => navigate(`/product/${product.slug}`);

  const handleAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    addToCart(product, 1);
  };

  const handleWishlist = (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleWishlist(product.id);
  };

  const renderCartAction = (fullWidth = true) => {
    if (outOfStock) {
      return (
        <button
          type="button"
          disabled
          className={`${fullWidth ? 'w-full' : ''} h-10 px-4 rounded-full bg-stone-100 text-stone-400 text-sm font-semibold cursor-not-allowed whitespace-nowrap`}
        >
          Out of stock
        </button>
      );
    }

    if (cartItem) {
      return (
        <div
          onClick={(e) => e.stopPropagation()}
          className={`${fullWidth ? 'w-full' : ''} h-10 rounded-full bg-[#0E0E10] text-white flex items-center justify-between px-1.5`}
        >
          <button
            type="button"
            aria-label="Decrease quantity"
            onClick={() => updateCartQty(product.id, cartItem.quantity - 1)}
            className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/15 transition-colors"
          >
            <Minus className="w-4 h-4" />
          </button>
          <span className="text-sm font-semibold tabular-nums inline-flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5 text-[#F5B700]" />
            {cartItem.quantity} in cart
          </span>
          <button
            type="button"
            aria-label="Increase quantity"
            onClick={() => updateCartQty(product.id, cartItem.quantity + 1)}
            className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/15 transition-colors"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      );
    }

    return (
      <button
        type="button"
        onClick={handleAdd}
        className={`${fullWidth ? 'w-full' : ''} h-10 px-5 rounded-full bg-[#F5B700] hover:bg-[#E0A700] active:scale-[0.99] text-[#0E0E10] text-sm font-semibold transition-all duration-150 whitespace-nowrap cursor-pointer`}
      >
        Add to cart
      </button>
    );
  };

  // Amazon-inspired horizontal split mobile card
  const horizontalCard = (
    <article
      onClick={openDetail}
      className="group bg-white border border-stone-200/90 rounded-2xl overflow-hidden flex items-stretch hover:border-stone-300 transition-colors cursor-pointer"
    >
      {/* Left studio image column */}
      <div className="relative w-[38%] min-w-[132px] max-w-[200px] bg-[#F3F3F1] flex items-center justify-center p-3 shrink-0">
        <SafeImage
          src={product.images[0]}
          alt={product.name}
          fallbackLabel={product.name}
          className="w-full aspect-square object-contain mix-blend-multiply group-hover:scale-[1.03] transition-transform duration-200"
        />
        <button
          type="button"
          onClick={handleWishlist}
          aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          className="absolute bottom-2.5 right-2.5 w-9 h-9 rounded-full bg-white/95 border border-stone-200 flex items-center justify-center shadow-xs hover:bg-stone-50 transition-colors"
        >
          <Heart
            className={`w-4 h-4 ${
              isWishlisted ? 'fill-rose-600 text-rose-600' : 'text-stone-700'
            }`}
            strokeWidth={1.8}
          />
        </button>
      </div>

      {/* Right product info column */}
      <div className="flex-1 p-3.5 sm:p-4 flex flex-col justify-between min-w-0">
        <div>
          <p className="text-[11px] font-semibold tracking-wider text-stone-500 uppercase truncate">
            {product.brand}
          </p>
          <h3 className="mt-0.5 text-[15px] font-semibold text-[#0E0E10] leading-snug line-clamp-2 group-hover:text-[#9A6F00] transition-colors">
            {product.name}
          </h3>
          <p className="mt-1 text-xs text-stone-500 truncate">
            {product.category} <span aria-hidden="true">·</span> {product.shortTag}
          </p>

          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <StarRating rating={product.rating} reviewCount={product.reviewCount} />
          </div>
          <p className="mt-0.5 text-[11px] text-stone-500">{product.boughtLabel}</p>

          {/* INR Pricing Block */}
          <div className="mt-2 flex flex-wrap items-baseline gap-x-2">
            <span className="text-xl font-bold text-[#0E0E10] tabular-nums tracking-tight">
              {formatINR(product.price)}
            </span>
            {product.unitPriceLabel && (
              <span className="text-xs text-stone-500 tabular-nums">
                ({product.unitPriceLabel})
              </span>
            )}
          </div>
          {product.mrp > product.price && (
            <div className="mt-0.5 flex items-center gap-1.5 text-xs tabular-nums">
              <span className="text-stone-500">
                M.R.P.: <span className="line-through">{formatINR(product.mrp)}</span>
              </span>
              <span className="font-semibold text-emerald-700">
                ({product.discountPercent}% off)
              </span>
            </div>
          )}

          <p className="mt-1.5 text-xs text-stone-700 font-medium">
            {product.deliveryLabel}
          </p>
        </div>

        <div className="mt-3 pt-1">{renderCartAction(true)}</div>
      </div>
    </article>
  );

  // Desktop vertical retail grid card
  const verticalCard = (
    <article
      onClick={openDetail}
      className="group bg-white border border-stone-200/90 rounded-2xl overflow-hidden flex flex-col justify-between hover:border-stone-300 hover:-translate-y-0.5 transition-all duration-200 cursor-pointer h-full"
    >
      <div>
        <div className="relative bg-[#F3F3F1] aspect-[4/3] flex items-center justify-center p-5 overflow-hidden">
          <SafeImage
            src={product.images[0]}
            alt={product.name}
            fallbackLabel={product.name}
            className="w-full h-full object-contain mix-blend-multiply group-hover:scale-[1.04] transition-transform duration-300"
          />
          <button
            type="button"
            onClick={handleWishlist}
            aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            className="absolute top-3 right-3 w-10 h-10 rounded-full bg-white/95 border border-stone-200/80 flex items-center justify-center hover:bg-stone-50 transition-colors"
          >
            <Heart
              className={`w-4 h-4 ${
                isWishlisted ? 'fill-rose-600 text-rose-600' : 'text-stone-700'
              }`}
              strokeWidth={1.8}
            />
          </button>
          {product.discountPercent >= 30 && (
            <span className="absolute bottom-3 left-3 text-[11px] font-semibold text-[#0E0E10] bg-white/95 px-2 py-0.5 rounded border border-stone-200 tabular-nums">
              Save {product.discountPercent}%
            </span>
          )}
        </div>

        <div className="p-4">
          <div className="flex items-center justify-between gap-2 text-xs text-stone-500">
            <span className="font-semibold tracking-wider uppercase text-[11px] truncate">
              {product.brand}
            </span>
            <span className="truncate">{product.shortTag}</span>
          </div>

          <h3 className="mt-1.5 text-[15px] font-semibold text-[#0E0E10] leading-snug line-clamp-2 min-h-[42px] group-hover:text-[#9A6F00] transition-colors">
            {product.name}
          </h3>

          <div className="mt-2">
            <StarRating rating={product.rating} reviewCount={product.reviewCount} />
          </div>
          <p className="mt-1 text-xs text-stone-500">{product.boughtLabel}</p>

          <div className="mt-3 flex items-baseline gap-2 flex-wrap">
            <span className="text-xl font-bold text-[#0E0E10] tabular-nums tracking-tight">
              {formatINR(product.price)}
            </span>
            {product.mrp > product.price && (
              <>
                <span className="text-xs text-stone-400 line-through tabular-nums">
                  {formatINR(product.mrp)}
                </span>
                <span className="text-xs font-semibold text-emerald-700 tabular-nums">
                  {product.discountPercent}% off
                </span>
              </>
            )}
          </div>
          <p className="mt-1 text-xs text-stone-600">{product.deliveryLabel}</p>
        </div>
      </div>

      <div className="px-4 pb-4 pt-1">{renderCartAction(true)}</div>
    </article>
  );

  if (variant === 'list') return horizontalCard;
  if (variant === 'grid') return verticalCard;

  return (
    <>
      <div className="sm:hidden">{horizontalCard}</div>
      <div className="hidden sm:block h-full">{verticalCard}</div>
    </>
  );
}
