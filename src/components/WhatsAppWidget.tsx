import React, { useState } from 'react';
import { MessageCircle, X } from 'lucide-react';
import { BRAND_INFO } from '../data/catalog';
import { buildWhatsAppUrl } from '../utils/format';

export function WhatsAppWidget() {
  const [open, setOpen] = useState(false);

  return (
    <div className="fixed bottom-16 md:bottom-6 right-4 md:right-6 z-40 flex flex-col items-end">
      {open && (
        <div className="mb-3 w-72 bg-white border border-stone-200 rounded-2xl shadow-xl overflow-hidden">
          <div className="bg-[#0E0E10] text-white px-4 py-3.5 flex items-center justify-between">
            <div>
              <p className="font-display font-bold text-sm">AD NUTRITION HUB</p>
              <p className="text-xs text-stone-400">
                WhatsApp Support · Israna, Haryana
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close WhatsApp support menu"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-stone-300 hover:bg-white/10"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="p-4 space-y-2.5 text-sm">
            <p className="text-xs text-stone-600 leading-relaxed">
              Need help choosing a whey protein, checking stock, or tracking your order? Chat directly with our Israna nutrition desk.
            </p>
            <a
              href={buildWhatsAppUrl(
                'Hello AD NUTRITION HUB! I would like product guidance / order assistance.',
                false,
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between w-full px-3.5 py-2.5 rounded-xl bg-[#25D366] hover:bg-[#1EBE5D] text-white font-semibold transition-colors"
            >
              <span>WhatsApp Desk 1</span>
              <span className="text-xs tabular-nums">{BRAND_INFO.whatsappPrimaryDisplay}</span>
            </a>
            <a
              href={buildWhatsAppUrl(
                'Hello AD NUTRITION HUB! I have an enquiry regarding supplements / bulk order.',
                true,
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between w-full px-3.5 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-[#0E0E10] font-semibold transition-colors"
            >
              <span>WhatsApp Desk 2</span>
              <span className="text-xs tabular-nums">{BRAND_INFO.whatsappSecondaryDisplay}</span>
            </a>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Contact AD Nutrition Hub on WhatsApp"
        className="h-12 px-4 rounded-full bg-[#25D366] hover:bg-[#1EBE5D] text-white shadow-lg flex items-center gap-2 font-semibold text-sm transition-transform active:scale-95 cursor-pointer"
      >
        <MessageCircle className="w-5 h-5" strokeWidth={2.2} />
        <span className="hidden sm:inline">WhatsApp Help</span>
      </button>
    </div>
  );
}
