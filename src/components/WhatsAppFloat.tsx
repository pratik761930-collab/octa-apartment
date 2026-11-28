import React from 'react';
import { MessageCircle } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useProperty } from '../context/PropertyContext';
import { getLocalizedSiteContent } from '../data/translations';
import { buildWhatsAppUrl } from '../utils/formatters';

export default function WhatsAppFloat() {
  const { building } = useProperty();
  const { lang } = useLanguage();
  const content = getLocalizedSiteContent(building, lang);
  const href = buildWhatsAppUrl(building.leasingWhatsApp, content.whatsappMessage);

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={lang === 'hi' ? 'व्हाट्सएप पर पूछताछ करें' : 'Enquire on WhatsApp'}
      className="fixed bottom-4 right-4 z-40 inline-flex items-center justify-center gap-2 w-12 h-12 sm:w-auto sm:h-auto sm:px-4 sm:py-3 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white shadow-lg transition-transform hover:scale-[1.03]"
    >
      <MessageCircle className="w-5 h-5 shrink-0" />
      <span className="hidden sm:inline text-sm font-medium whitespace-nowrap">
        {content.whatsappButtonLabel}
      </span>
    </a>
  );
}
