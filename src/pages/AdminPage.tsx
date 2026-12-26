import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  CheckCircle2,
  Database,
  Download,
  Edit3,
  FolderKanban,
  Package,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  TrendingUp,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { getDownloadURL, ref as storageRef, uploadBytes } from 'firebase/storage';
import { SafeImage } from '../components/SafeImage';
import { useStore } from '../context/StoreContext';
import {
  BRAND_INFO,
  STUDIO_IMAGES,
  STUDIO_IMAGE_OPTIONS,
} from '../data/catalog';
import { ADMIN_EMAIL, storage } from '../firebase';
import {
  deleteCategoryAdmin,
  deleteProductAdmin,
  fetchAllCategoriesAdmin,
  fetchAllCustomersAdmin,
  fetchAllEnquiriesAdmin,
  fetchAllOrdersAdmin,
  fetchAllProductsAdmin,
  resolveEnquiryAdmin,
  saveStoreSettings,
  seedStarterCatalogToFirestore,
  updateOrderAdmin,
  upsertCategory,
  upsertProduct,
} from '../services/firestoreService';
import { fetchPaymentGatewayConfig, PaymentGatewayConfig } from '../services/paymentService';
import {
  Category,
  Enquiry,
  Order,
  OrderStatus,
  PaymentStatus,
  Product,
  SectionTag,
  UserProfile,
} from '../types';
import {
  calcDiscountPercent,
  formatINR,
  formatOrderDate,
  slugify,
} from '../utils/format';

type AdminTab =
  | 'overview'
  | 'products'
  | 'categories'
  | 'orders'
  | 'customers'
  | 'settings';

const EMPTY_PRODUCT: Omit<Product, 'createdAt' | 'updatedAt'> = {
  id: '',
  slug: '',
  name: '',
  brand: 'AD NUTRITION HUB',
  category: 'Whey Protein',
  shortTag: '1 kg · 30 Servings',
  price: 1999,
  mrp: 2999,
  discountPercent: 33,
  unitPriceLabel: '₹1,999/kg',
  rating: 4.8,
  reviewCount: 12,
  boughtLabel: 'New launch',
  deliveryLabel: 'FREE delivery in 2–4 days',
  stock: 25,
  images: [STUDIO_IMAGES.whey],
  description: '',
  ingredients: '',
  nutritionFacts: ['Serving Size|33g|—', 'Protein|24g|48%'],
  benefits: ['Lab-tested authentic formula'],
  usageInstructions: 'Mix 1 scoop in 250ml cold water post-workout.',
  sectionTags: ['new'],
  isActive: true,
};

export function AdminPage() {
  const {
    user,
    isAdmin,
    authReady,
    signIn,
    isLiveFirestoreCatalog,
    storeSettings,
    refreshCatalog,
    showToast,
  } = useStore();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const [adminProducts, setAdminProducts] = useState<Product[]>([]);
  const [adminCategories, setAdminCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<UserProfile[]>([]);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);

  // Product editor state
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingNewProduct, setEditingNewProduct] = useState(true);
  const [productDraft, setProductDraft] =
    useState<Omit<Product, 'createdAt' | 'updatedAt'>>(EMPTY_PRODUCT);
  const [nutritionText, setNutritionText] = useState('');
  const [benefitsText, setBenefitsText] = useState('');
  const [customImageUrl, setCustomImageUrl] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [savingProduct, setSavingProduct] = useState(false);

  // Admin filters
  const [productSearch, setProductSearch] = useState('');
  const [productCategoryFilter, setProductCategoryFilter] = useState('All');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'All' | OrderStatus>('All');
  const [gatewayConfig, setGatewayConfig] = useState<PaymentGatewayConfig | null>(null);

  // Category editor state
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catImage, setCatImage] = useState(STUDIO_IMAGES.whey);
  const [catOrder, setCatOrder] = useState(13);
  const [editingCatId, setEditingCatId] = useState<string | null>(null);

  // Order edits state
  const [orderEdits, setOrderEdits] = useState<
    Record<
      string,
      { status: OrderStatus; paymentStatus: PaymentStatus; trackingNumber: string }
    >
  >({});

  // Settings form state
  const [codEnabled, setCodEnabled] = useState(storeSettings.codEnabled);
  const [freeThreshold, setFreeThreshold] = useState(
    storeSettings.freeDeliveryThreshold,
  );
  const [stdFee, setStdFee] = useState(storeSettings.standardDeliveryFee);
  const [upiId, setUpiId] = useState(storeSettings.upiId);
  const [promoHeadline, setPromoHeadline] = useState(storeSettings.promoHeadline);
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    fetchPaymentGatewayConfig().then(setGatewayConfig);
  }, []);

  useEffect(() => {
    setCodEnabled(storeSettings.codEnabled);
    setFreeThreshold(storeSettings.freeDeliveryThreshold);
    setStdFee(storeSettings.standardDeliveryFee);
    setUpiId(storeSettings.upiId);
    setPromoHeadline(storeSettings.promoHeadline);
  }, [storeSettings]);

  const loadAdminData = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const [p, c, o, u, e] = await Promise.all([
        fetchAllProductsAdmin(),
        fetchAllCategoriesAdmin(),
        fetchAllOrdersAdmin(),
        fetchAllCustomersAdmin(),
        fetchAllEnquiriesAdmin(),
      ]);
      setAdminProducts(p);
      setAdminCategories(c);
      setOrders(o);
      setCustomers(u);
      setEnquiries(e);

      const editMap: Record<
        string,
        { status: OrderStatus; paymentStatus: PaymentStatus; trackingNumber: string }
      > = {};
      for (const ord of o) {
        editMap[ord.id] = {
          status: ord.status,
          paymentStatus: ord.paymentStatus,
          trackingNumber: ord.trackingNumber || '',
        };
      }
      setOrderEdits(editMap);
    } catch (err) {
      console.error('Admin load error:', err);
      showToast('Failed to load some admin collections.');
    } finally {
      setLoading(false);
    }
  }, [isAdmin, showToast]);

  useEffect(() => {
    if (authReady && isAdmin) {
      loadAdminData();
    }
  }, [authReady, isAdmin, loadAdminData]);

  // Analytics metrics
  const analytics = useMemo(() => {
    const validOrders = orders.filter((o) => o.status !== 'Cancelled');
    const totalRevenue = validOrders.reduce((s, o) => s + o.totalAmount, 0);
    const avgOrder =
      validOrders.length > 0 ? Math.round(totalRevenue / validOrders.length) : 0;
    const lowStock = adminProducts.filter((p) => p.stock < 15);

    const statusCounts: Record<string, number> = {
      Placed: 0,
      Confirmed: 0,
      Packed: 0,
      Shipped: 0,
      Delivered: 0,
      Cancelled: 0,
    };
    orders.forEach((o) => {
      statusCounts[o.status] = (statusCounts[o.status] || 0) + 1;
    });
    const orderChartData = Object.entries(statusCounts).map(([status, count]) => ({
      status,
      count,
    }));

    const catMap = new Map<string, number>();
    adminProducts.forEach((p) => {
      catMap.set(p.category, (catMap.get(p.category) || 0) + p.stock);
    });
    const inventoryChartData = Array.from(catMap.entries())
      .map(([category, units]) => ({
        category: category.length > 14 ? `${category.slice(0, 13)}…` : category,
        units,
      }))
      .slice(0, 8);

    return {
      totalRevenue,
      totalOrders: orders.length,
      avgOrder,
      lowStockCount: lowStock.length,
      orderChartData,
      inventoryChartData,
    };
  }, [orders, adminProducts]);

  // Filtered admin views
  const filteredAdminProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    return adminProducts.filter((p) => {
      if (productCategoryFilter !== 'All' && p.category !== productCategoryFilter) {
        return false;
      }
      if (q) {
        const hay = `${p.name} ${p.brand} ${p.category} ${p.shortTag}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [adminProducts, productSearch, productCategoryFilter]);

  const filteredAdminOrders = useMemo(() => {
    if (orderStatusFilter === 'All') return orders;
    return orders.filter((o) => o.status === orderStatusFilter);
  }, [orders, orderStatusFilter]);

  // Gate non-admin access
  if (!authReady) {
    return (
      <main className="max-w-xl mx-auto px-4 py-16 text-center text-sm text-stone-500">
        Checking administrator permissions...
      </main>
    );
  }

  if (!user) {
    return (
      <main className="max-w-lg mx-auto px-4 py-16">
        <div className="bg-white border border-stone-200 rounded-3xl p-8 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-[#0E0E10] text-[#F5B700] mx-auto flex items-center justify-center">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <h1 className="font-display font-bold text-2xl text-[#0E0E10]">
            AD NUTRITION HUB Admin Login
          </h1>
          <p className="text-sm text-stone-600">
            Sign in with your verified administrator Google account ({ADMIN_EMAIL}) to manage products, inventory, orders, and sales reports.
          </p>
          <button
            type="button"
            onClick={() => signIn()}
            className="h-11 px-6 rounded-full bg-[#0E0E10] hover:bg-stone-800 text-white font-bold text-sm cursor-pointer"
          >
            Sign In with Admin Google Account
          </button>
        </div>
      </main>
    );
  }

  if (!isAdmin) {
    return (
      <main className="max-w-lg mx-auto px-4 py-16">
        <div className="bg-white border border-stone-200 rounded-3xl p-8 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 mx-auto flex items-center justify-center">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <h1 className="font-display font-bold text-2xl text-[#0E0E10]">
            Administrator Access Required
          </h1>
          <p className="text-sm text-stone-600">
            Signed in as <strong>{user.email}</strong>. This portal is restricted to verified AD NUTRITION HUB store administrators ({ADMIN_EMAIL}).
          </p>
        </div>
      </main>
    );
  }

  // Handlers
  const handleSeedCatalog = async () => {
    setSeeding(true);
    try {
      await seedStarterCatalogToFirestore();
      await Promise.all([refreshCatalog(), loadAdminData()]);
      showToast('Official 14-product catalog & 12 categories published to Firestore!');
    } catch (err) {
      console.error('Seed catalog error:', err);
      showToast('Could not sync starter catalog.');
    } finally {
      setSeeding(false);
    }
  };

  const openNewProductModal = () => {
    setEditingNewProduct(true);
    setProductDraft(EMPTY_PRODUCT);
    setNutritionText(EMPTY_PRODUCT.nutritionFacts.join('\n'));
    setBenefitsText(EMPTY_PRODUCT.benefits.join('\n'));
    setCustomImageUrl('');
    setProductModalOpen(true);
  };

  const openEditProductModal = (prod: Product) => {
    setEditingNewProduct(false);
    setProductDraft({ ...prod });
    setNutritionText(prod.nutritionFacts.join('\n'));
    setBenefitsText(prod.benefits.join('\n'));
    setCustomImageUrl('');
    setProductModalOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (productDraft.name.trim().length < 2) {
      showToast('Enter a valid product name.');
      return;
    }
    setSavingProduct(true);
    try {
      const nutritionFacts = nutritionText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 16);
      const benefits = benefitsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 10);

      await upsertProduct(
        {
          ...productDraft,
          slug: slugify(productDraft.slug || productDraft.name),
          discountPercent: calcDiscountPercent(productDraft.price, productDraft.mrp),
          nutritionFacts,
          benefits,
        },
        editingNewProduct,
      );
      setProductModalOpen(false);
      await Promise.all([refreshCatalog(), loadAdminData()]);
      showToast(editingNewProduct ? 'Product added to store!' : 'Product updated!');
    } catch (err) {
      console.error('Save product error:', err);
      showToast('Could not save product. Check required fields.');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    try {
      await deleteProductAdmin(id);
      await Promise.all([refreshCatalog(), loadAdminData()]);
      showToast('Product deleted.');
    } catch (err) {
      console.error('Delete product error:', err);
      showToast('Could not delete product.');
    }
  };

  const handleQuickStock = async (prod: Product, delta: number) => {
    const nextStock = Math.max(0, prod.stock + delta);
    try {
      await upsertProduct({ ...prod, stock: nextStock }, false);
      setAdminProducts((prev) =>
        prev.map((p) => (p.id === prod.id ? { ...p, stock: nextStock } : p)),
      );
      await refreshCatalog();
      showToast(`Stock updated to ${nextStock} units.`);
    } catch (err) {
      console.error('Stock update error:', err);
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (catName.trim().length < 2) return;
    try {
      await upsertCategory(
        {
          id: editingCatId || '',
          name: catName.trim(),
          slug: slugify(catName),
          description: catDesc.trim() || `Shop authentic ${catName.trim()} at AD NUTRITION HUB.`,
          image: catImage,
          displayOrder: catOrder,
          isActive: true,
        },
        !editingCatId,
      );
      setCatName('');
      setCatDesc('');
      setEditingCatId(null);
      await Promise.all([refreshCatalog(), loadAdminData()]);
      showToast('Category saved.');
    } catch (err) {
      console.error('Category save failed:', err);
      showToast('Could not save category.');
    }
  };

  const handleSaveOrder = async (orderId: string) => {
    const edit = orderEdits[orderId];
    if (!edit) return;
    try {
      await updateOrderAdmin(orderId, edit);
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, ...edit } : o)),
      );
      showToast('Order status & tracking updated.');
    } catch (err) {
      console.error('Update order error:', err);
      showToast('Could not update order.');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await saveStoreSettings({
        codEnabled,
        freeDeliveryThreshold: freeThreshold,
        standardDeliveryFee: stdFee,
        upiId,
        promoHeadline,
        seeded: storeSettings.seeded || isLiveFirestoreCatalog,
      });
      await refreshCatalog();
      showToast('Store settings saved.');
    } catch (err) {
      console.error('Save settings error:', err);
      showToast('Could not save store settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleProductImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadError('');
    if (!file.type.startsWith('image/')) {
      setUploadError('Please select a valid image file (JPG, PNG, or WebP).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadError('Image must be 5 MB or smaller.');
      return;
    }
    setUploadingImage(true);
    try {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const fileRef = storageRef(storage, `products/${Date.now()}_${safeName}`);
      await uploadBytes(fileRef, file, { contentType: file.type });
      const downloadUrl = await getDownloadURL(fileRef);
      setProductDraft((prev) => ({
        ...prev,
        images: [downloadUrl, ...prev.images].slice(0, 6),
      }));
      showToast('Image uploaded to Firebase Storage!');
    } catch (err) {
      console.error('Image upload error:', err);
      setUploadError(
        'Firebase Storage upload failed. Check that Storage is enabled with admin write rules, or paste a direct image URL below.',
      );
    } finally {
      setUploadingImage(false);
    }
  };

  const printOrderInvoice = (order: Order) => {
    const win = window.open('', '_blank', 'width=820,height=900');
    if (!win) {
      showToast('Popup blocked — allow popups to print invoices.');
      return;
    }
    const escapeHtml = (s: string) =>
      String(s || '').replace(/[&<>"']/g, (ch) =>
        ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch] || ch),
      );
    const itemsRows = order.items
      .map(
        (it) => `<tr>
          <td style="padding:8px 10px;border-bottom:1px solid #e5e7eb;">${escapeHtml(it.name)}</td>
          <td style="padding:8px 10px;border-bottom:1px solid #e5e7eb;text-align:center;">${it.quantity}</td>
          <td style="padding:8px 10px;border-bottom:1px solid #e5e7eb;text-align:right;">${formatINR(it.price)}</td>
          <td style="padding:8px 10px;border-bottom:1px solid #e5e7eb;text-align:right;font-weight:600;">${formatINR(it.price * it.quantity)}</td>
        </tr>`,
      )
      .join('');
    win.document.write(`<!doctype html><html><head><title>Invoice ${escapeHtml(order.orderNumber)}</title>
      <style>body{font-family:Arial,sans-serif;color:#111;margin:32px;line-height:1.45}h1{margin:0;font-size:22px}.muted{color:#555;font-size:12px}table{width:100%;border-collapse:collapse;margin-top:20px;font-size:13px}th{background:#f4f4f5;text-align:left;padding:8px 10px;border-bottom:2px solid #111}</style>
      </head><body>
      <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #111;padding-bottom:14px;">
        <div><h1>${BRAND_INFO.name}</h1><p class="muted">${BRAND_INFO.location}<br/>WhatsApp: ${BRAND_INFO.whatsappPrimaryDisplay} / ${BRAND_INFO.whatsappSecondaryDisplay}<br/>${BRAND_INFO.fssaiLicense}</p></div>
        <div style="text-align:right;"><strong>TAX INVOICE / PACKING SLIP</strong><p class="muted">Order: ${escapeHtml(order.orderNumber)}<br/>Date: ${formatOrderDate(order.createdAt)}<br/>Payment: ${escapeHtml(order.paymentMethod)} (${escapeHtml(order.paymentStatus)})</p></div>
      </div>
      <div style="margin-top:18px;font-size:13px;"><strong>Ship To:</strong><br/>${escapeHtml(order.customerName)}<br/>${escapeHtml(order.shippingAddress)}<br/>${escapeHtml(order.city)}, ${escapeHtml(order.state)} — ${escapeHtml(order.pincode)}<br/>Phone: ${escapeHtml(order.customerPhone)}</div>
      <table><thead><tr><th>Product</th><th style="text-align:center;">Qty</th><th style="text-align:right;">Unit Price</th><th style="text-align:right;">Amount</th></tr></thead><tbody>${itemsRows}</tbody></table>
      <div style="margin-top:18px;margin-left:auto;max-width:260px;font-size:13px;">
        <div style="display:flex;justify-content:space-between;padding:4px 0;"><span>Subtotal</span><span>${formatINR(order.subtotal)}</span></div>
        <div style="display:flex;justify-content:space-between;padding:4px 0;"><span>Total Savings</span><span>− ${formatINR(order.discountAmount)}</span></div>
        <div style="display:flex;justify-content:space-between;padding:4px 0;"><span>Delivery</span><span>${order.deliveryFee === 0 ? 'FREE' : formatINR(order.deliveryFee)}</span></div>
        <div style="display:flex;justify-content:space-between;padding:8px 0;border-top:2px solid #111;font-size:16px;font-weight:700;"><span>Grand Total</span><span>${formatINR(order.totalAmount)}</span></div>
      </div>
      <p class="muted" style="margin-top:28px;border-top:1px solid #e5e7eb;padding-top:10px;">Prices inclusive of applicable GST. Thank you for choosing authentic supplements from AD NUTRITION HUB, Israna.</p>
      <script>window.onload=function(){window.print();}</script>
      </body></html>`);
    win.document.close();
  };

  const exportOrdersCsv = () => {
    const headers = [
      'Order Number',
      'Date',
      'Customer',
      'Phone',
      'City',
      'State',
      'Payment Method',
      'Payment Status',
      'Order Status',
      'Total INR',
    ];
    const rows = orders.map((o) => [
      o.orderNumber,
      formatOrderDate(o.createdAt),
      `"${o.customerName.replace(/"/g, '""')}"`,
      o.customerPhone,
      o.city,
      o.state,
      o.paymentMethod,
      o.paymentStatus,
      o.status,
      o.totalAmount,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ad-nutrition-hub-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const toggleSectionTag = (tag: SectionTag) => {
    setProductDraft((prev) => {
      const exists = prev.sectionTags.includes(tag);
      return {
        ...prev,
        sectionTags: exists
          ? prev.sectionTags.filter((t) => t !== tag)
          : [...prev.sectionTags, tag],
      };
    });
  };

  return (
    <main className="max-w-[1380px] mx-auto px-4 lg:px-6 pt-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-stone-200 pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#9A6F00]">
            AD NUTRITION HUB Control Center
          </p>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#0E0E10]">
            Store Admin Dashboard
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={loadAdminData}
            className="h-10 px-4 rounded-full border border-stone-300 bg-white hover:bg-stone-50 text-xs font-semibold text-[#0E0E10] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Sync Data
          </button>
          <button
            type="button"
            onClick={openNewProductModal}
            className="h-10 px-4 rounded-full bg-[#F5B700] hover:bg-[#E0A700] text-[#0E0E10] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Product
          </button>
        </div>
      </div>

      {/* First-Time Cloud Seed Banner */}
      {adminProducts.length === 0 && (
        <div className="bg-[#0E0E10] text-white rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Database className="w-5 h-5 text-[#F5B700] shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-sm">
                Initialize Your Cloud Product Catalog in Firestore
              </p>
              <p className="text-xs text-stone-300 mt-0.5">
                Publish the 14 starter AD NUTRITION HUB products and all 12 categories into your live Firebase Firestore database with one click.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={seeding}
            onClick={handleSeedCatalog}
            className="h-10 px-5 rounded-full bg-[#F5B700] hover:bg-[#E0A700] text-[#0E0E10] text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
          >
            {seeding ? 'Publishing...' : 'Publish Starter Catalog'}
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex items-center gap-1 p-1 bg-stone-200/70 rounded-xl overflow-x-auto no-scrollbar">
        {[
          { id: 'overview', label: 'Sales & Reports', icon: TrendingUp },
          { id: 'products', label: `Products (${adminProducts.length})`, icon: Package },
          { id: 'categories', label: `Categories (${adminCategories.length})`, icon: FolderKanban },
          { id: 'orders', label: `Orders (${orders.length})`, icon: ShoppingBag },
          { id: 'customers', label: `Customers (${customers.length})`, icon: Users },
          { id: 'settings', label: 'Settings & Gateway', icon: Settings },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as AdminTab)}
              className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === item.id
                  ? 'bg-white text-[#0E0E10] shadow-xs'
                  : 'text-stone-600 hover:text-[#0E0E10]'
              }`}
            >
              <Icon className="w-4 h-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: Overview & Sales Reports */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Gross Sales Revenue', value: formatINR(analytics.totalRevenue) },
              { label: 'Total Customer Orders', value: String(analytics.totalOrders) },
              { label: 'Average Order Value', value: formatINR(analytics.avgOrder) },
              { label: 'Low Stock SKUs (<15)', value: String(analytics.lowStockCount) },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="bg-white border border-stone-200 rounded-2xl p-5"
              >
                <p className="text-xs font-medium text-stone-500">{kpi.label}</p>
                <p className="mt-2 font-display font-bold text-2xl sm:text-3xl text-[#0E0E10] tabular-nums">
                  {kpi.value}
                </p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-stone-200 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-base text-[#0E0E10]">
                  Orders by Fulfillment Stage
                </h2>
                <button
                  type="button"
                  onClick={exportOrdersCsv}
                  className="text-xs font-semibold text-[#0E0E10] hover:text-[#9A6F00] inline-flex items-center gap-1 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download CSV
                </button>
              </div>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.orderChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" />
                    <XAxis dataKey="status" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#0E0E10" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white border border-stone-200 rounded-2xl p-5 space-y-4">
              <h2 className="font-display font-bold text-base text-[#0E0E10]">
                Stock Units by Category
              </h2>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.inventoryChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" />
                    <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="units" fill="#D4A017" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Products Manager */}
      {tab === 'products' && (
        <div className="space-y-3.5">
          <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="Search products by name, brand, or size..."
                className="w-full h-10 pl-10 pr-3.5 rounded-xl border border-stone-300 bg-white text-sm"
              />
            </div>
            <select
              value={productCategoryFilter}
              onChange={(e) => setProductCategoryFilter(e.target.value)}
              className="h-10 px-3.5 rounded-xl border border-stone-300 bg-white text-sm font-medium"
            >
              <option value="All">All Categories ({adminProducts.length})</option>
              {Array.from(new Set(adminProducts.map((p) => p.category))).map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
          <div className="bg-white border border-stone-200 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-stone-50 border-b border-stone-200 text-xs uppercase text-stone-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Product</th>
                  <th className="px-4 py-3 font-semibold">Category</th>
                  <th className="px-4 py-3 font-semibold">Price / MRP</th>
                  <th className="px-4 py-3 font-semibold">Stock</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 tabular-nums">
                {filteredAdminProducts.map((prod) => (
                  <tr key={prod.id} className="hover:bg-stone-50/70">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3 min-w-[240px]">
                        <SafeImage
                          src={prod.images[0]}
                          alt={prod.name}
                          className="w-11 h-11 rounded-lg bg-[#F3F3F1] p-1 object-contain shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="font-semibold text-[#0E0E10] truncate max-w-[260px]">
                            {prod.name}
                          </p>
                          <p className="text-xs text-stone-500">
                            {prod.shortTag} · {prod.isActive ? 'Live' : 'Hidden'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-stone-600 whitespace-nowrap">
                      {prod.category}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="font-bold text-[#0E0E10]">
                        {formatINR(prod.price)}
                      </span>{' '}
                      <span className="text-xs text-stone-400 line-through">
                        {formatINR(prod.mrp)}
                      </span>{' '}
                      <span className="text-xs font-semibold text-emerald-700">
                        ({prod.discountPercent}%)
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleQuickStock(prod, -5)}
                          className="w-7 h-7 rounded-lg border border-stone-300 hover:bg-stone-100 text-xs font-bold cursor-pointer"
                        >
                          -5
                        </button>
                        <span
                          className={`w-10 text-center font-bold ${
                            prod.stock < 10 ? 'text-rose-600' : 'text-[#0E0E10]'
                          }`}
                        >
                          {prod.stock}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleQuickStock(prod, 5)}
                          className="w-7 h-7 rounded-lg border border-stone-300 hover:bg-stone-100 text-xs font-bold cursor-pointer"
                        >
                          +5
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditProductModal(prod)}
                          className="h-8 px-3 rounded-lg border border-stone-300 hover:bg-stone-100 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(prod.id)}
                          aria-label="Delete product"
                          className="h-8 w-8 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 inline-flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        </div>
      )}

      {/* TAB 3: Categories Manager */}
      {tab === 'categories' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleSaveCategory}
            className="lg:col-span-4 bg-white border border-stone-200 rounded-2xl p-5 space-y-4"
          >
            <h2 className="font-display font-bold text-base text-[#0E0E10]">
              {editingCatId ? 'Edit Category' : 'Add New Category'}
            </h2>
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">
                Category Name
              </label>
              <input
                type="text"
                required
                maxLength={80}
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="e.g., Electrolyte Hydration"
                className="w-full h-10 px-3 rounded-xl border border-stone-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">
                Short Description
              </label>
              <textarea
                rows={2}
                maxLength={300}
                value={catDesc}
                onChange={(e) => setCatDesc(e.target.value)}
                className="w-full p-3 rounded-xl border border-stone-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">
                Display Order
              </label>
              <input
                type="number"
                min={1}
                max={100}
                value={catOrder}
                onChange={(e) => setCatOrder(Number(e.target.value))}
                className="w-full h-10 px-3 rounded-xl border border-stone-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">
                Category Thumbnail
              </label>
              <select
                value={catImage}
                onChange={(e) => setCatImage(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-stone-300 text-sm bg-white"
              >
                {STUDIO_IMAGE_OPTIONS.map((opt) => (
                  <option key={opt.url} value={opt.url}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 h-10 rounded-full bg-[#0E0E10] text-white text-xs font-bold cursor-pointer"
              >
                {editingCatId ? 'Update Category' : 'Add Category'}
              </button>
              {editingCatId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingCatId(null);
                    setCatName('');
                    setCatDesc('');
                  }}
                  className="h-10 px-4 rounded-full border border-stone-300 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="lg:col-span-8 bg-white border border-stone-200 rounded-2xl divide-y divide-stone-100">
            {adminCategories.map((cat) => (
              <div
                key={cat.id}
                className="p-4 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <SafeImage
                    src={cat.image}
                    alt={cat.name}
                    className="w-11 h-11 rounded-lg bg-[#F3F3F1] p-1 object-contain shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-[#0E0E10] truncate">
                      {cat.displayOrder}. {cat.name}
                    </p>
                    <p className="text-xs text-stone-500 truncate">
                      /category/{cat.slug} · {cat.description}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCatId(cat.id);
                      setCatName(cat.name);
                      setCatDesc(cat.description);
                      setCatImage(cat.image);
                      setCatOrder(cat.displayOrder);
                    }}
                    className="h-8 px-3 rounded-lg border border-stone-300 text-xs font-semibold hover:bg-stone-50 cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteCategoryAdmin(cat.id);
                      await Promise.all([refreshCatalog(), loadAdminData()]);
                      showToast('Category removed.');
                    }}
                    className="h-8 w-8 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 inline-flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: Orders Manager */}
      {tab === 'orders' && (
        <div className="space-y-4">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {(['All', 'Placed', 'Confirmed', 'Packed', 'Shipped', 'Delivered', 'Cancelled'] as const).map(
              (st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setOrderStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 border cursor-pointer ${
                    orderStatusFilter === st
                      ? 'bg-[#0E0E10] text-white border-[#0E0E10]'
                      : 'bg-white text-stone-600 border-stone-200 hover:border-stone-300'
                  }`}
                >
                  {st}
                </button>
              ),
            )}
          </div>
          {filteredAdminOrders.length === 0 ? (
            <div className="bg-white border border-stone-200 rounded-2xl p-8 text-center text-sm text-stone-500">
              {orders.length === 0
                ? 'No customer orders yet. Place a test order from Checkout to test fulfillment workflows!'
                : `No orders with status "${orderStatusFilter}".`}
            </div>
          ) : (
            filteredAdminOrders.map((order) => {
              const edit = orderEdits[order.id] || {
                status: order.status,
                paymentStatus: order.paymentStatus,
                trackingNumber: order.trackingNumber || '',
              };
              return (
                <div
                  key={order.id}
                  className="bg-white border border-stone-200 rounded-2xl p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-mono font-bold text-sm text-[#0E0E10]">
                        {order.orderNumber}
                      </p>
                      <p className="text-xs text-stone-600 mt-0.5">
                        {order.customerName} · {order.customerPhone} ·{' '}
                        {order.city}, {order.state} ({order.pincode})
                      </p>
                      <p className="text-xs text-stone-500 mt-0.5">
                        {order.shippingAddress}
                      </p>
                    </div>
                    <div className="text-right tabular-nums space-y-1.5">
                      <p className="font-bold text-base text-[#0E0E10]">
                        {formatINR(order.totalAmount)}
                      </p>
                      <p className="text-xs text-stone-500">
                        {order.paymentMethod} · {formatOrderDate(order.createdAt)}
                      </p>
                      <button
                        type="button"
                        onClick={() => printOrderInvoice(order)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-lg border border-stone-300 bg-white hover:bg-stone-50 text-[#0E0E10] cursor-pointer"
                      >
                        <Printer className="w-3 h-3" />
                        Print Invoice
                      </button>
                    </div>
                  </div>

                  <div className="text-xs text-stone-600 bg-stone-50 rounded-xl p-3 space-y-1">
                    {order.items.map((it, idx) => (
                      <p key={idx}>
                        {it.quantity}× {it.name} — {formatINR(it.price * it.quantity)}
                      </p>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-1">
                    <select
                      value={edit.status}
                      onChange={(e) =>
                        setOrderEdits((prev) => ({
                          ...prev,
                          [order.id]: {
                            ...edit,
                            status: e.target.value as OrderStatus,
                          },
                        }))
                      }
                      className="h-10 px-3 rounded-xl border border-stone-300 text-xs font-semibold bg-white"
                    >
                      {[
                        'Placed',
                        'Confirmed',
                        'Packed',
                        'Shipped',
                        'Delivered',
                        'Cancelled',
                      ].map((s) => (
                        <option key={s} value={s}>
                          Order: {s}
                        </option>
                      ))}
                    </select>

                    <select
                      value={edit.paymentStatus}
                      onChange={(e) =>
                        setOrderEdits((prev) => ({
                          ...prev,
                          [order.id]: {
                            ...edit,
                            paymentStatus: e.target.value as PaymentStatus,
                          },
                        }))
                      }
                      className="h-10 px-3 rounded-xl border border-stone-300 text-xs font-semibold bg-white"
                    >
                      {['Pending', 'Paid', 'Refunded'].map((s) => (
                        <option key={s} value={s}>
                          Payment: {s}
                        </option>
                      ))}
                    </select>

                    <input
                      type="text"
                      value={edit.trackingNumber}
                      onChange={(e) =>
                        setOrderEdits((prev) => ({
                          ...prev,
                          [order.id]: {
                            ...edit,
                            trackingNumber: e.target.value,
                          },
                        }))
                      }
                      placeholder="Courier AWB / Tracking ID"
                      className="h-10 px-3 rounded-xl border border-stone-300 text-xs"
                    />

                    <button
                      type="button"
                      onClick={() => handleSaveOrder(order.id)}
                      className="h-10 rounded-full bg-[#0E0E10] hover:bg-stone-800 text-white text-xs font-bold cursor-pointer"
                    >
                      Update Order
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 5: Customers & Enquiries */}
      {tab === 'customers' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-stone-200 rounded-2xl p-5 space-y-4">
            <h2 className="font-display font-bold text-base text-[#0E0E10]">
              Registered Customers ({customers.length})
            </h2>
            <div className="divide-y divide-stone-100">
              {customers.map((c) => (
                <div key={c.uid} className="py-3 text-sm">
                  <p className="font-semibold text-[#0E0E10]">{c.name}</p>
                  <p className="text-xs text-stone-500">
                    {c.email} {c.phone ? `· ${c.phone}` : ''}
                  </p>
                  {(c.city || c.state) && (
                    <p className="text-xs text-stone-500 mt-0.5">
                      {c.city}, {c.state} {c.pincode}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-stone-200 rounded-2xl p-5 space-y-4">
            <h2 className="font-display font-bold text-base text-[#0E0E10]">
              Customer Enquiries ({enquiries.length})
            </h2>
            {enquiries.length === 0 ? (
              <p className="text-sm text-stone-500">No enquiries submitted yet.</p>
            ) : (
              <div className="divide-y divide-stone-100">
                {enquiries.map((enq) => (
                  <div key={enq.id} className="py-3 space-y-1.5 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-semibold text-[#0E0E10]">
                        {enq.name} · {enq.topic}
                      </p>
                      <span
                        className={`text-xs font-semibold ${
                          enq.status === 'Resolved'
                            ? 'text-emerald-700'
                            : 'text-amber-700'
                        }`}
                      >
                        {enq.status}
                      </span>
                    </div>
                    <p className="text-xs text-stone-500">
                      {enq.phone} · {enq.email}
                    </p>
                    <p className="text-xs text-stone-700">{enq.message}</p>
                    {enq.status === 'Open' && (
                      <button
                        type="button"
                        onClick={async () => {
                          await resolveEnquiryAdmin(enq.id);
                          setEnquiries((prev) =>
                            prev.map((x) =>
                              x.id === enq.id ? { ...x, status: 'Resolved' } : x,
                            ),
                          );
                          showToast('Enquiry marked resolved.');
                        }}
                        className="mt-1 text-xs font-semibold text-emerald-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Mark Resolved
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 6: Store Settings & Indian Payment Gateway Setup */}
      {tab === 'settings' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleSaveSettings}
            className="lg:col-span-6 bg-white border border-stone-200 rounded-2xl p-6 space-y-4"
          >
            <h2 className="font-display font-bold text-lg text-[#0E0E10]">
              Storefront & Delivery Settings
            </h2>

            <label className="flex items-center justify-between p-3.5 rounded-xl border border-stone-200 cursor-pointer">
              <div>
                <p className="text-sm font-semibold text-[#0E0E10]">
                  Cash on Delivery (COD)
                </p>
                <p className="text-xs text-stone-500">
                  Allow customers to choose COD at checkout
                </p>
              </div>
              <input
                type="checkbox"
                checked={codEnabled}
                onChange={(e) => setCodEnabled(e.target.checked)}
                className="w-5 h-5 accent-[#0E0E10]"
              />
            </label>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">
                  Free Delivery Above (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  max={50000}
                  value={freeThreshold}
                  onChange={(e) => setFreeThreshold(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-xl border border-stone-300 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">
                  Standard Delivery Fee (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  max={2000}
                  value={stdFee}
                  onChange={(e) => setStdFee(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-xl border border-stone-300 text-sm tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">
                Business UPI ID (shown at UPI Checkout)
              </label>
              <input
                type="text"
                maxLength={100}
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-stone-300 text-sm font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">
                Top Promo Announcement Text
              </label>
              <input
                type="text"
                maxLength={160}
                value={promoHeadline}
                onChange={(e) => setPromoHeadline(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-stone-300 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={savingSettings}
              className="h-11 px-6 rounded-full bg-[#0E0E10] hover:bg-stone-800 text-white text-sm font-bold cursor-pointer"
            >
              {savingSettings ? 'Saving Settings...' : 'Save Store Settings'}
            </button>
          </form>

          <div className="lg:col-span-6 bg-white border border-stone-200 rounded-2xl p-6 space-y-4 text-sm text-stone-600">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display font-bold text-lg text-[#0E0E10]">
                Indian Payment Gateway & Production Checklist
              </h2>
              <span
                className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                  gatewayConfig?.razorpayConfigured
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-amber-50 text-amber-800'
                }`}
              >
                {gatewayConfig?.razorpayConfigured
                  ? 'Razorpay LIVE'
                  : 'Direct UPI / COD Mode'}
              </span>
            </div>
            <ol className="list-decimal list-inside space-y-2.5 leading-relaxed">
              <li>
                <strong className="text-[#0E0E10]">Admin Access:</strong> Your verified Google account (<code>{ADMIN_EMAIL}</code>) is automatically authorized as Store Administrator in Firestore Security Rules.
              </li>
              <li>
                <strong className="text-[#0E0E10]">Razorpay Live UPI, Cards & NetBanking:</strong> Set <code>RAZORPAY_KEY_ID</code>, <code>RAZORPAY_KEY_SECRET</code>, and optional <code>RAZORPAY_WEBHOOK_SECRET</code> in your Express/Cloud Run backend environment. Checkout automatically switches to live Razorpay modal with server-side HMAC-SHA256 signature verification.
              </li>
              <li>
                <strong className="text-[#0E0E10]">Courier Shipments (Shiprocket / Delhivery):</strong> Copy the AWB tracking number into the Orders tab and click <strong>Print Invoice</strong> for your packing slip.
              </li>
              <li>
                <strong className="text-[#0E0E10]">Active Store Coupons:</strong> <code>AD10</code> (10% off ₹999+, max ₹500), <code>ISRANA100</code> (₹100 off ₹999+), <code>FIRST200</code> (₹200 off ₹1,999+).
              </li>
            </ol>
          </div>
        </div>
      )}

      {/* Product Add / Edit Modal */}
      {productModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setProductModalOpen(false)}
            className="fixed inset-0 bg-black/60"
          />
          <div className="relative bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-stone-200 pb-4">
              <h2 className="font-display font-bold text-xl text-[#0E0E10]">
                {editingNewProduct ? 'Add New Supplement Product' : 'Edit Product'}
              </h2>
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-stone-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-stone-600 mb-1">
                    Product Title *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={160}
                    value={productDraft.name}
                    onChange={(e) =>
                      setProductDraft({ ...productDraft, name: e.target.value })
                    }
                    className="w-full h-10 px-3 rounded-xl border border-stone-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1">
                    Brand Name
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={productDraft.brand}
                    onChange={(e) =>
                      setProductDraft({ ...productDraft, brand: e.target.value })
                    }
                    className="w-full h-10 px-3 rounded-xl border border-stone-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1">
                    Category
                  </label>
                  <select
                    value={productDraft.category}
                    onChange={(e) =>
                      setProductDraft({ ...productDraft, category: e.target.value })
                    }
                    className="w-full h-10 px-3 rounded-xl border border-stone-300 text-sm bg-white"
                  >
                    {(adminCategories.length > 0
                      ? adminCategories.map((c) => c.name)
                      : [
                          'Whey Protein',
                          'Mass Gainer',
                          'Pre Workout',
                          'Creatine',
                          'Multivitamins',
                          'Shilajit',
                          'Herbal Supplements',
                          'Fat Burner',
                          'Fish Oil & Omega 3',
                          'Health & Wellness',
                          'Muscle Recovery',
                          'Fitness Accessories',
                        ]
                    ).map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1">
                    Selling Price (₹) *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={500000}
                    value={productDraft.price}
                    onChange={(e) =>
                      setProductDraft({
                        ...productDraft,
                        price: Number(e.target.value),
                      })
                    }
                    className="w-full h-10 px-3 rounded-xl border border-stone-300 text-sm tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1">
                    Original M.R.P. (₹) *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={500000}
                    value={productDraft.mrp}
                    onChange={(e) =>
                      setProductDraft({
                        ...productDraft,
                        mrp: Number(e.target.value),
                      })
                    }
                    className="w-full h-10 px-3 rounded-xl border border-stone-300 text-sm tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1">
                    Stock Quantity *
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    max={100000}
                    value={productDraft.stock}
                    onChange={(e) =>
                      setProductDraft({
                        ...productDraft,
                        stock: Number(e.target.value),
                      })
                    }
                    className="w-full h-10 px-3 rounded-xl border border-stone-300 text-sm tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1">
                    Pack / Size Label
                  </label>
                  <input
                    type="text"
                    maxLength={80}
                    value={productDraft.shortTag}
                    onChange={(e) =>
                      setProductDraft({
                        ...productDraft,
                        shortTag: e.target.value,
                      })
                    }
                    placeholder="e.g., 2 kg · 60 Servings"
                    className="w-full h-10 px-3 rounded-xl border border-stone-300 text-sm"
                  />
                </div>

                {/* Product Image Upload, Previews & Custom URL */}
                <div className="sm:col-span-2 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="block text-xs font-semibold text-stone-600">
                      Product Images ({productDraft.images.length}/6)
                    </label>
                    <label className="h-9 px-3.5 rounded-xl bg-[#0E0E10] hover:bg-stone-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                      <Upload className="w-3.5 h-3.5 text-[#F5B700]" />
                      <span>{uploadingImage ? 'Uploading...' : 'Upload Image File'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={uploadingImage}
                        onChange={handleProductImageUpload}
                        className="sr-only"
                      />
                    </label>
                  </div>

                  {uploadError && (
                    <p className="text-[11px] font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                      {uploadError}
                    </p>
                  )}

                  {/* Active Image Previews */}
                  {productDraft.images.length > 0 && (
                    <div className="flex flex-wrap gap-2.5">
                      {productDraft.images.map((imgUrl, idx) => (
                        <div
                          key={`${imgUrl}-${idx}`}
                          className={`relative w-20 h-20 rounded-xl bg-[#F3F3F1] p-1 border-2 overflow-hidden ${
                            idx === 0 ? 'border-[#0E0E10]' : 'border-stone-200'
                          }`}
                        >
                          <SafeImage
                            src={imgUrl}
                            alt={`Preview ${idx + 1}`}
                            className="w-full h-full object-contain mix-blend-multiply"
                          />
                          {idx === 0 ? (
                            <span className="absolute bottom-0 left-0 right-0 bg-[#0E0E10]/85 text-[#F5B700] text-[9px] font-bold text-center py-0.5">
                              Primary
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                setProductDraft((prev) => ({
                                  ...prev,
                                  images: [imgUrl, ...prev.images.filter((u) => u !== imgUrl)],
                                }))
                              }
                              className="absolute bottom-0 left-0 right-0 bg-white/90 text-[#0E0E10] text-[9px] font-semibold text-center py-0.5 cursor-pointer hover:bg-white"
                            >
                              Make Primary
                            </button>
                          )}
                          {productDraft.images.length > 1 && (
                            <button
                              type="button"
                              aria-label="Remove image"
                              onClick={() =>
                                setProductDraft((prev) => ({
                                  ...prev,
                                  images: prev.images.filter((_, i) => i !== idx),
                                }))
                              }
                              className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-white/95 border border-stone-200 text-rose-600 flex items-center justify-center cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2">
                    {STUDIO_IMAGE_OPTIONS.map((opt) => {
                      const active = productDraft.images.includes(opt.url);
                      return (
                        <button
                          key={opt.url}
                          type="button"
                          onClick={() =>
                            setProductDraft((prev) => ({
                              ...prev,
                              images: active
                                ? prev.images.length > 1
                                  ? prev.images.filter((u) => u !== opt.url)
                                  : prev.images
                                : [opt.url, ...prev.images].slice(0, 6),
                            }))
                          }
                          className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                            active
                              ? 'border-[#0E0E10] bg-[#0E0E10] text-white'
                              : 'border-stone-200 hover:bg-stone-50 text-stone-700'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="url"
                      value={customImageUrl}
                      onChange={(e) => setCustomImageUrl(e.target.value)}
                      placeholder="https://... (Optional custom product image URL)"
                      className="flex-1 h-9 px-3 rounded-xl border border-stone-300 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (customImageUrl.trim()) {
                          setProductDraft((prev) => ({
                            ...prev,
                            images: [customImageUrl.trim(), ...prev.images].slice(0, 6),
                          }));
                          setCustomImageUrl('');
                        }
                      }}
                      className="h-9 px-3 rounded-xl bg-stone-100 hover:bg-stone-200 text-xs font-semibold cursor-pointer"
                    >
                      Add URL
                    </button>
                  </div>
                </div>

                {/* Homepage Section Tags */}
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                    Homepage Merchandising Sections
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        'trending',
                        'bestseller',
                        'deal',
                        'new',
                        'recommended',
                      ] as SectionTag[]
                    ).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => toggleSectionTag(t)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                          productDraft.sectionTags.includes(t)
                            ? 'bg-[#F5B700] text-[#0E0E10]'
                            : 'bg-stone-100 text-stone-600'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-stone-600 mb-1">
                    Description
                  </label>
                  <textarea
                    rows={3}
                    maxLength={2000}
                    value={productDraft.description}
                    onChange={(e) =>
                      setProductDraft({
                        ...productDraft,
                        description: e.target.value,
                      })
                    }
                    className="w-full p-3 rounded-xl border border-stone-300 text-sm"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-stone-600 mb-1">
                    Ingredients
                  </label>
                  <textarea
                    rows={2}
                    maxLength={1500}
                    value={productDraft.ingredients}
                    onChange={(e) =>
                      setProductDraft({
                        ...productDraft,
                        ingredients: e.target.value,
                      })
                    }
                    className="w-full p-3 rounded-xl border border-stone-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1">
                    Nutritional Facts (one per line: Nutrient|Amount|DV)
                  </label>
                  <textarea
                    rows={4}
                    value={nutritionText}
                    onChange={(e) => setNutritionText(e.target.value)}
                    className="w-full p-3 rounded-xl border border-stone-300 text-xs font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1">
                    Product Benefits (one per line)
                  </label>
                  <textarea
                    rows={4}
                    value={benefitsText}
                    onChange={(e) => setBenefitsText(e.target.value)}
                    className="w-full p-3 rounded-xl border border-stone-300 text-xs"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-stone-600 mb-1">
                    Usage Instructions
                  </label>
                  <textarea
                    rows={2}
                    maxLength={1000}
                    value={productDraft.usageInstructions}
                    onChange={(e) =>
                      setProductDraft({
                        ...productDraft,
                        usageInstructions: e.target.value,
                      })
                    }
                    className="w-full p-3 rounded-xl border border-stone-300 text-sm"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-stone-200">
                <label className="flex items-center gap-2 text-sm font-medium text-[#0E0E10] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={productDraft.isActive}
                    onChange={(e) =>
                      setProductDraft({
                        ...productDraft,
                        isActive: e.target.checked,
                      })
                    }
                    className="w-4 h-4 accent-[#0E0E10]"
                  />
                  Visible on storefront
                </label>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setProductModalOpen(false)}
                    className="h-10 px-5 rounded-full border border-stone-300 text-sm font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingProduct}
                    className="h-10 px-6 rounded-full bg-[#F5B700] hover:bg-[#E0A700] text-[#0E0E10] text-sm font-bold cursor-pointer"
                  >
                    {savingProduct ? 'Saving...' : 'Save Product'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
