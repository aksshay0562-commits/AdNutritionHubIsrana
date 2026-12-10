import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  MessageCircle,
  Package,
  RefreshCw,
  Truck,
  XCircle,
} from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { useStore } from '../context/StoreContext';
import {
  cancelOrderCustomer,
  fetchCustomerOrders,
} from '../services/firestoreService';
import { Order, OrderStatus } from '../types';
import {
  buildWhatsAppUrl,
  formatINR,
  formatOrderDate,
} from '../utils/format';

const TRACK_STEPS: OrderStatus[] = [
  'Placed',
  'Confirmed',
  'Packed',
  'Shipped',
  'Delivered',
];

export function OrdersPage() {
  const { user, authReady, signIn, navigate, showToast } = useStore();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const list = await fetchCustomerOrders(user.uid);
      setOrders(list);
    } catch (err) {
      console.error('Failed to fetch orders:', err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (authReady && user) {
      loadOrders();
    }
  }, [authReady, user, loadOrders]);

  const handleCancel = async (orderId: string) => {
    setCancellingId(orderId);
    try {
      await cancelOrderCustomer(orderId);
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: 'Cancelled' } : o)),
      );
      showToast('Order cancelled.');
    } catch (err) {
      console.error('Cancel order error:', err);
      showToast('Unable to cancel order — it may already be confirmed or shipped.');
    } finally {
      setCancellingId(null);
    }
  };

  if (!user) {
    return (
      <main className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-[#0E0E10] text-[#F5B700] mx-auto flex items-center justify-center">
          <Package className="w-7 h-7" />
        </div>
        <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#0E0E10]">
          Track Your AD Nutrition Orders
        </h1>
        <p className="text-sm text-stone-600">
          Sign in with your Google account to view real-time shipping updates, courier tracking IDs, and past receipts.
        </p>
        <button
          type="button"
          onClick={() => signIn()}
          className="h-11 px-6 rounded-full bg-[#0E0E10] text-white text-sm font-bold cursor-pointer"
        >
          Sign In to View Orders
        </button>
      </main>
    );
  }

  return (
    <main className="max-w-[1160px] mx-auto px-4 lg:px-6 pt-6 space-y-6">
      <div className="border-b border-stone-200 pb-4 flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#0E0E10]">
            My Orders & Tracking
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 mt-0.5">
            Live order status directly from AD NUTRITION HUB Israna warehouse
          </p>
        </div>
        <button
          type="button"
          onClick={loadOrders}
          className="h-10 px-4 rounded-full border border-stone-300 bg-white hover:bg-stone-50 text-xs font-semibold text-[#0E0E10] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {loading && orders.length === 0 ? (
        <div className="bg-white border border-stone-200 rounded-2xl p-10 text-center text-sm text-stone-500">
          Loading your orders...
        </div>
      ) : orders.length === 0 ? (
        <div className="bg-white border border-stone-200 rounded-3xl p-10 text-center space-y-4">
          <p className="font-display font-bold text-xl text-[#0E0E10]">
            No orders placed yet
          </p>
          <p className="text-sm text-stone-500">
            Once you place an order, you can track every step from packing to doorstep delivery right here.
          </p>
          <button
            type="button"
            onClick={() => navigate('/products')}
            className="h-11 px-6 rounded-full bg-[#F5B700] text-[#0E0E10] text-sm font-bold cursor-pointer"
          >
            Shop Supplements
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {orders.map((order) => {
            const stepIndex = TRACK_STEPS.indexOf(order.status);
            const isCancelled = order.status === 'Cancelled';
            return (
              <article
                key={order.id}
                className="bg-white border border-stone-200 rounded-3xl overflow-hidden"
              >
                {/* Header Strip */}
                <div className="bg-stone-50 border-b border-stone-200 px-5 py-4 flex flex-wrap items-center justify-between gap-4 text-xs sm:text-sm">
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
                    <div>
                      <span className="text-stone-500 block text-[11px]">ORDER ID</span>
                      <span className="font-mono font-bold text-[#0E0E10]">
                        {order.orderNumber}
                      </span>
                    </div>
                    <div>
                      <span className="text-stone-500 block text-[11px]">PLACED ON</span>
                      <span className="font-medium text-[#0E0E10]">
                        {formatOrderDate(order.createdAt)}
                      </span>
                    </div>
                    <div>
                      <span className="text-stone-500 block text-[11px]">PAYMENT</span>
                      <span className="font-medium text-[#0E0E10]">
                        {order.paymentMethod} · {order.paymentStatus}
                      </span>
                    </div>
                  </div>
                  <div className="text-right tabular-nums">
                    <span className="text-stone-500 block text-[11px]">TOTAL</span>
                    <span className="font-bold text-base text-[#0E0E10]">
                      {formatINR(order.totalAmount)}
                    </span>
                  </div>
                </div>

                {/* Live Tracking Bar */}
                <div className="p-5 space-y-5">
                  {isCancelled ? (
                    <div className="flex items-center gap-2 text-rose-700 text-sm font-semibold">
                      <XCircle className="w-5 h-5" />
                      <span>Order Cancelled</span>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="text-emerald-700 inline-flex items-center gap-1.5">
                          <Truck className="w-4 h-4" />
                          Status: {order.status}
                        </span>
                        {order.trackingNumber && (
                          <span className="font-mono text-stone-600">
                            Tracking ID: {order.trackingNumber}
                          </span>
                        )}
                      </div>
                      <div className="grid grid-cols-5 gap-1.5">
                        {TRACK_STEPS.map((st, idx) => {
                          const completed = idx <= stepIndex;
                          return (
                            <div key={st} className="space-y-1.5">
                              <div
                                className={`h-1.5 rounded-full ${
                                  completed ? 'bg-emerald-600' : 'bg-stone-200'
                                }`}
                              />
                              <p
                                className={`text-[11px] flex items-center gap-1 ${
                                  completed
                                    ? 'font-semibold text-[#0E0E10]'
                                    : 'text-stone-400'
                                }`}
                              >
                                {completed && (
                                  <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0 hidden sm:inline" />
                                )}
                                <span className="truncate">{st}</span>
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Items */}
                  <div className="divide-y divide-stone-100 border-t border-stone-100 pt-3">
                    {order.items.map((item, idx) => (
                      <div
                        key={`${item.productId}-${idx}`}
                        className="py-2.5 flex items-center gap-3"
                      >
                        <SafeImage
                          src={item.image}
                          alt={item.name}
                          className="w-12 h-12 rounded-lg bg-[#F3F3F1] p-1 object-contain shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-[#0E0E10] truncate">
                            {item.name}
                          </p>
                          <p className="text-xs text-stone-500 tabular-nums">
                            Qty {item.quantity} × {formatINR(item.price)}
                          </p>
                        </div>
                        <span className="text-sm font-bold text-[#0E0E10] tabular-nums shrink-0">
                          {formatINR(item.price * item.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Shipping & Actions */}
                  <div className="border-t border-stone-100 pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <p className="text-stone-500">
                      Deliver to:{' '}
                      <span className="text-[#0E0E10] font-medium">
                        {order.customerName}, {order.shippingAddress}, {order.city},{' '}
                        {order.state} — {order.pincode}
                      </span>
                    </p>
                    <div className="flex items-center gap-2.5 shrink-0">
                      {order.status === 'Placed' && (
                        <button
                          type="button"
                          disabled={cancellingId === order.id}
                          onClick={() => handleCancel(order.id)}
                          className="h-9 px-4 rounded-full border border-rose-200 text-rose-700 hover:bg-rose-50 font-semibold cursor-pointer"
                        >
                          {cancellingId === order.id ? 'Cancelling...' : 'Cancel Order'}
                        </button>
                      )}
                      <a
                        href={buildWhatsAppUrl(
                          `Hello AD NUTRITION HUB! I need assistance with Order #${order.orderNumber} (Status: ${order.status}).`,
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="h-9 px-4 rounded-full bg-stone-100 hover:bg-stone-200 text-[#0E0E10] font-semibold inline-flex items-center gap-1.5"
                      >
                        <MessageCircle className="w-3.5 h-3.5 text-[#25D366]" />
                        Order Help
                      </a>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
