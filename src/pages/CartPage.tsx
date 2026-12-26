import React, { useState } from 'react';
import {
  ArrowRight,
  Heart,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Tag,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { useStore } from '../context/StoreContext';
import { STORE_COUPONS } from '../utils/coupons';
import { formatINR } from '../utils/format';

export function CartPage() {
  const {
    cart,
    cartCount,
    cartSubtotal,
    cartMrpTotal,
    cartSavings,
    appliedCoupon,
    couponDiscount,
    applyCoupon,
    removeCoupon,
    deliveryFee,
    orderTotal,
    storeSettings,
    updateCartQty,
    removeFromCart,
    toggleWishlist,
    wishlist,
    navigate,
  } = useStore();

  const [couponInput, setCouponInput] = useState('');
  const [couponMsg, setCouponMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  const handleApplyCoupon = async (code: string) => {
    setApplyingCoupon(true);
    const res = await applyCoupon(code);
    setCouponMsg({ ok: res.ok, text: res.message });
    if (res.ok) setCouponInput('');
    setApplyingCoupon(false);
  };

  const amountForFreeShipping = Math.max(
    0,
    storeSettings.freeDeliveryThreshold - cartSubtotal,
  );
  const progressPct = Math.min(
    100,
    storeSettings.freeDeliveryThreshold > 0
      ? Math.round((cartSubtotal / storeSettings.freeDeliveryThreshold) * 100)
      : 100,
  );

  if (cart.length === 0) {
    return (
      <main className="max-w-2xl mx-auto px-4 py-16 text-center space-y-5">
        <div className="w-16 h-16 rounded-2xl bg-stone-200/70 mx-auto flex items-center justify-center text-[#0E0E10]">
          <ShoppingBag className="w-8 h-8" strokeWidth={1.75} />
        </div>
        <h1 className="font-display font-bold text-3xl text-[#0E0E10]">
          Your Shopping Cart is Empty
        </h1>
        <p className="text-sm text-stone-600 max-w-md mx-auto">
          Explore authentic Whey Protein, Creatine, Himalayan Shilajit, and wellness stacks with fast India-wide delivery.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate('/products')}
            className="h-11 px-6 rounded-full bg-[#F5B700] hover:bg-[#E0A700] text-[#0E0E10] font-bold text-sm cursor-pointer"
          >
            Start Shopping
          </button>
          <button
            type="button"
            onClick={() => navigate('/categories')}
            className="h-11 px-6 rounded-full border border-stone-300 bg-white hover:bg-stone-50 text-[#0E0E10] font-semibold text-sm cursor-pointer"
          >
            Browse Categories
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-[1380px] mx-auto px-4 lg:px-6 pt-6 space-y-6">
      <div className="border-b border-stone-200 pb-4 flex items-baseline justify-between">
        <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#0E0E10]">
          Shopping Cart{' '}
          <span className="text-base font-medium text-stone-500 tabular-nums">
            ({cartCount} {cartCount === 1 ? 'item' : 'items'})
          </span>
        </h1>
        <button
          type="button"
          onClick={() => navigate('/products')}
          className="text-xs sm:text-sm font-semibold text-stone-600 hover:text-[#0E0E10] cursor-pointer"
        >
          Continue Shopping
        </button>
      </div>

      {/* Free Delivery Progress Bar */}
      <div className="bg-white border border-stone-200 rounded-2xl p-4 space-y-2">
        <div className="flex items-center justify-between text-xs sm:text-sm">
          <span className="font-medium text-[#0E0E10] inline-flex items-center gap-2">
            <Truck className="w-4 h-4 text-emerald-700" />
            {amountForFreeShipping === 0
              ? 'Your order qualifies for FREE Pan-India Delivery!'
              : `Add ${formatINR(amountForFreeShipping)} more to unlock FREE delivery`}
          </span>
          <span className="text-xs font-semibold text-stone-500 tabular-nums">
            {progressPct}%
          </span>
        </div>
        <div className="h-2 w-full bg-stone-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-emerald-600 rounded-full transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Cart Items Column */}
        <section className="lg:col-span-8 space-y-3.5">
          {cart.map((item) => {
            const lineTotal = item.price * item.quantity;
            const lineMrp = item.mrp * item.quantity;
            const saved = wishlist.includes(item.productId);
            return (
              <article
                key={item.productId}
                className="bg-white border border-stone-200/90 rounded-2xl p-4 flex gap-4 items-start"
              >
                <button
                  type="button"
                  onClick={() => navigate(`/product/${item.slug}`)}
                  className="w-24 h-24 sm:w-28 sm:h-28 rounded-xl bg-[#F3F3F1] p-2.5 flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <SafeImage
                    src={item.image}
                    alt={item.name}
                    className="w-full h-full object-contain mix-blend-multiply"
                  />
                </button>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                        {item.brand}
                      </p>
                      <button
                        type="button"
                        onClick={() => navigate(`/product/${item.slug}`)}
                        className="mt-0.5 text-left text-sm sm:text-base font-semibold text-[#0E0E10] hover:text-[#9A6F00] line-clamp-2 cursor-pointer"
                      >
                        {item.name}
                      </button>
                      <p className="mt-0.5 text-xs text-stone-500">{item.shortTag}</p>
                    </div>
                    <div className="text-right shrink-0 tabular-nums">
                      <p className="text-base sm:text-lg font-bold text-[#0E0E10]">
                        {formatINR(lineTotal)}
                      </p>
                      {lineMrp > lineTotal && (
                        <p className="text-xs text-stone-400 line-through">
                          {formatINR(lineMrp)}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="inline-flex items-center border border-stone-300 rounded-full p-0.5">
                      <button
                        type="button"
                        onClick={() =>
                          updateCartQty(item.productId, item.quantity - 1)
                        }
                        aria-label="Decrease quantity"
                        className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-stone-100 cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-8 text-center text-sm font-bold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateCartQty(item.productId, item.quantity + 1)
                        }
                        aria-label="Increase quantity"
                        className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-stone-100 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-4 text-xs font-semibold">
                      <button
                        type="button"
                        onClick={() => toggleWishlist(item.productId)}
                        className="text-stone-600 hover:text-[#0E0E10] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Heart
                          className={`w-3.5 h-3.5 ${
                            saved ? 'fill-rose-600 text-rose-600' : ''
                          }`}
                        />
                        {saved ? 'Saved' : 'Save for later'}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.productId)}
                        className="text-rose-600 hover:text-rose-700 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </section>

        {/* Order Summary Panel */}
        <aside className="lg:col-span-4 bg-white border border-stone-200 rounded-3xl p-6 space-y-5 lg:sticky lg:top-20">
          <h2 className="font-display font-bold text-xl text-[#0E0E10]">
            Order Summary
          </h2>

          {/* Promo Coupon Box */}
          <div className="bg-stone-50 border border-stone-200 rounded-2xl p-3.5 space-y-2.5">
            <p className="text-xs font-semibold text-[#0E0E10] inline-flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-[#9A6F00]" />
              Apply Coupon Code
            </p>
            {appliedCoupon ? (
              <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2 text-xs">
                <span className="font-mono font-bold text-emerald-800">
                  {appliedCoupon} (−{formatINR(couponDiscount)})
                </span>
                <button
                  type="button"
                  onClick={() => {
                    removeCoupon();
                    setCouponMsg(null);
                  }}
                  aria-label="Remove coupon"
                  className="text-emerald-700 hover:text-emerald-900 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="e.g., AD10"
                    aria-label="Coupon code"
                    className="flex-1 h-9 px-3 rounded-xl border border-stone-300 bg-white text-xs font-mono uppercase focus:outline-none focus:ring-2 focus:ring-[#F5B700]"
                  />
                  <button
                    type="button"
                    disabled={applyingCoupon || !couponInput.trim()}
                    onClick={() => handleApplyCoupon(couponInput)}
                    className="h-9 px-4 rounded-xl bg-[#0E0E10] hover:bg-stone-800 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                  >
                    {applyingCoupon ? '...' : 'Apply'}
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {STORE_COUPONS.map((c) => (
                    <button
                      key={c.code}
                      type="button"
                      onClick={() => handleApplyCoupon(c.code)}
                      className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded-md border border-dashed border-stone-300 bg-white hover:border-[#D4A017] text-stone-700 cursor-pointer"
                    >
                      {c.code}
                    </button>
                  ))}
                </div>
              </>
            )}
            {couponMsg && (
              <p
                className={`text-[11px] font-medium ${
                  couponMsg.ok ? 'text-emerald-700' : 'text-rose-600'
                }`}
              >
                {couponMsg.text}
              </p>
            )}
          </div>

          <div className="space-y-3 text-sm tabular-nums">
            <div className="flex justify-between text-stone-600">
              <span>Total M.R.P. ({cartCount} items)</span>
              <span>{formatINR(cartMrpTotal)}</span>
            </div>
            <div className="flex justify-between text-emerald-700 font-medium">
              <span>Product Discount</span>
              <span>− {formatINR(Math.max(0, cartMrpTotal - cartSubtotal))}</span>
            </div>
            <div className="flex justify-between text-stone-600">
              <span>Subtotal</span>
              <span className="font-semibold text-[#0E0E10]">
                {formatINR(cartSubtotal)}
              </span>
            </div>
            {couponDiscount > 0 && appliedCoupon && (
              <div className="flex justify-between text-emerald-700 font-semibold">
                <span>Coupon ({appliedCoupon})</span>
                <span>− {formatINR(couponDiscount)}</span>
              </div>
            )}
            <div className="flex justify-between text-stone-600">
              <span>Delivery Charges</span>
              <span className={deliveryFee === 0 ? 'text-emerald-700 font-semibold' : ''}>
                {deliveryFee === 0 ? 'FREE' : formatINR(deliveryFee)}
              </span>
            </div>

            <div className="border-t border-stone-200 pt-3 flex justify-between text-lg font-bold text-[#0E0E10]">
              <span>Order Total</span>
              <span>{formatINR(orderTotal)}</span>
            </div>
          </div>

          {cartSavings > 0 && (
            <p className="text-xs font-semibold text-emerald-700 bg-emerald-50/70 rounded-xl px-3.5 py-2.5">
              You save {formatINR(cartSavings)} on this order!
            </p>
          )}

          <button
            type="button"
            onClick={() => navigate('/checkout')}
            className="w-full h-12 rounded-full bg-[#F5B700] hover:bg-[#E0A700] text-[#0E0E10] font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <span>Proceed to Checkout</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <p className="text-xs text-stone-500 flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-700" />
            <span>100% Authentic · UPI, Cards, Net Banking & COD</span>
          </p>
        </aside>
      </div>
    </main>
  );
}
