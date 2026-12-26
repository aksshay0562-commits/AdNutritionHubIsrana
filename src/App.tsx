import React, { useEffect } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { MobileBottomNav } from './components/MobileBottomNav';
import { WhatsAppWidget } from './components/WhatsAppWidget';
import { StoreProvider, useStore } from './context/StoreContext';
import { AccountPage } from './pages/AccountPage';
import { AdminPage } from './pages/AdminPage';
import { CartPage } from './pages/CartPage';
import { CategoriesPage } from './pages/CategoriesPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { HomePage } from './pages/HomePage';
import {
  AboutPage,
  ContactPage,
  PrivacyPolicyPage,
  ReturnRefundPage,
  TermsPage,
} from './pages/InfoPages';
import { OrdersPage } from './pages/OrdersPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { ProductsPage } from './pages/ProductsPage';
import { updateDocumentSeo } from './utils/seo';

function StoreRouter() {
  const { route, routeParam, toast } = useStore();

  useEffect(() => {
    const titleMap: Record<string, string | undefined> = {
      home: undefined,
      products: 'All Supplements & Nutrition',
      categories: 'Supplement Categories',
      category: routeParam ? routeParam.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) : 'Category',
      cart: 'Shopping Cart',
      checkout: 'Secure Checkout',
      account: 'My Account & Wishlist',
      orders: 'My Orders & Tracking',
      admin: 'Admin Dashboard',
      about: 'About Us — Israna, Haryana',
      contact: 'Contact Us & WhatsApp Support',
      privacy: 'Privacy Policy',
      terms: 'Terms & Conditions',
      returns: 'Return & Refund Policy',
    };
    if (route !== 'product') {
      updateDocumentSeo(titleMap[route]);
    }
  }, [route, routeParam]);

  const renderPage = () => {
    switch (route) {
      case 'home':
        return <HomePage />;
      case 'products':
        return <ProductsPage />;
      case 'categories':
        return <CategoriesPage />;
      case 'category':
        return <ProductsPage categorySlug={routeParam} />;
      case 'product':
        return <ProductDetailPage slug={routeParam} />;
      case 'cart':
        return <CartPage />;
      case 'checkout':
        return <CheckoutPage />;
      case 'account':
        return <AccountPage />;
      case 'orders':
        return <OrdersPage />;
      case 'admin':
        return <AdminPage />;
      case 'about':
        return <AboutPage />;
      case 'contact':
        return <ContactPage />;
      case 'privacy':
        return <PrivacyPolicyPage />;
      case 'terms':
        return <TermsPage />;
      case 'returns':
        return <ReturnRefundPage />;
      default:
        return <HomePage />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F6F4] text-[#0E0E10]">
      <Header />
      <div className="flex-1">{renderPage()}</div>
      <Footer />
      <MobileBottomNav />
      <WhatsAppWidget />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 bg-[#0E0E10] text-white px-5 py-3 rounded-full shadow-xl text-xs sm:text-sm font-medium border border-white/10 max-w-[90vw] truncate"
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StoreProvider>
        <StoreRouter />
      </StoreProvider>
    </ErrorBoundary>
  );
}
