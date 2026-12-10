import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { BRAND_INFO } from '../data/catalog';
import { submitEnquiry } from '../services/firestoreService';
import { buildWhatsAppUrl } from '../utils/format';

export function AboutPage() {
  const { navigate } = useStore();
  return (
    <main className="max-w-4xl mx-auto px-4 lg:px-6 pt-8 space-y-8">
      <div className="space-y-3 border-b border-stone-200 pb-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#9A6F00]">
          About AD NUTRITION HUB
        </p>
        <h1 className="font-display font-bold text-3xl sm:text-4xl text-[#0E0E10] tracking-tight">
          Built in Israna, Haryana. Trusted by Athletes Across India.
        </h1>
        <p className="text-base text-stone-600 leading-relaxed">
          AD NUTRITION HUB was founded with one clear mission: eliminate counterfeit sports supplements from the Indian market and give every lifter, runner, student, and family direct access to authentic, lab-tested nutrition at fair prices.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          {
            title: '100% Authentic Supply',
            desc: 'Every Whey Protein, Mass Gainer, Creatine, and Shilajit batch is sourced directly and inspected for intact factory seals before dispatch.',
          },
          {
            title: 'Climate-Controlled Storage',
            desc: 'Stored properly at our Israna, Panipat warehouse so protein powders and softgels retain full potency through Indian summers.',
          },
          {
            title: 'Personal Nutrition Guidance',
            desc: 'Direct WhatsApp consultation with our real store specialists — never automated bots — to help match your fitness goal and budget.',
          },
        ].map((card) => (
          <div
            key={card.title}
            className="bg-white border border-stone-200 rounded-2xl p-5 space-y-2"
          >
            <ShieldCheck className="w-5 h-5 text-[#9A6F00]" />
            <h2 className="font-display font-bold text-base text-[#0E0E10]">
              {card.title}
            </h2>
            <p className="text-sm text-stone-600 leading-relaxed">{card.desc}</p>
          </div>
        ))}
      </div>

      <div className="bg-[#0E0E10] text-white rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-xl">
            Visit or Message Our Israna Store
          </h2>
          <p className="text-sm text-stone-300 mt-1">{BRAND_INFO.location}</p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/products')}
          className="h-11 px-6 rounded-full bg-[#F5B700] hover:bg-[#E0A700] text-[#0E0E10] font-bold text-sm whitespace-nowrap cursor-pointer"
        >
          Shop Supplements
        </button>
      </div>
    </main>
  );
}

export function ContactPage() {
  const { user, signIn, showToast } = useStore();
  const [name, setName] = useState(user?.displayName || '');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState(user?.email || '');
  const [topic, setTopic] = useState('Product Recommendation');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    let currentUser = user;
    if (!currentUser) {
      currentUser = await signIn();
      if (!currentUser) return;
    }
    setSubmitting(true);
    try {
      await submitEnquiry({
        userId: currentUser.uid,
        name: name.trim(),
        phone: phone.trim(),
        email: (email || currentUser.email || '').trim(),
        topic,
        message: message.trim(),
      });
      setSent(true);
      setMessage('');
      showToast('Enquiry received! Our Israna desk will contact you shortly.');
    } catch (err) {
      console.error('Enquiry error:', err);
      showToast('Could not submit enquiry. Please message us on WhatsApp.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="max-w-5xl mx-auto px-4 lg:px-6 pt-8 space-y-8">
      <div className="border-b border-stone-200 pb-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#9A6F00]">
          Customer & Bulk Support
        </p>
        <h1 className="mt-1 font-display font-bold text-3xl sm:text-4xl text-[#0E0E10]">
          Contact AD NUTRITION HUB
        </h1>
        <p className="mt-2 text-sm text-stone-600">
          Questions about authentic supplements, gym bulk pricing, or order status? Reach us directly on WhatsApp or send an enquiry below.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white border border-stone-200 rounded-2xl p-6 space-y-4 text-sm">
            <h2 className="font-display font-bold text-lg text-[#0E0E10]">
              Israna Store & Dispatch Desk
            </h2>
            <p className="flex items-start gap-2.5 text-stone-600">
              <MapPin className="w-4 h-4 text-[#9A6F00] shrink-0 mt-1" />
              <span>{BRAND_INFO.location}</span>
            </p>
            <p className="flex items-center gap-2.5 text-stone-600 tabular-nums">
              <Phone className="w-4 h-4 text-[#9A6F00] shrink-0" />
              <span>
                {BRAND_INFO.whatsappPrimaryDisplay} / {BRAND_INFO.whatsappSecondaryDisplay}
              </span>
            </p>
            <p className="flex items-center gap-2.5 text-stone-600">
              <Clock className="w-4 h-4 text-[#9A6F00] shrink-0" />
              <span>{BRAND_INFO.hours}</span>
            </p>
            <div className="pt-2 space-y-2.5">
              <a
                href={buildWhatsAppUrl('Hello AD NUTRITION HUB! I have a product enquiry.', false)}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full h-11 rounded-full bg-[#25D366] hover:bg-[#1EBE5D] text-white font-bold text-sm flex items-center justify-center gap-2"
              >
                <MessageCircle className="w-4 h-4" />
                Chat on {BRAND_INFO.whatsappPrimaryDisplay}
              </a>
              <a
                href={buildWhatsAppUrl('Hello AD NUTRITION HUB! I need order assistance.', true)}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full h-11 rounded-full border border-stone-300 hover:bg-stone-50 text-[#0E0E10] font-semibold text-sm flex items-center justify-center gap-2"
              >
                <MessageCircle className="w-4 h-4 text-[#25D366]" />
                Chat on {BRAND_INFO.whatsappSecondaryDisplay}
              </a>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-stone-200 rounded-3xl p-6 sm:p-8">
          {sent ? (
            <div className="text-center py-8 space-y-3">
              <CheckCircle2 className="w-10 h-10 text-emerald-700 mx-auto" />
              <h2 className="font-display font-bold text-xl text-[#0E0E10]">
                Enquiry Submitted
              </h2>
              <p className="text-sm text-stone-600">
                Our team in Israna, Haryana has logged your message and will reach out shortly.
              </p>
              <button
                type="button"
                onClick={() => setSent(false)}
                className="h-10 px-5 rounded-full bg-[#0E0E10] text-white text-xs font-bold cursor-pointer"
              >
                Send Another Enquiry
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <h2 className="font-display font-bold text-lg text-[#0E0E10]">
                Send an Online Enquiry
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1">
                    Your Name *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full h-10 px-3.5 rounded-xl border border-stone-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1">
                    Mobile / WhatsApp Number *
                  </label>
                  <input
                    type="tel"
                    required
                    minLength={10}
                    maxLength={20}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full h-10 px-3.5 rounded-xl border border-stone-300 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    maxLength={160}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full h-10 px-3.5 rounded-xl border border-stone-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1">
                    Topic
                  </label>
                  <select
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-stone-300 text-sm bg-white"
                  >
                    <option>Product Recommendation</option>
                    <option>Order & Delivery Status</option>
                    <option>Gym / Wholesale Bulk Order</option>
                    <option>Return / Refund Help</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">
                  Message *
                </label>
                <textarea
                  rows={4}
                  required
                  minLength={5}
                  maxLength={1200}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tell us your fitness goal, product question, or order number..."
                  className="w-full p-3.5 rounded-xl border border-stone-300 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="h-11 px-6 rounded-full bg-[#F5B700] hover:bg-[#E0A700] text-[#0E0E10] font-bold text-sm cursor-pointer"
              >
                {submitting
                  ? 'Sending...'
                  : user
                    ? 'Submit Enquiry'
                    : 'Sign In & Submit Enquiry'}
              </button>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}

function PolicyLayout({
  title,
  updated,
  sections,
}: {
  title: string;
  updated: string;
  sections: { heading: string; body: string }[];
}) {
  return (
    <main className="max-w-3xl mx-auto px-4 lg:px-6 pt-8 space-y-6">
      <div className="border-b border-stone-200 pb-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#9A6F00]">
          AD NUTRITION HUB · Legal & Policies
        </p>
        <h1 className="mt-1 font-display font-bold text-3xl text-[#0E0E10]">
          {title}
        </h1>
        <p className="mt-1 text-xs text-stone-500">Effective Date: {updated}</p>
      </div>
      <div className="bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 space-y-6">
        {sections.map((s) => (
          <section key={s.heading} className="space-y-2">
            <h2 className="font-display font-bold text-lg text-[#0E0E10]">
              {s.heading}
            </h2>
            <p className="text-sm text-stone-600 leading-relaxed">{s.body}</p>
          </section>
        ))}
      </div>
    </main>
  );
}

export function PrivacyPolicyPage() {
  return (
    <PolicyLayout
      title="Privacy Policy"
      updated="December 2026"
      sections={[
        {
          heading: '1. Information We Collect',
          body: 'AD NUTRITION HUB (Israna, Haryana, India) collects only the information necessary to process and deliver your supplement orders, including your name, email address, Indian mobile number, delivery address, pincode, and order history.',
        },
        {
          heading: '2. How Your Data Is Protected',
          body: 'Customer account profiles and order records are isolated using strict per-user database security rules so only you and authorized AD NUTRITION HUB fulfillment administrators can view your delivery details. We never sell or rent customer phone numbers or addresses to third-party marketers.',
        },
        {
          heading: '3. Payment Information',
          body: 'Online payments via UPI, Debit/Credit Cards, and Net Banking are processed securely. AD NUTRITION HUB never stores raw card CVV numbers or banking passwords.',
        },
        {
          heading: '4. Contact for Privacy Requests',
          body: `To update or delete your stored account information, contact our Israna desk via WhatsApp at ${BRAND_INFO.whatsappPrimaryDisplay} or ${BRAND_INFO.whatsappSecondaryDisplay}.`,
        },
      ]}
    />
  );
}

export function TermsPage() {
  return (
    <PolicyLayout
      title="Terms & Conditions"
      updated="December 2026"
      sections={[
        {
          heading: '1. Authentic Supplement Supply',
          body: 'All products listed on AD NUTRITION HUB are dietary and sports nutrition supplements intended for healthy adults. Please consult a qualified physician before beginning any new supplement regimen, especially if pregnant, nursing, or managing a medical condition.',
        },
        {
          heading: '2. Pricing & Indian Currency (₹)',
          body: 'All prices are listed in Indian Rupees (₹) inclusive of applicable GST. Discounts are calculated against manufacturer M.R.P. and may vary during promotional campaigns.',
        },
        {
          heading: '3. Shipping & Cash on Delivery',
          body: 'Orders are dispatched from Israna, Haryana within 24–48 business hours. Standard pan-India delivery takes 2–5 business days depending on pincode serviceability. Cash on Delivery (COD) availability may be adjusted by store administrators for select pincodes.',
        },
        {
          heading: '4. Governing Jurisdiction',
          body: 'These terms are governed by the laws of India, with disputes subject to the jurisdiction of courts in Panipat, Haryana.',
        },
      ]}
    />
  );
}

export function ReturnRefundPage() {
  return (
    <PolicyLayout
      title="Return & Refund Policy"
      updated="December 2026"
      sections={[
        {
          heading: '1. 7-Day Return Eligibility',
          body: 'Because sports nutrition supplements are consumable health items, returns are accepted within 7 days of delivery ONLY if the product is unopened, unused, in its original factory-sealed packaging, or if you received a damaged, expired, or incorrect item.',
        },
        {
          heading: '2. Unboxing Video for Damaged Claims',
          body: `For Transit Damage or Missing Item claims, please share a short unboxing video along with your Order ID on WhatsApp (${BRAND_INFO.whatsappPrimaryDisplay}) within 48 hours of delivery so we can arrange an immediate free replacement.`,
        },
        {
          heading: '3. Refund Timelines',
          body: 'Once your returned sealed tub is inspected at our Israna, Haryana warehouse, refunds are initiated within 3–5 business days directly to your original UPI / bank account or payment method.',
        },
        {
          heading: '4. Order Cancellations',
          body: 'Customers may cancel any order directly from the "My Orders" page while its status is still "Placed" prior to warehouse dispatch.',
        },
      ]}
    />
  );
}
