import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  DEFAULT_STORE_SETTINGS,
  STARTER_CATEGORIES,
  STARTER_PRODUCTS,
} from '../data/catalog';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  Category,
  Enquiry,
  Order,
  OrderStatus,
  PaymentStatus,
  Product,
  ProductReview,
  StoreSettings,
  UserProfile,
} from '../types';
import {
  calcDiscountPercent,
  generateDocId,
  sanitizeString,
  slugify,
} from '../utils/format';

// --- Store Settings ---
export async function fetchStoreSettings(): Promise<StoreSettings> {
  const path = 'storeMeta/settings';
  try {
    const snap = await getDoc(doc(db, 'storeMeta', 'settings'));
    if (snap.exists()) {
      return { ...DEFAULT_STORE_SETTINGS, ...(snap.data() as StoreSettings) };
    }
    return DEFAULT_STORE_SETTINGS;
  } catch (error) {
    console.warn('Using default store settings:', error);
    return DEFAULT_STORE_SETTINGS;
  }
}

export async function saveStoreSettings(
  settings: Omit<StoreSettings, 'updatedAt'>,
): Promise<void> {
  const path = 'storeMeta/settings';
  try {
    await setDoc(doc(db, 'storeMeta', 'settings'), {
      codEnabled: Boolean(settings.codEnabled),
      freeDeliveryThreshold: Math.max(0, Math.min(50000, Number(settings.freeDeliveryThreshold) || 0)),
      standardDeliveryFee: Math.max(0, Math.min(2000, Number(settings.standardDeliveryFee) || 0)),
      upiId: sanitizeString(settings.upiId, 100),
      promoHeadline: sanitizeString(settings.promoHeadline, 160),
      seeded: Boolean(settings.seeded),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// --- Products ---
export async function fetchActiveProducts(): Promise<Product[]> {
  const path = 'products';
  try {
    const q = query(
      collection(db, path),
      where('isActive', '==', true),
      limit(100),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Product);
  } catch (error) {
    console.warn('Could not load Firestore products, falling back to catalog:', error);
    return [];
  }
}

export async function fetchAllProductsAdmin(): Promise<Product[]> {
  const path = 'products';
  try {
    const q = query(collection(db, path), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Product);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function upsertProduct(
  product: Omit<Product, 'createdAt' | 'updatedAt'>,
  isNew: boolean,
): Promise<void> {
  const id = isNew ? generateDocId('prod') : product.id;
  const path = `products/${id}`;
  const safePrice = Math.max(1, Math.min(500000, Number(product.price) || 1));
  const safeMrp = Math.max(safePrice, Math.min(500000, Number(product.mrp) || safePrice));
  const discountPercent = calcDiscountPercent(safePrice, safeMrp);
  const cleanImages = (product.images || [])
    .map((u) => sanitizeString(u, 1000))
    .filter(Boolean)
    .slice(0, 6);

  const payload = {
    id,
    slug: slugify(product.slug || product.name),
    name: sanitizeString(product.name, 160),
    brand: sanitizeString(product.brand || 'AD NUTRITION HUB', 80),
    category: sanitizeString(product.category, 80),
    shortTag: sanitizeString(product.shortTag, 80),
    price: safePrice,
    mrp: safeMrp,
    discountPercent,
    unitPriceLabel: sanitizeString(product.unitPriceLabel, 60),
    rating: Math.max(0, Math.min(5, Number(product.rating) || 4.8)),
    reviewCount: Math.max(0, Math.min(1000000, Number(product.reviewCount) || 0)),
    boughtLabel: sanitizeString(product.boughtLabel || 'Popular choice', 80),
    deliveryLabel: sanitizeString(product.deliveryLabel || 'FREE delivery in 2–4 days', 100),
    stock: Math.max(0, Math.min(100000, Math.round(Number(product.stock) || 0))),
    images: cleanImages.length > 0 ? cleanImages : ['/src/assets/images/product_whey_protein_1796900459209.jpg'],
    description: sanitizeString(product.description, 2000),
    ingredients: sanitizeString(product.ingredients, 1500),
    nutritionFacts: (product.nutritionFacts || []).map((s) => sanitizeString(s, 120)).filter(Boolean).slice(0, 16),
    benefits: (product.benefits || []).map((s) => sanitizeString(s, 200)).filter(Boolean).slice(0, 10),
    usageInstructions: sanitizeString(product.usageInstructions, 1000),
    sectionTags: (product.sectionTags || []).slice(0, 6),
    isActive: Boolean(product.isActive),
  };

  try {
    if (isNew) {
      await setDoc(doc(db, 'products', id), {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const { id: _ignored, ...updateFields } = payload;
      await updateDoc(doc(db, 'products', id), {
        ...updateFields,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteProductAdmin(productId: string): Promise<void> {
  const path = `products/${productId}`;
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Categories ---
export async function fetchActiveCategories(): Promise<Category[]> {
  const path = 'categories';
  try {
    const q = query(
      collection(db, path),
      where('isActive', '==', true),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as Category)
      .sort((a, b) => a.displayOrder - b.displayOrder);
  } catch (error) {
    console.warn('Could not load Firestore categories, using defaults:', error);
    return [];
  }
}

export async function fetchAllCategoriesAdmin(): Promise<Category[]> {
  const path = 'categories';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as Category)
      .sort((a, b) => a.displayOrder - b.displayOrder);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function upsertCategory(
  category: Omit<Category, 'updatedAt'>,
  isNew: boolean,
): Promise<void> {
  const id = isNew ? generateDocId('cat') : category.id;
  const path = `categories/${id}`;
  const payload = {
    id,
    name: sanitizeString(category.name, 80),
    slug: slugify(category.slug || category.name),
    description: sanitizeString(category.description, 300),
    image: sanitizeString(category.image, 500),
    displayOrder: Math.max(0, Math.min(200, Math.round(Number(category.displayOrder) || 1))),
    isActive: Boolean(category.isActive),
  };

  try {
    if (isNew) {
      await setDoc(doc(db, 'categories', id), {
        ...payload,
        updatedAt: serverTimestamp(),
      });
    } else {
      const { id: _ignored, ...updateFields } = payload;
      await updateDoc(doc(db, 'categories', id), {
        ...updateFields,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteCategoryAdmin(categoryId: string): Promise<void> {
  const path = `categories/${categoryId}`;
  try {
    await deleteDoc(doc(db, 'categories', categoryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Admin One-Click Official Catalog Seed ---
export async function seedStarterCatalogToFirestore(): Promise<void> {
  const batch = writeBatch(db);
  for (const cat of STARTER_CATEGORIES) {
    batch.set(doc(db, 'categories', cat.id), {
      ...cat,
      updatedAt: serverTimestamp(),
    });
  }
  for (const prod of STARTER_PRODUCTS) {
    batch.set(doc(db, 'products', prod.id), {
      ...prod,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  batch.set(doc(db, 'storeMeta', 'settings'), {
    ...DEFAULT_STORE_SETTINGS,
    seeded: true,
    updatedAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'products+categories+storeMeta');
  }
}

// --- Reviews ---
export async function fetchReviewsForProduct(productId: string): Promise<ProductReview[]> {
  const path = 'reviews';
  try {
    const q = query(
      collection(db, path),
      where('productId', '==', productId),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as ProductReview);
  } catch (error) {
    console.warn('Could not load product reviews:', error);
    return [];
  }
}

export async function submitProductReview(params: {
  productId: string;
  userId: string;
  authorName: string;
  rating: number;
  title: string;
  comment: string;
}): Promise<ProductReview> {
  const id = generateDocId('rev');
  const path = `reviews/${id}`;
  const reviewData = {
    id,
    productId: params.productId,
    userId: params.userId,
    authorName: sanitizeString(params.authorName, 80),
    rating: Math.max(1, Math.min(5, Math.round(params.rating))),
    title: sanitizeString(params.title, 120),
    comment: sanitizeString(params.comment, 1000),
    verifiedPurchase: true,
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'reviews', id), reviewData);
    return { ...reviewData, createdAt: new Date().toISOString() };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// --- Users ---
export async function fetchOrCreateUserProfile(user: {
  uid: string;
  displayName: string | null;
  email: string | null;
}): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }
    const newProfile = {
      uid: user.uid,
      name: sanitizeString(user.displayName || 'AD Nutrition Customer', 100),
      email: sanitizeString(user.email || '', 160),
      phone: '',
      address: '',
      city: '',
      state: 'Haryana',
      pincode: '',
      role: 'customer' as const,
      wishlist: [] as string[],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, newProfile);
    return newProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserProfileFields(
  uid: string,
  updates: Partial<
    Pick<
      UserProfile,
      'name' | 'phone' | 'address' | 'city' | 'state' | 'pincode' | 'wishlist'
    >
  >,
): Promise<void> {
  const path = `users/${uid}`;
  const clean: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (updates.name !== undefined) clean.name = sanitizeString(updates.name || 'Customer', 100);
  if (updates.phone !== undefined) clean.phone = sanitizeString(updates.phone, 20);
  if (updates.address !== undefined) clean.address = sanitizeString(updates.address, 400);
  if (updates.city !== undefined) clean.city = sanitizeString(updates.city, 80);
  if (updates.state !== undefined) clean.state = sanitizeString(updates.state, 80);
  if (updates.pincode !== undefined) clean.pincode = sanitizeString(updates.pincode, 10);
  if (updates.wishlist !== undefined) clean.wishlist = updates.wishlist.slice(0, 50);

  try {
    await updateDoc(doc(db, 'users', uid), clean);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchAllCustomersAdmin(): Promise<UserProfile[]> {
  const path = 'users';
  try {
    const q = query(collection(db, path), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as UserProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// --- Orders ---
export async function createCustomerOrder(
  order: Omit<Order, 'id' | 'createdAt' | 'updatedAt'>,
): Promise<Order> {
  const id = generateDocId('ord');
  const path = `orders/${id}`;
  const payload = {
    id,
    orderNumber: sanitizeString(order.orderNumber, 40),
    userId: order.userId,
    customerName: sanitizeString(order.customerName, 100),
    customerEmail: sanitizeString(order.customerEmail, 160),
    customerPhone: sanitizeString(order.customerPhone, 20),
    shippingAddress: sanitizeString(order.shippingAddress, 400),
    city: sanitizeString(order.city, 80),
    state: sanitizeString(order.state, 80),
    pincode: sanitizeString(order.pincode, 10),
    items: order.items.slice(0, 30),
    subtotal: Math.max(0, Math.round(order.subtotal)),
    discountAmount: Math.max(0, Math.round(order.discountAmount)),
    deliveryFee: Math.max(0, Math.round(order.deliveryFee)),
    totalAmount: Math.max(1, Math.round(order.totalAmount)),
    paymentMethod: order.paymentMethod,
    paymentStatus:
      order.paymentMethod === 'COD' ? ('Pending' as const) : order.paymentStatus,
    status: 'Placed' as const,
    trackingNumber: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'orders', id), payload);
    return { ...payload, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchCustomerOrders(uid: string): Promise<Order[]> {
  const path = 'orders';
  try {
    const q = query(
      collection(db, path),
      where('userId', '==', uid),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as Order)
      .sort((a, b) => {
        const at =
          a.createdAt && typeof a.createdAt === 'object' && 'toMillis' in a.createdAt
            ? (a.createdAt as { toMillis: () => number }).toMillis()
            : 0;
        const bt =
          b.createdAt && typeof b.createdAt === 'object' && 'toMillis' in b.createdAt
            ? (b.createdAt as { toMillis: () => number }).toMillis()
            : 0;
        return bt - at;
      });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllOrdersAdmin(): Promise<Order[]> {
  const path = 'orders';
  try {
    const q = query(collection(db, path), limit(150));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as Order)
      .sort((a, b) => {
        const at =
          a.createdAt && typeof a.createdAt === 'object' && 'toMillis' in a.createdAt
            ? (a.createdAt as { toMillis: () => number }).toMillis()
            : 0;
        const bt =
          b.createdAt && typeof b.createdAt === 'object' && 'toMillis' in b.createdAt
            ? (b.createdAt as { toMillis: () => number }).toMillis()
            : 0;
        return bt - at;
      });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function cancelOrderCustomer(orderId: string): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status: 'Cancelled',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateOrderAdmin(
  orderId: string,
  updates: {
    status: OrderStatus;
    paymentStatus: PaymentStatus;
    trackingNumber: string;
  },
): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status: updates.status,
      paymentStatus: updates.paymentStatus,
      trackingNumber: sanitizeString(updates.trackingNumber, 80),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Enquiries ---
export async function submitEnquiry(params: {
  userId: string;
  name: string;
  phone: string;
  email: string;
  topic: string;
  message: string;
}): Promise<void> {
  const id = generateDocId('enq');
  const path = `enquiries/${id}`;
  try {
    await setDoc(doc(db, 'enquiries', id), {
      id,
      userId: params.userId,
      name: sanitizeString(params.name, 100),
      phone: sanitizeString(params.phone, 20),
      email: sanitizeString(params.email, 160),
      topic: sanitizeString(params.topic, 80),
      message: sanitizeString(params.message, 1200),
      status: 'Open',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchAllEnquiriesAdmin(): Promise<Enquiry[]> {
  const path = 'enquiries';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Enquiry);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function resolveEnquiryAdmin(enquiryId: string): Promise<void> {
  const path = `enquiries/${enquiryId}`;
  try {
    await updateDoc(doc(db, 'enquiries', enquiryId), {
      status: 'Resolved',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
