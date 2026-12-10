import React from 'react';
import { MapPin, Phone, ShieldCheck } from 'lucide-react';
import { BRAND_INFO } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { buildWhatsAppUrl } from '../utils/format';

export function Footer() {
  const { categories, navigate } = useStore();

  return (
    <footer className="bg-[#0E0E10] text-stone-300 mt-16 pb-20 md:pb-10 border-t border-white/10">
      <div className="max-w-[1380px] mx-auto px-4 lg:px-6 pt-12 pb-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand */}
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-lg bg-[#F5B700] text-[#0E0E10] font-display font-extrabold text-sm flex items-center justify-center">
                AD
              </span>
              <span className="font-display font-bold text-lg text-white tracking-tight">
                AD NUTRITION HUB
              </span>
            </div>
            <p className="text-sm text-stone-400 leading-relaxed">
              India&apos;s trusted online nutrition and supplement storefront headquartered in Israna, Haryana. Every tub is batch-verified, factory sealed, and shipped pan-India with full authenticity assurance.
            </p>
            <div className="space-y-2 text-xs text-stone-400">
              <p className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-[#F5B700] shrink-0 mt-0.5" />
                <span>{BRAND_INFO.location}</span>
              </p>
              <p className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-[#F5B700] shrink-0" />
                <a
                  href={buildWhatsAppUrl('Hello AD NUTRITION HUB!')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors tabular-nums"
                >
                  {BRAND_INFO.whatsappPrimaryDisplay} · {BRAND_INFO.whatsappSecondaryDisplay}
                </a>
              </p>
              <p className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#F5B700] shrink-0" />
                <span>{BRAND_INFO.fssaiLicense}</span>
              </p>
            </div>
          </div>

          {/* Categories Col 1 */}
          <div>
            <h3 className="font-display font-semibold text-sm text-white tracking-wide">
              Sports Nutrition
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {categories.slice(0, 6).map((cat) => (
                <li key={cat.id}>
                  <button
                    type="button"
                    onClick={() => navigate(`/category/${cat.slug}`)}
                    className="text-stone-400 hover:text-[#F5B700] transition-colors cursor-pointer"
                  >
                    {cat.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Categories Col 2 */}
          <div>
            <h3 className="font-display font-semibold text-sm text-white tracking-wide">
              Wellness & Recovery
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {categories.slice(6, 12).map((cat) => (
                <li key={cat.id}>
                  <button
                    type="button"
                    onClick={() => navigate(`/category/${cat.slug}`)}
                    className="text-stone-400 hover:text-[#F5B700] transition-colors cursor-pointer"
                  >
                    {cat.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Policies & Support */}
          <div>
            <h3 className="font-display font-semibold text-sm text-white tracking-wide">
              Store & Policies
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {[
                { label: 'About Us', path: '/about' },
                { label: 'Contact Us', path: '/contact' },
                { label: 'My Orders & Tracking', path: '/orders' },
                { label: 'My Account', path: '/account' },
                { label: 'Privacy Policy', path: '/privacy-policy' },
                { label: 'Terms & Conditions', path: '/terms' },
                { label: 'Return & Refund Policy', path: '/returns' },
                { label: 'Admin Portal', path: '/admin' },
              ].map((link) => (
                <li key={link.path}>
                  <button
                    type="button"
                    onClick={() => navigate(link.path)}
                    className="text-stone-400 hover:text-[#F5B700] transition-colors cursor-pointer"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-stone-500">
          <p>
            © {new Date().getFullYear()} AD NUTRITION HUB · Israna, Haryana, India. All rights reserved.
          </p>
          <p>Payments accepted: UPI · Cards · Net Banking · Cash on Delivery</p>
        </div>
      </div>
    </footer>
  );
}
