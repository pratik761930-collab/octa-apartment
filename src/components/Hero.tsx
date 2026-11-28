import React from 'react';
import { ArrowRight, MapPin } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useProperty } from '../context/PropertyContext';
import { getBuildingDisplayFields, getLocalizedSiteContent } from '../data/translations';
import { LanguageSwitcher } from './IndianArchitectureMotif';
import SafeImage from './SafeImage';

export default function Hero() {
  const { building, flats } = useProperty();
  const { lang } = useLanguage();
  const content = getLocalizedSiteContent(building, lang);
  const bDisplay = getBuildingDisplayFields(building, lang);

  const availableCount = flats.filter((f) => f.availabilityStatus === 'Available').length;
  const openUnitsText =
    flats.length > 0
      ? `${String(availableCount).padStart(2, '0')} ${lang === 'hi' ? 'उपलब्ध' : 'Available'}`
      : bDisplay.unitsOpenDisplay;

  return (
    <section id="top" className="relative bg-[#1C1E1C]">
      {/* Primary Hero Stage */}
      <div className="relative min-h-[78vh] sm:min-h-[82vh] flex items-end sm:items-center overflow-hidden">
        <SafeImage
          src={building.heroImageUrl}
          alt={`${bDisplay.buildingName} exterior view`}
          eager
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1C1E1C]/90 via-[#1C1E1C]/52 to-[#1C1E1C]/32" />

        <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-28 pb-16 sm:py-28">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div className="flex flex-wrap items-center gap-2 text-sm text-[#F3EFEA]/90 tracking-wide">
              <MapPin
                className="w-4 h-4 shrink-0"
                style={{ color: 'var(--brand-accent-light, #D4B475)' }}
              />
              <span
                className="font-medium"
                style={{ color: 'var(--brand-accent-light, #D4B475)' }}
              >
                {lang === 'hi' ? 'नमस्ते · स्वागत है' : 'Namaste · Welcome Home'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{bDisplay.locationShort}</span>
              {bDisplay.tagline && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{bDisplay.tagline}</span>
                </>
              )}
            </div>

            <LanguageSwitcher tone="hero" />
          </div>

          <div className="max-w-3xl">
            <h1 className="font-serif text-[clamp(2.35rem,5vw,4.35rem)] font-semibold text-white leading-[1.12] tracking-tight text-balance mb-5">
              {content.heroHeadline}
            </h1>

            <p className="text-base sm:text-xl text-[#F3EFEA]/90 max-w-xl font-normal leading-relaxed mb-9">
              {content.heroSubtitle}
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5">
              <a
                href="#flats"
                style={{ backgroundColor: 'var(--brand-accent, #B68D40)' }}
                className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-lg hover:opacity-90 text-white text-sm font-medium whitespace-nowrap transition-opacity"
              >
                <span>{content.heroPrimaryCtaLabel}</span>
                <ArrowRight className="w-4 h-4" />
              </a>
              <a
                href="#contact"
                className="inline-flex items-center justify-center px-7 py-3.5 rounded-lg bg-white/10 hover:bg-white/20 backdrop-blur-sm border border-white/30 text-white text-sm font-medium whitespace-nowrap transition-colors"
              >
                {content.heroSecondaryCtaLabel}
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Subtle Temple-Brass Accent Hairline Band */}
      <div
        className="h-1 w-full"
        style={{
          background:
            'linear-gradient(90deg, #1C1E1C 0%, var(--brand-accent, #B68D40) 50%, #1C1E1C 100%)'
        }}
      />

      {/* Full-Width Building Facts Strip */}
      <div className="bg-white border-b border-[#E4DDD3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#E4DDD3]">
            <div className="py-5 pr-4 lg:px-6 lg:first:pl-0">
              <span className="text-xs text-[#4F524F] block">{content.factLabel1}</span>
              <span className="font-serif text-xl sm:text-2xl font-semibold text-[#1C1E1C] tabular-nums mt-0.5 block">
                {bDisplay.totalFloors}
              </span>
            </div>
            <div className="py-5 pl-4 lg:px-6">
              <span className="text-xs text-[#4F524F] block">{content.factLabel2}</span>
              <span className="font-serif text-xl sm:text-2xl font-semibold text-[#1C1E1C] tabular-nums mt-0.5 block">
                {bDisplay.totalApartments}
              </span>
            </div>
            <div className="py-5 pr-4 lg:px-6">
              <span className="text-xs text-[#4F524F] block">{content.factLabel3}</span>
              <span className="font-serif text-xl sm:text-2xl font-semibold text-[#1C1E1C] tabular-nums mt-0.5 block">
                {openUnitsText}
              </span>
            </div>
            <div className="py-5 pl-4 lg:px-6 lg:last:pr-0">
              <span className="text-xs text-[#4F524F] block">{content.factLabel4}</span>
              <span className="font-serif text-xl sm:text-2xl font-semibold text-[#1C1E1C] mt-0.5 block">
                {bDisplay.paymentModel}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
