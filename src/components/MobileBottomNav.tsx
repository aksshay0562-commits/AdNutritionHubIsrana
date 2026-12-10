import React from 'react';
import { Home, LayoutGrid, ShoppingBag, ShoppingCart, User } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export function MobileBottomNav() {
  const { route, navigate, cartCount } = useStore();

  const items = [
    { id: 'home', label: 'Home', path: '/', icon: Home },
    { id: 'products', label: 'Shop', path: '/products', icon: ShoppingBag },
    { id: 'categories', label: 'Categories', path: '/categories', icon: LayoutGrid },
    { id: 'cart', label: 'Cart', path: '/cart', icon: ShoppingCart, badge: cartCount },
    { id: 'account', label: 'You', path: '/account', icon: User },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-stone-200 h-14 px-2 flex items-center justify-around"
    >
      {items.map((item) => {
        const active =
          route === item.id ||
          (item.id === 'categories' && route === 'category') ||
          (item.id === 'account' && (route === 'orders' || route === 'admin'));
        const Icon = item.icon;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => navigate(item.path)}
            className={`relative flex flex-col items-center justify-center min-w-[56px] h-full text-[11px] font-medium transition-colors ${
              active ? 'text-[#0E0E10] font-semibold' : 'text-stone-500'
            }`}
          >
            {active && (
              <span className="absolute top-0 left-3 right-3 h-0.5 bg-[#0E0E10] rounded-full" />
            )}
            <div className="relative">
              <Icon className="w-5 h-5" strokeWidth={active ? 2.2 : 1.75} />
              {item.badge !== undefined && item.badge > 0 && (
                <span className="absolute -top-1.5 -right-2.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#F5B700] text-[#0E0E10] text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {item.badge > 99 ? '99+' : item.badge}
                </span>
              )}
            </div>
            <span className="mt-0.5">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
