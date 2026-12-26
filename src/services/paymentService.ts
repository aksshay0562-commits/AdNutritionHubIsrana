import { CouponResult, evaluateCoupon } from '../utils/coupons';

export interface PaymentGatewayConfig {
  razorpayConfigured: boolean;
  keyId: string | null;
  currency: string;
  merchantName: string;
  upiSupported: boolean;
  cardsSupported: boolean;
  netBankingSupported: boolean;
}

export interface RazorpayOrderResponse {
  mode: 'live';
  keyId: string;
  orderId: string;
  amount: number;
  currency: string;
  receipt: string;
}

interface RazorpayHandlerSuccess {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayCheckoutInstance {
  open: () => void;
  on: (event: string, handler: (resp: { error?: { description?: string } }) => void) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayCheckoutInstance;
  }
}

export async function fetchPaymentGatewayConfig(): Promise<PaymentGatewayConfig> {
  try {
    const res = await fetch('/api/payments/config');
    if (!res.ok) throw new Error('Payment API unavailable');
    return (await res.json()) as PaymentGatewayConfig;
  } catch {
    return {
      razorpayConfigured: false,
      keyId: null,
      currency: 'INR',
      merchantName: 'AD NUTRITION HUB',
      upiSupported: true,
      cardsSupported: true,
      netBankingSupported: true,
    };
  }
}

export async function validateCouponWithServer(
  code: string,
  subtotal: number,
): Promise<CouponResult> {
  try {
    const res = await fetch('/api/coupons/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, subtotal }),
    });
    if (res.headers.get('content-type')?.includes('application/json')) {
      return (await res.json()) as CouponResult;
    }
    return evaluateCoupon(code, subtotal);
  } catch {
    // Graceful static-host fallback (e.g., GitHub Pages without Express API)
    return evaluateCoupon(code, subtotal);
  }
}

function loadRazorpaySdk(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);

  return new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]',
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(Boolean(window.Razorpay)));
      existing.addEventListener('error', () => resolve(false));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export async function launchRazorpayCheckout(params: {
  amountInr: number;
  receipt: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  description: string;
}): Promise<{ verified: boolean; paymentId?: string; orderId?: string; cancelled?: boolean; error?: string }> {
  const sdkReady = await loadRazorpaySdk();
  if (!sdkReady || !window.Razorpay) {
    return { verified: false, error: 'Could not load Razorpay Checkout SDK.' };
  }

  let order: RazorpayOrderResponse;
  try {
    const res = await fetch('/api/payments/razorpay/order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        amountInr: params.amountInr,
        receipt: params.receipt,
        notes: {
          store: 'AD NUTRITION HUB Israna',
          customer: params.customerName,
        },
      }),
    });
    if (!res.ok) {
      const errData = (await res.json().catch(() => ({}))) as { error?: string };
      return { verified: false, error: errData.error || 'Could not initialize payment order.' };
    }
    order = (await res.json()) as RazorpayOrderResponse;
  } catch {
    return { verified: false, error: 'Network error while initializing Razorpay order.' };
  }

  return new Promise((resolve) => {
    const rzp = new window.Razorpay!({
      key: order.keyId,
      amount: order.amount,
      currency: order.currency,
      name: 'AD NUTRITION HUB',
      description: params.description,
      order_id: order.orderId,
      prefill: {
        name: params.customerName,
        email: params.customerEmail,
        contact: params.customerPhone,
      },
      theme: { color: '#0E0E10' },
      modal: {
        ondismiss: () => resolve({ verified: false, cancelled: true }),
      },
      handler: async (response: RazorpayHandlerSuccess) => {
        try {
          const verifyRes = await fetch('/api/payments/razorpay/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(response),
          });
          const verifiedData = (await verifyRes.json()) as {
            verified?: boolean;
            paymentId?: string;
            orderId?: string;
            error?: string;
          };
          if (verifyRes.ok && verifiedData.verified) {
            resolve({
              verified: true,
              paymentId: verifiedData.paymentId,
              orderId: verifiedData.orderId,
            });
          } else {
            resolve({
              verified: false,
              error: verifiedData.error || 'Payment signature verification failed.',
            });
          }
        } catch {
          resolve({ verified: false, error: 'Could not verify payment with server.' });
        }
      },
    });

    rzp.on('payment.failed', (resp) => {
      resolve({
        verified: false,
        error: resp?.error?.description || 'Payment failed or was declined.',
      });
    });

    rzp.open();
  });
}

export function buildUpiDeepLink(params: {
  upiId: string;
  amount: number;
  orderRef: string;
}): string {
  const safeUpi = params.upiId.trim() || 'adnutritionhub@upi';
  const query = new URLSearchParams({
    pa: safeUpi,
    pn: 'AD NUTRITION HUB',
    tn: `Order ${params.orderRef}`,
    am: String(Math.max(1, Math.round(params.amount))),
    cu: 'INR',
  });
  return `upi://pay?${query.toString()}`;
}
