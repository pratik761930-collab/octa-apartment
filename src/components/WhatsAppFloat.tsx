import React from 'react';
import { MessageCircle } from 'lucide-react';
import { useProperty } from '../context/PropertyContext';
import { DEFAULT_SITE_CONTENT, DEFAULT_WHATSAPP_MESSAGE } from '../data/defaults';
import { buildWhatsAppUrl } from '../utils/formatters';

export default function WhatsAppFloat() {
  const { building } = useProperty();
  const content = { ...DEFAULT_SITE_CONTENT, ...(building.siteContent || {}) };
  const href = buildWhatsAppUrl(
    building.leasingWhatsApp,
    content.whatsappMessage || DEFAULT_WHATSAPP_MESSAGE
  );

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Enquire on WhatsApp"
      className="fixed bottom-4 right-4 z-40 inline-flex items-center justify-center gap-2 w-12 h-12 sm:w-auto sm:h-auto sm:px-4 sm:py-3 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white shadow-lg transition-transform hover:scale-[1.03]"
    >
      <MessageCircle className="w-5 h-5 shrink-0" />
      <span className="hidden sm:inline text-sm font-medium whitespace-nowrap">
        {content.whatsappButtonLabel || 'WhatsApp Us'}
      </span>
    </a>
  );
}
