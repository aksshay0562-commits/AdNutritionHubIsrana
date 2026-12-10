import React from 'react';
import { ArrowRight } from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { useStore } from '../context/StoreContext';

export function CategoriesPage() {
  const { categories, products, navigate } = useStore();

  return (
    <main className="max-w-[1380px] mx-auto px-4 lg:px-6 pt-6 md:pt-8 space-y-8">
      <div className="border-b border-stone-200 pb-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#9A6F00]">
          AD NUTRITION HUB Departments
        </p>
        <h1 className="mt-1 font-display font-bold text-3xl sm:text-4xl text-[#0E0E10] tracking-tight">
          Supplement Categories
        </h1>
        <p className="mt-2 text-sm text-stone-600 max-w-2xl">
          Browse all 12 curated nutrition, Ayurvedic, and sports performance departments — every item lab-tested and shipped across India from Israna, Haryana.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {categories.map((cat) => {
          const count = products.filter(
            (p) => p.category.toLowerCase() === cat.name.toLowerCase(),
          ).length;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => navigate(`/category/${cat.slug}`)}
              className="group bg-white border border-stone-200/90 rounded-2xl p-5 text-left hover:border-stone-400 transition-all flex items-center gap-4 cursor-pointer"
            >
              <div className="w-24 h-24 rounded-xl bg-[#F3F3F1] p-2.5 flex items-center justify-center shrink-0 overflow-hidden">
                <SafeImage
                  src={cat.image}
                  alt={cat.name}
                  className="w-full h-full object-contain mix-blend-multiply group-hover:scale-105 transition-transform duration-200"
                />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="font-display font-bold text-lg text-[#0E0E10] group-hover:text-[#9A6F00] transition-colors truncate">
                  {cat.name}
                </h2>
                <p className="mt-1 text-xs text-stone-600 line-clamp-2 leading-relaxed">
                  {cat.description}
                </p>
                <div className="mt-3 flex items-center justify-between text-xs font-semibold text-[#0E0E10]">
                  <span className="text-stone-500 tabular-nums">
                    {count} {count === 1 ? 'Product' : 'Products'}
                  </span>
                  <span className="inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                    Explore <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </main>
  );
}
