export type SectionTag =
  | 'trending'
  | 'bestseller'
  | 'new'
  | 'deal'
  | 'recommended';

export interface Product {
  id: string;
  slug: string;
  name: string;
  brand: string;
  category: string;
  shortTag: string;
  price: number;
  mrp: number;
  discountPercent: number;
  unitPriceLabel: string;
  rating: number;
  reviewCount: number;
  boughtLabel: string;
  deliveryLabel: string;
  stock: number;
  images: string[];
  description: string;
  ingredients: string;
  /** Formatted as "Nutrient|Amount|DV" */
  nutritionFacts: string[];
  benefits: string[];
  usageInstructions: string;
  sectionTags: SectionTag[];
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  displayOrder: number;
  isActive: boolean;
  updatedAt?: unknown;
}

export interface ProductReview {
  id: string;
  productId: string;
  userId: string;
  authorName: string;
  rating: number;
  title: string;
  comment: string;
  verifiedPurchase: boolean;
  createdAt?: unknown;
}

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  role: 'customer' | 'admin';
  wishlist: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CartItem {
  productId: string;
  slug: string;
  name: string;
  brand: string;
  image: string;
  price: number;
  mrp: number;
  shortTag: string;
  quantity: number;
}

export type PaymentMethod = 'UPI' | 'Card' | 'NetBanking' | 'COD';
export type PaymentStatus = 'Pending' | 'Paid' | 'Refunded';
export type OrderStatus =
  | 'Placed'
  | 'Confirmed'
  | 'Packed'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled';

export interface OrderItemRecord {
  productId: string;
  name: string;
  brand: string;
  image: string;
  price: number;
  mrp: number;
  quantity: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: string;
  city: string;
  state: string;
  pincode: string;
  items: OrderItemRecord[];
  subtotal: number;
  discountAmount: number;
  deliveryFee: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  trackingNumber: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Enquiry {
  id: string;
  userId: string;
  name: string;
  phone: string;
  email: string;
  topic: string;
  message: string;
  status: 'Open' | 'Resolved';
  createdAt?: unknown;
}

export interface StoreSettings {
  codEnabled: boolean;
  freeDeliveryThreshold: number;
  standardDeliveryFee: number;
  upiId: string;
  promoHeadline: string;
  seeded: boolean;
  updatedAt?: unknown;
}

export type RouteName =
  | 'home'
  | 'products'
  | 'categories'
  | 'category'
  | 'product'
  | 'cart'
  | 'checkout'
  | 'account'
  | 'orders'
  | 'admin'
  | 'about'
  | 'contact'
  | 'privacy'
  | 'terms'
  | 'returns';
