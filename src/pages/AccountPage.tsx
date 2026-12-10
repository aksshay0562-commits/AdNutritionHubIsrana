import React, { useEffect, useState } from 'react';
import {
  Heart,
  LogOut,
  Package,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';
import { INDIAN_STATES } from '../data/catalog';
import { updateUserProfileFields } from '../services/firestoreService';

export function AccountPage() {
  const {
    user,
    profile,
    isAdmin,
    signIn,
    logout,
    refreshProfile,
    wishlist,
    products,
    navigate,
    showToast,
  } = useStore();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('Haryana');
  const [pincode, setPincode] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (profile) {
      setName(profile.name || '');
      setPhone(profile.phone || '');
      setAddress(profile.address || '');
      setCity(profile.city || '');
      setStateName(profile.state || 'Haryana');
      setPincode(profile.pincode || '');
    }
  }, [profile]);

  const wishlistedProducts = products.filter((p) => wishlist.includes(p.id));

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    try {
      await updateUserProfileFields(user.uid, {
        name,
        phone,
        address,
        city,
        state: stateName,
        pincode,
      });
      await refreshProfile();
      showToast('Account & delivery address saved.');
    } catch (err) {
      console.error('Profile save failed:', err);
      showToast('Could not save profile changes.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="max-w-[1380px] mx-auto px-4 lg:px-6 pt-6 space-y-10">
      <div className="border-b border-stone-200 pb-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#0E0E10]">
            My Account
          </h1>
          <p className="text-sm text-stone-500 mt-0.5">
            Manage your saved shipping address, wishlist, and order history
          </p>
        </div>

        {user && (
          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              type="button"
              onClick={() => navigate('/orders')}
              className="h-10 px-4 rounded-full border border-stone-300 bg-white hover:bg-stone-50 text-xs sm:text-sm font-semibold text-[#0E0E10] inline-flex items-center gap-2 cursor-pointer"
            >
              <Package className="w-4 h-4" />
              My Orders
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => navigate('/admin')}
                className="h-10 px-4 rounded-full bg-[#F5B700] hover:bg-[#E0A700] text-[#0E0E10] text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                Open Admin Dashboard
              </button>
            )}
            <button
              type="button"
              onClick={logout}
              className="h-10 px-4 rounded-full border border-stone-300 text-stone-700 hover:bg-stone-100 text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        )}
      </div>

      {!user ? (
        <section className="bg-white border border-stone-200 rounded-3xl p-8 max-w-xl mx-auto text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-[#0E0E10] text-[#F5B700] mx-auto flex items-center justify-center">
            <UserIcon className="w-7 h-7" />
          </div>
          <h2 className="font-display font-bold text-2xl text-[#0E0E10]">
            Sign in to AD NUTRITION HUB
          </h2>
          <p className="text-sm text-stone-600 leading-relaxed">
            Sign in with your Google account to save your delivery address, sync your wishlist across devices, track pan-India orders, and post verified reviews.
          </p>
          <button
            type="button"
            onClick={() => signIn()}
            className="h-12 px-7 rounded-full bg-[#0E0E10] hover:bg-stone-800 text-white font-bold text-sm transition-colors cursor-pointer"
          >
            Continue with Google
          </button>
        </section>
      ) : (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 bg-white border border-stone-200 rounded-3xl p-6 space-y-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-[#0E0E10] text-[#F5B700] font-display font-bold text-lg flex items-center justify-center shrink-0">
                {(user.displayName || user.email || 'A').charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="font-bold text-[#0E0E10] truncate">
                  {user.displayName || 'AD Nutrition Customer'}
                </p>
                <p className="text-xs text-stone-500 truncate">{user.email}</p>
              </div>
            </div>
            <div className="border-t border-stone-100 pt-4 text-xs text-stone-600 space-y-1.5">
              <p>
                Account Role:{' '}
                <strong className="text-[#0E0E10]">
                  {isAdmin ? 'Store Administrator' : 'Verified Customer'}
                </strong>
              </p>
              <p>
                Saved Wishlist Items:{' '}
                <strong className="text-[#0E0E10] tabular-nums">
                  {wishlist.length}
                </strong>
              </p>
            </div>
          </div>

          <form
            onSubmit={handleSaveProfile}
            className="lg:col-span-8 bg-white border border-stone-200 rounded-3xl p-6 space-y-4"
          >
            <h2 className="font-display font-bold text-lg text-[#0E0E10]">
              Saved Shipping Details
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  maxLength={100}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-xl border border-stone-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">
                  Mobile Number
                </label>
                <input
                  type="tel"
                  maxLength={20}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full h-10 px-3.5 rounded-xl border border-stone-300 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-stone-600 mb-1">
                  Delivery Address
                </label>
                <textarea
                  rows={2}
                  maxLength={400}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="House no., Street, Locality, Landmark"
                  className="w-full p-3 rounded-xl border border-stone-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">
                  City
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-xl border border-stone-300 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1">
                    State
                  </label>
                  <select
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-stone-300 text-sm bg-white"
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
                    Pincode
                  </label>
                  <input
                    type="text"
                    maxLength={6}
                    value={pincode}
                    onChange={(e) =>
                      setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))
                    }
                    className="w-full h-10 px-3.5 rounded-xl border border-stone-300 text-sm tabular-nums"
                  />
                </div>
              </div>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="h-11 px-6 rounded-full bg-[#0E0E10] hover:bg-stone-800 text-white text-sm font-semibold cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Address'}
            </button>
          </form>
        </section>
      )}

      {/* Wishlist Section (Accessible to both guests and signed-in customers) */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Heart className="w-5 h-5 text-rose-600 fill-rose-600" />
          <h2 className="font-display font-bold text-2xl text-[#0E0E10]">
            My Wishlist ({wishlistedProducts.length})
          </h2>
        </div>

        {wishlistedProducts.length === 0 ? (
          <div className="bg-white border border-stone-200 rounded-2xl p-8 text-center text-sm text-stone-500">
            Tap the heart icon on any supplement to save it here for quick reordering.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {wishlistedProducts.map((product) => (
              <ProductCard key={product.id} product={product} variant="responsive" />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
