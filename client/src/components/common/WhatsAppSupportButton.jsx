import React from 'react';
import { MessageCircle } from 'lucide-react';

/**
 * Floating "Chat on WhatsApp for support" action button displayed on all pages.
 * Uses VITE_SUPPORT_WHATSAPP env var when configured, falling back to the campus desk number.
 */
const WhatsAppSupportButton = () => {
  const rawNumber = import.meta.env.VITE_SUPPORT_WHATSAPP || '919823077889';
  const phone = rawNumber.replace(/\D/g, '') || '919823077889';
  const message = encodeURIComponent(
    'Hi RentEasy Support! I need help with housing/services near MITAOE, Alandi.'
  );
  const href = `https://wa.me/${phone}?text=${message}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer noopener"
      aria-label="Chat on WhatsApp for support"
      title="Chat on WhatsApp for support"
      className="fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-40 group inline-flex items-center gap-2 rounded-full bg-[#25D366] hover:bg-[#1ebe5d] text-white shadow-lg hover:shadow-xl transition-all duration-200 px-3.5 py-3 sm:px-4 sm:py-3 focus:outline-none focus:ring-4 focus:ring-emerald-300 dark:focus:ring-emerald-800 print:hidden"
    >
      <MessageCircle className="w-5 h-5 fill-white/15 shrink-0" />
      <span className="hidden sm:inline text-xs font-extrabold tracking-tight whitespace-nowrap">
        Chat on WhatsApp
      </span>
      <span className="sr-only">Chat on WhatsApp for support</span>
    </a>
  );
};

export default WhatsAppSupportButton;
