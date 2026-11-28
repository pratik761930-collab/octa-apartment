import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useProperty } from '../context/PropertyContext';
import { DEFAULT_FAQS } from '../data/defaults';
import { getLocalizedSiteContent, translateFaq } from '../data/translations';
import { IndianLotusCrest } from './IndianArchitectureMotif';

export default function FaqSection() {
  const { building } = useProperty();
  const { lang } = useLanguage();
  const content = getLocalizedSiteContent(building, lang);
  const rawFaqs = building.faqs && building.faqs.length > 0 ? building.faqs : DEFAULT_FAQS;
  const faqs = rawFaqs.map((item) => translateFaq(item, lang));
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  if (faqs.length === 0) return null;

  return (
    <section id="faq" className="py-20 sm:py-24 bg-white border-b border-[#E4DDD3]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <IndianLotusCrest className="mb-5" />
          <p className="text-sm font-medium text-[#936F2D]">{content.faqEyebrow}</p>
          <h2 className="font-serif text-3xl sm:text-5xl text-[#1C1E1C] mt-1.5 text-balance">
            {content.faqHeading}
          </h2>
          {content.faqSubtitle && (
            <p className="text-[#4F524F] mt-3 text-sm sm:text-base">{content.faqSubtitle}</p>
          )}
        </div>

        <div className="divide-y divide-[#E4DDD3] border-y border-[#E4DDD3]">
          {faqs.map((item, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div key={idx} className="py-4">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  className="w-full flex items-center justify-between gap-4 text-left py-2 cursor-pointer group"
                >
                  <span className="font-serif text-xl sm:text-2xl text-[#1C1E1C] group-hover:text-[#936F2D] transition-colors">
                    {item.question}
                  </span>
                  <ChevronDown
                    className={`w-5 h-5 shrink-0 text-[#B68D40] transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="text-sm sm:text-base text-[#4F524F] leading-relaxed pt-2 pb-2 pr-8 whitespace-pre-line">
                    {item.answer}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
