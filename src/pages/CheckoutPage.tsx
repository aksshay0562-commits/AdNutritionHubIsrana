import React, { useEffect, useState } from 'react';
import {
  Banknote,
  Building2,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  Lock,
  MessageCircle,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { useStore } from '../context/StoreContext';
import { INDIAN_STATES } from '../data/catalog';
import {
  createCustomerOrder,
  updateUserProfileFields,
} from '../services/firestoreService';
import {
  buildUpiDeepLink,
  fetchPaymentGatewayConfig,
  launchRazorpayCheckout,
  PaymentGatewayConfig,
} from '../services/paymentService';
import { Order, PaymentMethod } from '../types';
import {
  buildWhatsAppUrl,
  formatINR,
  generateOrderNumber,
} from '../utils/format';

export function CheckoutPage() {
  const {
    cart,
    cartSubtotal,
    cartSavings,
    appliedCoupon,
    couponDiscount,
    deliveryFee,
    orderTotal,
    storeSettings,
    user,
    profile,
    signIn,
    clearCart,
    navigate,
    showToast,
    refreshProfile,
  } = useStore();

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('Haryana');
  const [pincode, setPincode] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [upiRef, setUpiRef] = useState('');
  const [selectedBank, setSelectedBank] = useState('State Bank of India (SBI)');
  const [cardLabel, setCardLabel] = useState('');
  const [gatewayConfig, setGatewayConfig] = useState<PaymentGatewayConfig | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);
  const [confirmedPaymentRef, setConfirmedPaymentRef] = useState('');

  useEffect(() => {
    fetchPaymentGatewayConfig().then(setGatewayConfig);
  }, []);

  useEffect(() => {
    if (profile) {
      setCustomerName((prev) => prev || profile.name || '');
      setCustomerEmail((prev) => prev || profile.email || '');
      setCustomerPhone((prev) => prev || profile.phone || '');
      setShippingAddress((prev) => prev || profile.address || '');
      setCity((prev) => prev || profile.city || '');
      if (profile.state) setStateName(profile.state);
      setPincode((prev) => prev || profile.pincode || '');
    } else if (user) {
      setCustomerName((prev) => prev || user.displayName || '');
      setCustomerEmail((prev) => prev || user.email || '');
    }
  }, [profile, user]);

  const previewOrderRef = `ADH${new Date().getFullYear()}`;
  const upiDeepLink = buildUpiDeepLink({
    upiId: storeSettings.upiId,
    amount: orderTotal,
    orderRef: previewOrderRef,
  });

  if (confirmedOrder) {
    const waRefNote = confirmedPaymentRef ? ` Payment Ref: ${confirmedPaymentRef}.` : '';
    return (
      <main className="max-w-2xl mx-auto px-4 py-12">
        <div className="bg-white border border-stone-200 rounded-3xl p-6 sm:p-10 space-y-6">
          <div className="flex items-center gap-3 text-emerald-700">
            <CheckCircle2 className="w-9 h-9 shrink-0" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider">
                Order Confirmed
              </p>
              <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#0E0E10]">
                Order #{confirmedOrder.orderNumber} Placed
              </h1>
            </div>
          </div>

          <p className="text-sm text-stone-600 leading-relaxed">
            Thank you for shopping with <strong>AD NUTRITION HUB</strong>. Our Israna, Haryana dispatch desk has received your order and is preparing your sealed supplements for shipment.
          </p>

          <div className="bg-stone-50 border border-stone-200 rounded-2xl p-4 space-y-2 text-sm tabular-nums">
            <div className="flex justify-between">
              <span className="text-stone-500">Order Reference</span>
              <span className="font-mono font-semibold text-[#0E0E10]">
                {confirmedOrder.orderNumber}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-stone-500">Payment Method</span>
              <span className="font-semibold text-[#0E0E10]">
                {confirmedOrder.paymentMethod} ({confirmedOrder.paymentStatus})
              </span>
            </div>
            {confirmedPaymentRef && (
              <div className="flex justify-between">
                <span className="text-stone-500">Payment Reference</span>
                <span className="font-mono text-xs font-semibold text-[#0E0E10]">
                  {confirmedPaymentRef}
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-stone-500">Deliver To</span>
              <span className="font-medium text-right text-[#0E0E10] max-w-[65%]">
                {confirmedOrder.customerName}, {confirmedOrder.shippingAddress},{' '}
                {confirmedOrder.city}, {confirmedOrder.state} — {confirmedOrder.pincode}
              </span>
            </div>
            <div className="border-t border-stone-200 pt-2 flex justify-between font-bold text-base text-[#0E0E10]">
              <span>Total Amount</span>
              <span>{formatINR(confirmedOrder.totalAmount)}</span>
            </div>
          </div>

          {confirmedOrder.paymentMethod !== 'COD' && confirmedOrder.paymentStatus === 'Pending' && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-xs text-amber-900 space-y-2">
              <p className="font-semibold">
                Payment Verification Pending
              </p>
              <p>
                Your order is reserved! Complete payment to <strong>{storeSettings.upiId}</strong> (or tap Confirm on WhatsApp below to share your payment screenshot / UTR) so our Israna team can mark it paid and dispatch immediately.
              </p>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate('/orders')}
              className="flex-1 h-12 rounded-full bg-[#0E0E10] hover:bg-stone-800 text-white font-bold text-sm cursor-pointer"
            >
              Track My Order
            </button>
            <a
              href={buildWhatsAppUrl(
                `Hello AD NUTRITION HUB! I just placed Order #${confirmedOrder.orderNumber} for ${formatINR(confirmedOrder.totalAmount)} (${confirmedOrder.paymentMethod} - ${confirmedOrder.paymentStatus}).${waRefNote} Name: ${confirmedOrder.customerName}, City: ${confirmedOrder.city}.`,
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 h-12 rounded-full bg-[#25D366] hover:bg-[#1EBE5D] text-white font-bold text-sm inline-flex items-center justify-center gap-2"
            >
              <MessageCircle className="w-4 h-4" />
              Confirm on WhatsApp
            </a>
          </div>
        </div>
      </main>
    );
  }

  if (cart.length === 0) {
    return (
      <main className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display font-bold text-2xl text-[#0E0E10]">
          Your cart is empty
        </h1>
        <p className="text-sm text-stone-600">
          Add supplements to your cart before proceeding to checkout.
        </p>
        <button
          type="button"
          onClick={() => navigate('/products')}
          className="h-11 px-6 rounded-full bg-[#F5B700] text-[#0E0E10] font-bold text-sm cursor-pointer"
        >
          Browse Products
        </button>
      </main>
    );
  }

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (customerName.trim().length < 2) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    const cleanPhone = customerPhone.replace(/\D/g, '');
    if (cleanPhone.length < 10) {
      setErrorMsg('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (shippingAddress.trim().length < 5 || city.trim().length < 2) {
      setErrorMsg('Please enter your complete delivery address and city.');
      return;
    }
    if (!/^\d{6}$/.test(pincode.trim())) {
      setErrorMsg('Please enter a valid 6-digit Indian pincode.');
      return;
    }

    let currentUser = user;
    if (!currentUser) {
      currentUser = await signIn();
      if (!currentUser) {
        setErrorMsg('Please sign in with Google to save your order and track delivery.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const orderNumber = generateOrderNumber();
      let paymentStatus: 'Pending' | 'Paid' = 'Pending';
      let paymentRef = '';

      // Live Razorpay flow for prepaid methods when server keys are configured
      if (paymentMethod !== 'COD' && gatewayConfig?.razorpayConfigured) {
        const rzpResult = await launchRazorpayCheckout({
          amountInr: orderTotal,
          receipt: orderNumber,
          customerName: customerName.trim(),
          customerEmail: (customerEmail || currentUser.email || '').trim(),
          customerPhone: customerPhone.trim(),
          description: `Order #${orderNumber} · AD NUTRITION HUB`,
        });

        if (!rzpResult.verified) {
          setErrorMsg(
            rzpResult.cancelled
              ? 'Payment window closed. Your cart is saved — try again or choose COD / direct UPI.'
              : rzpResult.error || 'Payment could not be verified.',
          );
          setSubmitting(false);
          return;
        }
        paymentStatus = 'Paid';
        paymentRef = rzpResult.paymentId || rzpResult.orderId || '';
      } else {
        // Safe manual mode: never mark unpaid orders as Paid on client
        paymentStatus = 'Pending';
        if (paymentMethod === 'UPI' && upiRef.trim()) {
          paymentRef = `UPI:${upiRef.trim()}`;
        } else if (paymentMethod === 'NetBanking') {
          paymentRef = `Bank:${selectedBank}`;
        } else if (paymentMethod === 'Card' && cardLabel.trim()) {
          paymentRef = `Cardholder:${cardLabel.trim()}`;
        }
      }

      const created = await createCustomerOrder({
        orderNumber,
        userId: currentUser.uid,
        customerName: customerName.trim(),
        customerEmail: (customerEmail || currentUser.email || '').trim(),
        customerPhone: customerPhone.trim(),
        shippingAddress: shippingAddress.trim(),
        city: city.trim(),
        state: stateName,
        pincode: pincode.trim(),
        items: cart.map((c) => ({
          productId: c.productId,
          name: c.name,
          brand: c.brand,
          image: c.image,
          price: c.price,
          mrp: c.mrp,
          quantity: c.quantity,
        })),
        subtotal: cartSubtotal,
        discountAmount: cartSavings,
        deliveryFee,
        totalAmount: orderTotal,
        paymentMethod,
        paymentStatus,
        status: 'Placed',
        trackingNumber: '',
      });

      // Save customer shipping address to profile for next checkout
      try {
        await updateUserProfileFields(currentUser.uid, {
          name: customerName.trim(),
          phone: customerPhone.trim(),
          address: shippingAddress.trim(),
          city: city.trim(),
          state: stateName,
          pincode: pincode.trim(),
        });
        await refreshProfile();
      } catch {
        // non-blocking
      }

      clearCart();
      setConfirmedPaymentRef(paymentRef);
      setConfirmedOrder(created);
      showToast(`Order #${orderNumber} placed successfully!`);
    } catch (err) {
      console.error('Order creation failed:', err);
      setErrorMsg('Could not place your order right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const paymentOptions: {
    id: PaymentMethod;
    title: string;
    subtitle: string;
    icon: React.ComponentType<{ className?: string }>;
    enabled: boolean;
  }[] = [
    {
      id: 'UPI',
      title: 'UPI (PhonePe, GPay, Paytm, BHIM)',
      subtitle: gatewayConfig?.razorpayConfigured
        ? 'Instant verified payment via Razorpay'
        : `Pay directly to ${storeSettings.upiId}`,
      icon: Smartphone,
      enabled: true,
    },
    {
      id: 'Card',
      title: 'Credit / Debit Card',
      subtitle: gatewayConfig?.razorpayConfigured
        ? 'Visa, Mastercard, RuPay via Razorpay'
        : 'Saved as pending until gateway verification',
      icon: CreditCard,
      enabled: true,
    },
    {
      id: 'NetBanking',
      title: 'Net Banking',
      subtitle: 'All major Indian banks supported',
      icon: Building2,
      enabled: true,
    },
    {
      id: 'COD',
      title: 'Cash on Delivery (COD)',
      subtitle: storeSettings.codEnabled
        ? 'Pay in cash or UPI at doorstep delivery'
        : 'Currently disabled by store administrator',
      icon: Banknote,
      enabled: storeSettings.codEnabled,
    },
  ];

  return (
    <main className="max-w-[1380px] mx-auto px-4 lg:px-6 pt-6 space-y-6">
      <div className="border-b border-stone-200 pb-4 flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#0E0E10]">
            Secure Checkout
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 mt-0.5">
            Fast dispatch from AD NUTRITION HUB · Israna, Haryana
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 shrink-0">
          <Lock className="w-4 h-4" />
          Encrypted Order
        </span>
      </div>

      <form
        onSubmit={handlePlaceOrder}
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
      >
        {/* Left: Shipping + Payment */}
        <div className="lg:col-span-8 space-y-6">
          {/* Step 1: Delivery Address */}
          <section className="bg-white border border-stone-200 rounded-3xl p-6 space-y-4">
            <h2 className="font-display font-bold text-lg text-[#0E0E10]">
              01. Delivery Information
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g., Akshay Malik"
                  className="w-full h-11 px-3.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#F5B700]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">
                  Mobile Number (India) *
                </label>
                <input
                  type="tel"
                  required
                  maxLength={20}
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full h-11 px-3.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#F5B700]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-stone-600 mb-1">
                  Email Address (for Order Receipt)
                </label>
                <input
                  type="email"
                  maxLength={160}
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full h-11 px-3.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#F5B700]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-stone-600 mb-1">
                  House No., Street, Area & Landmark *
                </label>
                <textarea
                  required
                  rows={2}
                  maxLength={400}
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  placeholder="House/Flat no., Street, Sector or Village, Near Landmark"
                  className="w-full p-3.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#F5B700]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">
                  City / Town *
                </label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g., Panipat"
                  className="w-full h-11 px-3.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#F5B700]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1">
                    State *
                  </label>
                  <select
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl border border-stone-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#F5B700]"
                  >
                    {INDIAN_STATES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1">
                    Pincode *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={pincode}
                    onChange={(e) =>
                      setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))
                    }
                    placeholder="132107"
                    className="w-full h-11 px-3.5 rounded-xl border border-stone-300 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#F5B700]"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Step 2: Payment Method */}
          <section className="bg-white border border-stone-200 rounded-3xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display font-bold text-lg text-[#0E0E10]">
                02. Payment Method
              </h2>
              {gatewayConfig?.razorpayConfigured ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Razorpay Live Gateway
                </span>
              ) : (
                <span className="text-[11px] font-medium text-stone-500 bg-stone-100 px-2.5 py-1 rounded-full">
                  Direct UPI / COD Mode
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {paymentOptions.map((opt) => {
                const Icon = opt.icon;
                const active = paymentMethod === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={!opt.enabled}
                    onClick={() => setPaymentMethod(opt.id)}
                    className={`p-4 rounded-2xl border text-left transition-all flex items-start gap-3 ${
                      !opt.enabled
                        ? 'opacity-50 cursor-not-allowed border-stone-200 bg-stone-50'
                        : active
                          ? 'border-[#0E0E10] bg-stone-50 ring-1 ring-[#0E0E10] cursor-pointer'
                          : 'border-stone-200 hover:border-stone-300 cursor-pointer'
                    }`}
                  >
                    <Icon className="w-5 h-5 text-[#0E0E10] shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#0E0E10]">
                        {opt.title}
                      </p>
                      <p className="text-xs text-stone-500 mt-0.5">{opt.subtitle}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Method-specific details when using direct mode */}
            {paymentMethod === 'UPI' && !gatewayConfig?.razorpayConfigured && (
              <div className="bg-stone-50 border border-stone-200 rounded-2xl p-4 space-y-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-[#0E0E10]">
                    Store UPI ID:{' '}
                    <span className="font-mono text-[#9A6F00]">
                      {storeSettings.upiId}
                    </span>
                  </p>
                  <a
                    href={upiDeepLink}
                    className="inline-flex items-center gap-1.5 text-xs font-bold px-3.5 py-2 rounded-full bg-[#0E0E10] text-[#F5B700] hover:bg-stone-800"
                  >
                    <span>Open UPI App · {formatINR(orderTotal)}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
                <p className="text-xs text-stone-600">
                  Pay <strong>{formatINR(orderTotal)}</strong> using GPay, PhonePe, Paytm, or BHIM and enter your 12-digit UTR below. Orders remain <strong>Pending</strong> until our Israna desk confirms payment receipt.
                </p>
                <input
                  type="text"
                  value={upiRef}
                  onChange={(e) => setUpiRef(e.target.value)}
                  placeholder="Your UPI ID or 12-digit UTR reference (optional)"
                  className="w-full h-10 px-3.5 rounded-xl border border-stone-300 bg-white text-sm"
                />
              </div>
            )}

            {paymentMethod === 'Card' && !gatewayConfig?.razorpayConfigured && (
              <div className="bg-stone-50 border border-stone-200 rounded-2xl p-4 space-y-2.5 text-sm">
                <p className="text-xs text-stone-600">
                  Online card checkout automatically opens the Razorpay secure modal once live gateway keys are added to your backend <code>.env</code>. Never enter card numbers or CVV here — place your order as Pending and complete payment via our verified payment link or Razorpay.
                </p>
                <input
                  type="text"
                  value={cardLabel}
                  onChange={(e) => setCardLabel(e.target.value)}
                  placeholder="Cardholder Name (optional)"
                  className="w-full h-10 px-3.5 rounded-xl border border-stone-300 bg-white text-sm"
                />
              </div>
            )}

            {paymentMethod === 'NetBanking' && !gatewayConfig?.razorpayConfigured && (
              <div className="bg-stone-50 border border-stone-200 rounded-2xl p-4 space-y-2 text-sm">
                <label className="block text-xs font-semibold text-stone-600">
                  Preferred Bank
                </label>
                <select
                  value={selectedBank}
                  onChange={(e) => setSelectedBank(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-stone-300 bg-white text-sm"
                >
                  {[
                    'State Bank of India (SBI)',
                    'HDFC Bank',
                    'ICICI Bank',
                    'Punjab National Bank (PNB)',
                    'Axis Bank',
                    'Kotak Mahindra Bank',
                  ].map((bank) => (
                    <option key={bank} value={bank}>
                      {bank}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </section>
        </div>

        {/* Right: Order Review & Confirm */}
        <aside className="lg:col-span-4 bg-white border border-stone-200 rounded-3xl p-6 space-y-5 lg:sticky lg:top-20">
          <h2 className="font-display font-bold text-lg text-[#0E0E10]">
            Order Summary ({cart.length})
          </h2>

          <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
            {cart.map((item) => (
              <div key={item.productId} className="flex items-center gap-3">
                <SafeImage
                  src={item.image}
                  alt={item.name}
                  className="w-12 h-12 rounded-lg bg-[#F3F3F1] p-1 object-contain shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-[#0E0E10] truncate">
                    {item.name}
                  </p>
                  <p className="text-xs text-stone-500 tabular-nums">
                    Qty {item.quantity} × {formatINR(item.price)}
                  </p>
                </div>
                <span className="text-xs font-bold text-[#0E0E10] tabular-nums shrink-0">
                  {formatINR(item.price * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="border-t border-stone-200 pt-4 space-y-2 text-sm tabular-nums">
            <div className="flex justify-between text-stone-600">
              <span>Subtotal</span>
              <span>{formatINR(cartSubtotal)}</span>
            </div>
            {couponDiscount > 0 && appliedCoupon && (
              <div className="flex justify-between text-emerald-700 font-semibold">
                <span>Coupon ({appliedCoupon})</span>
                <span>− {formatINR(couponDiscount)}</span>
              </div>
            )}
            <div className="flex justify-between text-emerald-700 font-medium">
              <span>Total Savings</span>
              <span>− {formatINR(cartSavings)}</span>
            </div>
            <div className="flex justify-between text-stone-600">
              <span>Delivery</span>
              <span>{deliveryFee === 0 ? 'FREE' : formatINR(deliveryFee)}</span>
            </div>
            <div className="border-t border-stone-200 pt-2.5 flex justify-between text-lg font-bold text-[#0E0E10]">
              <span>Payable Total</span>
              <span>{formatINR(orderTotal)}</span>
            </div>
          </div>

          {errorMsg && (
            <p className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-12 rounded-full bg-[#F5B700] hover:bg-[#E0A700] disabled:opacity-60 text-[#0E0E10] font-bold text-sm transition-colors cursor-pointer"
          >
            {submitting
              ? 'Processing Order...'
              : paymentMethod !== 'COD' && gatewayConfig?.razorpayConfigured
                ? `Pay Securely · ${formatINR(orderTotal)}`
                : user
                  ? `Place Order · ${formatINR(orderTotal)}`
                  : `Sign In & Place Order · ${formatINR(orderTotal)}`}
          </button>

          <p className="text-[11px] text-stone-500 text-center">
            By placing your order, you agree to AD NUTRITION HUB&apos;s Terms & Return Policy.
          </p>
        </aside>
      </form>
    </main>
  );
}
